import { auth } from "@clerk/nextjs/server";
import Post from "./Post";
import poolDB from "@/lib/db";
import { FollowerRow, PostRow, UserRow } from "@/types/types";


// types
interface PostType extends PostRow {
  user_data: UserRow // Use nesting like this(instead of extends) when "user" is a separate(nested) object inside Post.
  like_user_ids: string[];
  comment_count: number;
}


// Get posts by specific username
async function getPostsByUsername(username: string): Promise<PostType[]> {
    // We are fetch posts by a specific user, including: User and post data, IDs of users who liked each post, The count of comments per post.
      // posts.user_id - meaning the "user_id" column inside the "posts table"  users.id
      // users.id - meaning the "id" column inside the "users table " etc.
      //Full explanation of the part inside COALESCE(..., '[]')" at the bottom: 
      // "GROUP BY p.id, u.id" is required, due to the use of json_agg() and COUNT(). Full explanation at the bottom
  const { rows } = await poolDB.query<PostType>(
    // in row_to_json(u): because "users" has been aliased as "u" in this query, "users" is no longer a valid reference — so we must use the alias "u" inside row_to_json(u) instead.
    `SELECT 
      p.*, 
      row_to_json(u) AS user_data,
      COALESCE(json_agg(DISTINCT l.user_id) FILTER (WHERE l.user_id IS NOT NULL), '[]') AS like_user_ids,
      COUNT(DISTINCT c.id) AS comment_count
    FROM posts p
    JOIN users u ON p.user_id = u.id
    LEFT JOIN likes l ON l.post_id = p.id
    LEFT JOIN comments c ON c.post_id = p.id
    WHERE u.username = $1
    GROUP BY p.id, u.id
    ORDER BY p.created_at DESC LIMIT 3;
    `, [username]
  ); // we can also add  LIMIT $2 OFFSET $3  [username, limit, offset]

  return rows;
}
  /*
    "row_to_json(users) AS user_data" converts the entire users row into a JSON object, and gives it an alias of user_data. This wraps all those values into a single object and Nest it inside "posts"
    WITHOUT "row_to_json()", If both posts and users tables have a column with the same name (e.g., id, created_at, username), you'll get ambiguous or overwritten keys in the result.
    WITHOUT "row_to_json()" everything will be merged as one and the key(e.g id) that did match, might be overwritten by the last (PLEASE CHECT THE BOTTOM FOR "WITH" and "WITHOUT" "row_to_json()")
    "user_data": {
      "id": 123,
      "name": "Alice",
      "email": "alice@example.com"
    }
      Full explanation of the part inside COALESCE(..., '[]')" at the bottom: 
      if we had used RIGHT JOIN: posts that have no likes or no comments will be excluded. It would filter out posts without likes or comments
    */ 
// Get list of user IDs the current user is following
async function getFollowingIds(currentUserId: string): Promise<string[]> {
  const { rows } = await poolDB.query<FollowerRow>(
    `SELECT following_id FROM followers WHERE follower_id = $1`,
    [currentUserId]
  );
  return rows.map(f => f.following_id);
}

// Get posts from the combined([currentUserId, ...followingIds]) user IDs (used for feed)
async function getPostsByUserIds(userIds: string[]): Promise<PostType[]> {
  if (userIds.length === 0) return [];

  const { rows } = await poolDB.query<PostType>(
    /*
    ✅ ANY($1::TEXT[]) is a concise and secure way to compare a column to multiple possible values from a passed array.
    we use $1::TEXT[] because the values coming into $1 from "userIds" are array of TEXT values. FULL INFO AT THE BOTTOM
    So, if we pass: const userIds = ['123', '456', '789'];
    It will behave like: WHERE posts.user_id = '123' OR posts.user_id = '456' OR posts.user_id = '789'
    row_to_json(users) AS user_data,
    */ 
    `SELECT 
      posts.*, 
      row_to_json(users) AS user_data,
      COALESCE(json_agg(DISTINCT likes.user_id) FILTER (WHERE likes.user_id IS NOT NULL), '[]') AS like_user_ids,
      COUNT(DISTINCT comments.id) AS comment_count
    FROM posts
    JOIN users ON users.id = posts.user_id
    LEFT JOIN likes ON likes.post_id = posts.id
    LEFT JOIN comments ON comments.post_id = posts.id
    WHERE posts.user_id = ANY($1::TEXT[])
    GROUP BY posts.id, users.id
    ORDER BY posts.created_at DESC LIMIT 3;
    `, [userIds]
  );// we can also add  LIMIT $2 OFFSET $3  [username, limit, offset]

  return rows;
}

