import { auth } from "@clerk/nextjs/server";
import Image from "next/image";
import Link from "next/link";
import UserInfoCardInteraction from "./UserInfoCardInteraction";
import UpdateUser from "./UpdateUser";
import { MyExtendedUserRow } from "@/types/types";
import poolDB from "@/lib/db";

const UserInfoCard = async ({ user }: { user: MyExtendedUserRow }) => {
  
  const createdAtDate = new Date(user.created_at);
  const formattedDate = createdAtDate.toLocaleDateString("en-UK", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const { userId: currentUserId } = await auth();

  if (!currentUserId) return null;

  
  const [blockResult, followResult, followRequestResult] = await Promise.all([ //CHECK BOTTOM FOR EXPLANATION
    poolDB.query(`SELECT 1 FROM blocks WHERE blocker_id = $1 AND blocked_id = $2 LIMIT 1`, [currentUserId, user.id]),
    poolDB.query(`SELECT 1 FROM followers WHERE follower_id = $1 AND following_id = $2 LIMIT 1`, [currentUserId, user.id]),
    poolDB.query(`SELECT 1 FROM follow_requests WHERE sender_id = $1 AND receiver_id = $2 LIMIT 1`, [currentUserId, user.id])
  ])

    // If you're sure rowCount will always be a number (as it usually is with pg.QueryResult), you can use a "non-null assertion"(!)
    // PLEASE NOTE: Use ! only when you're confident the value won't be null or undefined at runtime
    // You can also do: const isUserBlocked = "blockResult &&" blockResult.rowCount > 0;
    const isUserBlocked = blockResult.rowCount! > 0
    const isFollowing = followResult.rowCount! > 0
    const isFollowingSent = followRequestResult.rowCount! > 0

const {id, name, surname, username, description, city, work, school, website } = user
  return (
    <div className="p-4 bg-white rounded-lg shadow-md text-sm flex flex-col gap-4">
      {/* TOP */}
      <div className="flex justify-between items-center font-medium">
        <span className="text-gray-500">User Information</span>
        {currentUserId === user.id ? ( <UpdateUser user={user}/>) : ( <Link href="/" className="text-blue-500 text-xs">See all</Link> )}
      </div>
      {/* BOTTOM */}
      <div className="flex flex-col gap-4 text-gray-500">
        <div className="flex items-center gap-2">
          <span className="text-xl text-black">
            {" "}
            {name && surname ? `${name} ${surname}` : username}
          </span>
          <span className="text-sm">@{username}</span>
        </div>
        {description && <p>{description}</p>}
        {city && (
          <div className="flex items-center gap-2">
            <Image src="/map.png" alt="" width={16} height={16} />
            <span> Living in <b>{city}</b></span>
          </div>
        )}
        {school && (
          <div className="flex items-center gap-2">
            <Image src="/school.png" alt="" width={16} height={16} />
            <span>Went to <b>{school}</b></span>
          </div>
        )}
        {work && (
          <div className="flex items-center gap-2">
            <Image src="/work.png" alt="" width={16} height={16} />
            <span>Works at <b>{work}</b></span>
          </div>
        )}
        <div className="flex items-center justify-between">
          {website && (
            <div className="flex gap-1 items-center">
              <Image src="/link.png" alt="" width={16} height={16} />
              <Link href={website} className="text-blue-500 font-medium">{website}</Link>
            </div>
          )}
          <div className="flex gap-1 items-center">
            <Image src="/date.png" alt="" width={16} height={16} />
            <span>Joined {formattedDate}</span>
          </div>
        </div>
        {
          //here we are using "currentUserId &&" to make sure that there is a "currentUserId" before doing the comparism (currentUserId !== id)
          currentUserId !== id && ( 
          <UserInfoCardInteraction
            userId={id}
            isUserBlocked={isUserBlocked}
            isFollowing={isFollowing}
            isFollowingSent={isFollowingSent}
          />
        )}
      </div>
    </div>
  );
};

export default UserInfoCard;

/*
  -------poolDB.query(`SELECT 1 FROM blocks WHERE blocker_id = $1 AND blocked_id = $2 LIMIT 1`, [currentUserId, user.id]),-----
  What this query does:
  This query checks whether your user (currentUserId) has blocked another user (user.id).

  blocks is the table that keeps track of which users have blocked whom.
  blocker_id = $1: We're looking for a row where the blocker is you (currentUserId).
  blocked_id = $2: And the blocked person is the other user (user.id).
  SELECT 1: We're just selecting the number 1 (not actual data), because we only care whether such a row exists, not what’s in it.
  LIMIT 1: We only need to know if at least one match exists, so we stop after finding one.

What we get back:
If a matching row exists, the query returns one row with the number 1 → ✅ this means you have blocked that user.
If no row is returned, it means you have not blocked that user.

use case:
This query is used before showing content or sending a request, to prevent interaction between users if one has blocked the other.
  

-------"poolDB.query(`SELECT 1 FROM followers WHERE follower_id = $1 AND following_id = $2 LIMIT 1`, [currentUserId, user.id]),"-----
What it does:
This query checks:
"Is currentUserId currently following user.id?"
followers table: Stores records of people following others.
follower_id = $1: This is you (currentUserId) — the person doing the following.
following_id = $2: This is the other user (user.id) — the person being followed.
SELECT 1: You don’t care about the data itself — just whether a matching row exists.
LIMIT 1: You only need to know if it happens at least once.

What it returns:
✅ A row with 1 = you're following that user.
❌ No row = you're not following that user.




-------poolDB.query(`SELECT 1 FROM follow_requests WHERE sender_id = $1 AND receiver_id = $2 LIMIT 1`, [currentUserId, user.id])-----
What it does:
This query checks:
"Has currentUserId sent a follow request to user.id?"
follow_requests table: Keeps track of pending follow requests (for private accounts, etc.).
sender_id = $1: This is you (currentUserId) — the one who sent the request.
receiver_id = $2: This is the target user — the one who might accept it.
SELECT 1: Only checking if such a row exists.
LIMIT 1: No need to search further after the first match.

What it returns:
✅ A row with 1 = you've already sent a follow request.
❌ No row = you haven’t sent one (yet).
*/ 