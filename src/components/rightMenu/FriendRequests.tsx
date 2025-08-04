import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import FriendRequestList from "./FriendRequestList";
import poolDB from "@/lib/db";

const FriendRequests = async () => {
  const { userId: currentUserId } = await auth();

  if (!currentUserId) return null;
  const {rows: requests} = await poolDB.query(
    // using 'fr.*' instead of just '*' is to avoind confusion, 'fr.*' means we are refereing to everything in fr(follow_requests) and not everything in u(users)
    `SELECT 
      fr.*, 
      u.*
    FROM follow_requests fr
    JOIN users u ON fr.sender_id = u.id
    WHERE fr.receiver_id = $1
    `, [currentUserId]
    
    // OR

    // `SELECT 
    //   fr.*, 
    //   u.id AS sender_id,
    //   u.name AS sender_name,
    //   u.avatar AS sender_avatar
    // FROM follow_requests fr
    // JOIN users u ON fr.sender_id = u.id
    // WHERE fr.receiver_id = $1
    // `, [currentUserId]
  )
  // console.log("requests.....................", requests)

  if (requests.length === 0) return null;
  return (
    <div className="p-4 bg-white rounded-lg shadow-md text-sm flex flex-col gap-4">
      {/* TOP */}
      <div className="flex justify-between items-center font-medium">
        <span className="text-gray-500">Friend Requests</span>
        <Link href="/" className="text-blue-500 text-xs"> See all </Link>
      </div>
      {/* USER */}
      <FriendRequestList requests={requests}/>
      
    </div>
  );
};

export default FriendRequests;