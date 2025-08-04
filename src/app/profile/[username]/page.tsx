
import Feed from "@/components/feed/Feed";
import LeftMenu from "@/components/leftMenu/LeftMenu";
import RightMenu from "@/components/rightMenu/RightMenu";
import poolDB from "@/lib/db";
import { BlockRow, MyExtendedUserRow } from "@/types/types";
import { auth } from "@clerk/nextjs/server";
import Image from "next/image";
import { notFound } from "next/navigation";

const ProfilePage = async ({ params }: { params: { username: string } }) => {

  
  const { username } = await params;
  // (SELECT * FROM followers WHERE follower_id = u.id) AS followers, to used later
  const { rows } = await poolDB.query<MyExtendedUserRow>(
    // When the outer query selects a row from users (in this case just one, since WHERE u.id = $1), the 
    // subqueries run in the context of that row, and u.id refers to that specific user.
    `SELECT u.*,
      (SELECT COUNT(*) FROM followers WHERE follower_id = u.id) AS following_count,
      (SELECT COUNT(*) FROM followers WHERE following_id = u.id) AS follower_count,
      (SELECT COUNT(*) FROM posts WHERE user_id = u.id) AS post_count
    FROM users u
    WHERE u.username = $1
    `,
    [username]
  )
  
  const user = rows[0] // first (and only selected) result
  
  // console.log(`Creating..............This is the username....${username} This is the user----${user.username}` );
  if (!user) return notFound();
  
  const {cover, name, surname, follower_count, following_count, post_count} = user
  
  
  const { userId: myUserId } = await auth() // Here we Extracts the userId property from the returned object and renames it to "myUserId".
  
  if (myUserId) {
    const blockResult = await poolDB.query<BlockRow>(
      `SELECT 1 FROM blocks WHERE blocker_id = $1 AND blocked_id = $2`, // explanation at the bottom
      [user.id, myUserId]
    )
    if ((blockResult.rowCount as number) > 0) return notFound() // "as number": is a type assertion, telling TypeScript to treat the returned value as a number (probably because you know the "rowCount" only returns number).
    }

  return (
    <div className="flex gap-6 pt-6">
      <div className="hidden xl:block w-[20%]">
        <LeftMenu type="profile" />
      </div>
      <div className="w-full lg:w-[70%] xl:w-[50%]">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center justify-center">
            <div className="w-full h-64 relative">
              <Image
                src={ cover || "/noCover.png"}
                alt=""
                fill
                className="rounded-md object-cover"
              />
              <Image
                src={user.avatar || "/noAvatar.png"}
                alt=""
                width={128}
                height={128}
                className="w-32 h-32 rounded-full absolute left-0 right-0 m-auto -bottom-16 ring-4 ring-white object-cover"
              />
            </div>
            <h1 className="mt-20 mb-4 text-2xl font-medium">
              {name && surname ? `${name} ${surname}` : username}
            </h1>
            <div className="flex items-center justify-center gap-12 mb-4">
              <div className="flex flex-col items-center">
                <span className="font-medium">{post_count}</span>
                <span className="text-sm">Posts</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="font-medium">{follower_count}</span>
                <span className="text-sm">Followers</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="font-medium">{following_count}</span>
                <span className="text-sm">Following</span>
              </div>
            </div>
          </div>
          <Feed username={username}/>
        </div>
      </div>
      <div className="hidden lg:block w-[30%]">
        <RightMenu user={user} />
      </div>
    </div>
  );
};

export default ProfilePage;



/*
What this query does
It checks if a row exists in the blocks table where:
blocker_id = $1 (i.e., the user being viewed)
blocked_id = $2 (i.e., the current user)
It returns a single row, but only with the value 1, not any actual block data.

LIMIT 1 makes it efficient by stopping after the first match is found.

Why use SELECT 1 `SELECT 1 FROM blocks WHERE blocker_id = $1 AND blocked_id = $2`, instead of SELECT *
Faster: You're not interested in the row's contents, just its existence.
Memory-efficient: Avoids loading unnecessary data.
Semantic clarity: Signals that the actual row data is irrelevant — you're just doing a presence check.

🧠 Real-world analogy
You’re asking:
“Is there at least one block from user A to user B?”
You don’t care about when it happened or the row ID — just yes or no.




---------------------------------------------------------------------------------------------------------------------

"SELECT u.*" VERSUS "SELECT *"

✅ SELECT u.* 
This is used to narrow down that part of the result to "users" table alone OTHERWISE everything from "followers" table would have been included in that part of the result also
Means: “Give me only the columns from the users table (aliased as u).”
✅ This gives you just: id, username, avatar, cover, etc. (all columns defined in your users table)


⚠️ SELECT *
Means: “Give me all columns from every table used in the query.”

So: You get everything from users
PLUS possibly columns from other tables too (like followers) — depending on how the query is written (especially if you join instead of subquery).

This can lead to:
extra columns you didn’t expect, column name conflicts (like two different id fields) and messy results

🏁 Simple Analogy
Imagine a query is like ordering from a menu:
* = “Bring me everything from every kitchen in the building.”
u.* = “Bring me everything just from the user kitchen.”


    "SELECT u.*, 
          (SELECT COUNT(*) FROM followers WHERE followed_id = u.id) AS follower_count
    FROM users u
    WHERE u.id = $1;"
    Why (SELECT COUNT(*) FROM followers WHERE followed_id = u.id) AS follower_count used in the above query and why is it placed inside parentheses 
    The parentheses are required to define the subquery as an expression.
    This pattern is handy when you want to fetch a user and also include some aggregated related data (like follower count) in one query without joining and grouping.
    is a scalar subquery that calculates how many followers a user has. It's used inside the main SELECT query to add a derived column (follower_count) to the result.

    It returns:
    All columns from the users table for the user with ID $1
    Plus an extra column called follower_count that holds the number of followers for that user.
    Why it's used:
    This pattern is handy when you want to fetch a user and also include some aggregated related data (like follower count) in one query without joining and grouping.

    ⚠️ Performance Tip (optional)
        If you're doing this for many users at once (not just one), consider using LEFT JOIN + GROUP BY instead of subqueries for better performance. But for one user at a time (as here), your query is fine.

    Alternate Version Using LEFT JOIN and GROUP BY
    SELECT 
      u.*, 
      COUNT(f.follower_id) AS follower_count
    FROM users u
    LEFT JOIN followers f ON f.followed_id = u.id
    WHERE u.id = $1
    GROUP BY u.id;

    Explanation:

LEFT JOIN brings in all followers for the user.
COUNT(f.follower_id) counts how many rows matched (i.e., how many followers).
GROUP BY u.id is needed because you're using COUNT() and also selecting u.*.

If your DBMS requires it, you may need to list all selected columns in the GROUP BY, or use GROUP BY u.id if the DB supports functional dependency (PostgreSQL does).


*/