// Function to fetch posts based on either username or currentUserId
async function getPosts({ username, currentUserId }: { username?: string; currentUserId?: string; }): Promise<PostType[]> {
  if (username) {
    return await getPostsByUsername(username);
  }

  if (currentUserId) {
    const followingIds = await getFollowingIds(currentUserId);
    const userIds = [currentUserId, ...followingIds];
    return await getPostsByUserIds(userIds);
  }

  return []; // Return empty array if neither username nor currentUserId is provided
}

        // ------------------------ Main Function ------------------------
// Fetch posts by username or from users the current user follows (including themselves)
const Feed = async ({ username }: { username?: string }) => {
  const { userId: currentUserId } = await auth();

  // The ?? operator replaces null or undefined with a fallback. This way, we’re ensuring "getPosts" receives either a valid string or undefined — never null
const posts = await getPosts({ username, currentUserId: currentUserId ?? undefined });

  return (
    <div className="p-4 bg-white shadow-md rounded-lg flex flex-col gap-12">
      {posts.length ? (posts.map(post=>( <Post key={post.id} post={post}/> ))) : "No posts found!"} 
      
    </div>
  );
};

export default Feed;

/*


`SELECT 
      posts.*, 
      row_to_json(users) AS user_data,
      COALESCE(json_agg(DISTINCT likes.user_id) FILTER (WHERE likes.user_id IS NOT NULL), '[]') AS like_user_ids,
      COUNT(DISTINCT comments.id) AS comment_count
    FROM posts
    JOIN users ON users.id = posts.user_id
    LEFT JOIN likes ON likes.post_id = posts.id
    LEFT JOIN comments ON comments.post_id = posts.id
    WHERE posts.user_id = ANY($1::TEXT[])
    GROUP BY posts.id, users.id
    ORDER BY posts.created_at DESC LIMIT 3;
    `, [userIds]
    
    
    
    
  JOIN users ON users.id = posts.user_id
    We're joining the users table so that we can get info about the user who "poster"
  
  posts.user_id - meaning the "user_id" field inside the posts table  users.id
  users.id - meaning the "id" field inside the users table  
  and soon like that
  The dot(post. User. Etc ) style is useful especially when we have two or more tables sharing the same column name  and also if you
  are have more that one * in a query (foe example you use posts.* or p.* users.* or u.* to specify which table you want to SELECT ALL) 
  
  EXPLANATION OF "COALESCE(json_agg(DISTINCT l.user_id) FILTER (WHERE l.user_id IS NOT NULL), '[]') AS like_user_ids"
  Summary: Return a JSON array of distinct user IDs who liked something from this particular user (WHERE u.username = $1). If there are none, return an empty array [] instead of null. Also, ignore any null values."
  This is excellent for avoiding nulls and ensuring you get an empty array if there are no likes. You’re also using DISTINCT appropriately to avoid duplicate IDs.
  1. l.user_id
  This is the value being aggregated. It refers to the ID of a user who liked something (e.g. a post).

  2. DISTINCT l.user_id
  Ensures that each user ID only appears once in the result, even if the same user liked the item multiple times (unlikely, but just in case).

  3. json_agg(...)
  Aggregates the user IDs into a JSON array Example: [1, 2, 5]
  (same as normal array just Cannot contain: undefined, functions, comments and trailing commas). 

  4. FILTER (WHERE l.user_id IS NOT NULL)
  Excludes any NULL user IDs from being aggregated. This is important because json_agg would otherwise include them.

  5. COALESCE(..., '[]')
  If the json_agg(...) returns NULL (i.e. no user IDs to aggregate), it replaces that NULL with the empty JSON array '[]'.
  Without this, the result would be null.
  With COALESCE, the result is always a valid JSON array.
  
  It can also be used with something else e.g COALESCE(..., 0) depending on what we are doing
  COALESCE(c.comment_count, 0) AS comment_count HERE it will replace the posible NULL with a zero 0

  6. AS like_user_ids
  This assigns a name (alias) to the resulting column in the output.

  ✅ Final Meaning:
  "Return a JSON array of distinct user IDs who liked something. If there are none, return an empty array [] instead of null. Also, ignore any null values."

  🧠 Example:
  Assume l.user_id has these values:
  [1, 2, 2, null]
  Then this expression will return: [1, 2]
  If all values were null or no rows matched: []

  -----------------The Use of JOINs and "LEFT JOINs" --------------------
    JOIN users: ensure every post has a user.
    A post must be matched to a user, and Only users who have posts will appear in the result
    It does not mean every user must be matched to a post in the database. It just means users without posts will not appear in the result (and vice versa, even though there can't be a post without a "user" that post it).
    "A JOIN(OR INNER JOIN) means that a row from one table must have a matching row in the other table for it 
    to appear in the result. In the case of joining users and posts, each result row must include both a user 
    and a post that are matched based on the join condition(users.id = posts.user_id)."
    
    LEFT JOIN likes/comments: this allows for posts even if they have no likes or comments. ✅
    We want all posts from the user, regardless of whether they have likes or comments.


----------✅ What LEFT JOIN does in your current query:
Preserves all posts (p) even if they have no likes or no comments.
This ensures the query includes posts with zero likes or comments, showing empty arrays or 0 appropriately.
"Comment" MUST have postr beofore they can be included in the result
"like" MUST have post beofore they can be included in the result

----------❌ What RIGHT JOIN would do:
Reverses the logic: it preserves all rows from likes and comments, but only includes posts that are referenced in likes and comments.
That means:
Posts with no likes will be excluded and Posts with no comments will also be excluded.
post MUST have "like" and "comment" bofore they can be included in the result
Potentially lose rows from the main posts table entirely.
NOTE: because you're chaining RIGHT JOIN for both likes and comments, you may only get posts that have both a like and a comment.




Grouping by p.id, u.id
This is necessary for aggregate functions and works well with your joins. ✅
row_to_json(users)
Clean way to return a nested user object, mimicking Prisma’s .include({ user: true }).

The GROUP BY p.id, u.id clause in the SQL query is necessary because of how aggregate functions like json_agg() and COUNT() work in combination with SELECT *.

Let's break this down:

🔍 ------------ Why GROUP BY Is Needed ------------
the query contains aggregate functions:
json_agg(DISTINCT l.user_id) (to collect post likes)
COUNT(DISTINCT c.id) (to count post comments)
Whenever we use the aggregate functions, SQL requires that all other selected columns (everything else in the SELECT) be:
Used inside an aggregate function, OR
Listed in the GROUP BY clause. You're selecting:
which means you're selecting all columns from posts and users, including:
p.id, p.title, p.created_at, etc.
u.id, u.username, etc.
To comply with SQL rules, you must GROUP BY every non-aggregated column, which in this case are the identifying keys: p.id and u.id. Once those are grouped, PostgreSQL is able to determine which post and user each row in the result refers to.
Thanks to PostgreSQL’s functional dependency rules, grouping by the primary keys of p and u is enough. PostgreSQL knows the rest of the columns in each table are functionally dependent on the primary key.

Why GROUP BY posts.id, users.id is required 
GROUP BY is used to eliminate duplicates
✅ General Rule in SQL (PostgreSQL):
When using GROUP BY, every non-aggregated column in the SELECT clause must either:
Appear in the GROUP BY clause,
Or be part of an aggregate function like COUNT(), MAX(), etc.

In PostgreSQL, when you use aggregate functions (like COUNT(), json_agg(), etc.), every other column in the SELECT clause that is not inside an aggregate function must be included in the GROUP BY

if we GROUP BY country, having Spain twice will colapse to:
id_count   |         country          
-----------+---------------------
2          |      Spain            
4          |      UK              


whatever we are grouping by must repeat value before they can be colapsed otherwise they take seperate row on the table
So, UK | London can be colapse to one row with their count which is 2 SO ALSO Spain Madrid
Whenever we are groupng by more that one column e.g GROUP BY country, city; the two columns ("country" and "city") must repeat the same thing together to colapse(e.g UK and London) otherwise they take seperate row on the table (like Bristol and Swansea)
So, grouping by more than one clause(country, city) will resort to more table rows UNLESS we do something like (JOIN users ON users.id = posts.user_id) (not any other type of JOIN) to have streamlined them already
for example:
GROUP BY country, city; 
customer_id  |         country               |    city             | 
-------------+-------------------------------+---------------------+
    1        |      Spain                    | Madrid              | 
    2        |      Spain                    | Madrid              | 
    3        |      UK                       | Bristol             | 
    4        |      UK                       | London              | 
    5        |      UK                       | London              | 
    6        |      UK                       | Swansea             | 
    
------------------------------------------------------------------------------------------------------------------------

  id_count   |         country               |    city             | 
-------------+-------------------------------+---------------------+
    2        |      Spain                    | Madrid              | 
    1        |      UK                       | Bristol             | 
    2        |      UK                       | London              | 
    1        |      UK                       | Swansea             | 

IF WE HAD USED "DISTINCT" (e.g SELECT DISTINCT country FROM customers;) WE WOULD HAVE GOTTEN JUST ONE COLUMN
  |      country          
--+---------------------
  |      Spain            
  |      UK     
------------------------------------------------------------------------------------------------------------------------
WHERE posts.user_id = ANY($1::TEXT[])
"Return rows where user_id is in the list of UUIDs provided in the array $1."
✅ ANY($1::TEXT[]) is a concise and secure way to compare a column to multiple possible values from a passed array.
ANY($1::TEXT[]) is a PostgreSQL construct used to check if a value matches any element of an array.
Breakdown of ANY($1::TEXT[])
$1: A parameter placeholder in a prepared SQL statement. In this case, it refers to the userIds array passed from your JavaScript code.
::TEXT[]: Type cast to explicitly treat $1 as an array of TEXT values.
ANY(...): A PostgreSQL operator that returns TRUE if a value equals any element in the given array.

What does this mean in context?
WHERE posts.user_id = ANY($1::TEXT[])
This line filters the query to include only the posts where posts.user_id matches any user ID in the userIds array.
So, if we pass: const userIds = ['123', '456', '789'];
It will behave like: WHERE posts.user_id = '123' OR posts.user_id = '456' OR posts.user_id = '789'

-------------- "row_to_json(users) AS user_data" --------------
This is useful when you want to nest related data (like user info) inside a JSON object while keeping the main data (like posts) at the top level.
 "row_to_json(users) AS user_data" converts the entire users row into a JSON object, and gives it an alias of user_data. This wraps all those values into a single object and Nest it inside "posts"
 WITHOUT "row_to_json()" everything will be merged as one and the key(e.g id) that did match, might be overwritten by the last (PLEASE BELOW FOR "WITH" and "WITHOUT" "row_to_json()")
       "user_data": {
          "id": 123,
          "name": "Alice",
          "email": "alice@example.com"
        }

-------------- WITH "row_to_json()" --------------
[
  {
    id: 1021,
    description: 'Enjoying a peaceful sunset at the beach 🌅',
    img: 'https://picsum.photos/id/12/300/200',
    created_at: 2025-05-30T03:50:50.269Z,
    updated_at: 2025-05-30T03:50:50.269Z,
    user_id: 'user_2wY1mGYMM7qvlVqTgcV00VhaJcY',
    user_data: {
      id: 'user_2wY1mGYMM7qvlVqTgcV00VhaJcY',
      username: 'ademolaayodelemi',
      avatar: 'https://img.clerk.com/eyJ0eXBlIjoicHJveHkiLCJzcmMiOiJodHRwczovL2ltYWdlcy5jbGVyay5kZXYvb2F1dGhfZ29vZ2xlL2ltZ18yd1kxbU5jVEpoWXBHazB2cnRYZUxZQTdVQXoifQ',
      cover: '',
      name: null,
      surname: null,
      description: null,
      city: null,
      school: 'Swansea uni.',
      work: null,
      website: 'larryguinea.com',
      created_at: '2025-05-02T17:37:31.057943+01:00'
    },
      like_user_ids: [],
      comment_count: '1'
  },
]


-------------- WITHOUT "row_to_json()" --------------
WITHOUT "row_to_json()"" each column from the users table is returned as a separate top-level column in the result set. The result becomes flat, mixing posts and users fields together.
Column name collisions:
If both posts and users tables have a column with the same name (e.g., id, created_at, username), you'll get ambiguous or overwritten keys in the result. 
For example:
{
  "id": 1,               ← post ID or user ID? Unclear!
  "username": "johndoe", ← is this from the post author or something else?
  ...
}
{
    id: 'user_2wY1mGYMM7qvlVqTgcV00VhaJcY',
    description: null,
    img: 'https://picsum.photos/id/12/300/200',
    created_at: 2025-05-02T16:37:31.057Z,
    updated_at: 2025-05-30T03:50:50.269Z,
    user_id: 'user_2wY1mGYMM7qvlVqTgcV00VhaJcY',
    username: 'ademolaayodelemi',
    avatar: 'https://img.clerk.com/eyJ0eXBlIjoicHJveHkiLCJzcmMiOiJodHRwczovL2ltYWdlcy5jbGVyay5kZXYvb2F1dGhfZ29vZ2xlL2ltZ18yd1kxbU5jVEpoWXBHazB2cnRYZUxZQTdVQXoifQ',
    cover: '',
    name: null,
    surname: null,
    city: null,
    school: 'Swansea uni.',
    work: null,
    website: 'larryguinea.com',
    like_user_ids: [],
    comment_count: '1'
  },
  

*/
