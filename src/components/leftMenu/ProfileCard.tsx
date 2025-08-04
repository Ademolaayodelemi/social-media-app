import poolDB from "@/lib/db";
import { MyExtendedUserRow } from "@/types/types";
import { auth } from "@clerk/nextjs/server";
import Image from "next/image";
import Link from "next/link";




const ProfileCard = async () => {
  const { userId: currentUserId  } = await auth();

  if (!currentUserId) return null;
  
  const { rows } = await poolDB.query<MyExtendedUserRow>(
    // for clear explanation of why we use "u.*" INSTEAD of just "*" is at the BOTTOM of this page
    // When the outer query selects a row from users (in this case just one, since WHERE u.id = $1), the 
    // subquery runs in the context of that row, and u.id refers to that specific user.
    `SELECT u.*, 
      (SELECT COUNT(*) FROM followers WHERE following_id = u.id) AS follower_count 
    FROM users u
    WHERE u.id = $1;
    `,[currentUserId]
  );
  const user = rows[0] // first (and only) result

  if (!user) return null;

  const {cover, avatar, name, surname, username, follower_count} = user

  return (
    <div className="p-4 bg-white rounded-lg shadow-md text-sm flex flex-col gap-6">
      <div className="h-20 relative">
        <Image
          src={cover || "/noCover.png"}
          alt=""
          fill
          className="rounded-md object-cover"
        />
        <Image
          src={avatar || "/noAvatar.png"}
          alt=""
          width={48}
          height={48}
          className="rounded-full object-cover w-12 h-12 absolute left-0 right-0 m-auto -bottom-6 ring-1 ring-white z-10"
        />
      </div>
      <div className="h-20 flex flex-col gap-2 items-center">
        <span className="font-semibold">
          {name && surname ? `${name} ${surname}` : username}
        </span>
        <div className="flex items-center gap-4">
          <div className="flex">
            <Image
              src="https://images.pexels.com/photos/19578755/pexels-photo-19578755/free-photo-of-woman-watching-birds-and-landscape.jpeg?auto=compress&cs=tinysrgb&w=800&lazy=load"
              alt=""
              width={12}
              height={12}
              className="rounded-full object-cover w-3 h-3"
            />
            <Image
              src="https://images.pexels.com/photos/19578755/pexels-photo-19578755/free-photo-of-woman-watching-birds-and-landscape.jpeg?auto=compress&cs=tinysrgb&w=800&lazy=load"
              alt=""
              width={12}
              height={12}
              className="rounded-full object-cover w-3 h-3"
            />
            <Image
              src="https://images.pexels.com/photos/19578755/pexels-photo-19578755/free-photo-of-woman-watching-birds-and-landscape.jpeg?auto=compress&cs=tinysrgb&w=800&lazy=load"
              alt=""
              width={12}
              height={12}
              className="rounded-full object-cover w-3 h-3"
            />
          </div>
          <span className="text-xs text-gray-500">
            {`${follower_count} Followers`}
          </span>
        </div>
        <Link href={`/profile/${username}`}>
          <button className="bg-blue-500 text-white text-xs p-2 rounded-md">
            View Profile
          </button>
        </Link>
      </div>
    </div>
  );
};

export default ProfileCard;

/*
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