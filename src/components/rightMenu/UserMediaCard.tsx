import poolDB from "@/lib/db";
import { MyExtendedUserRow } from "@/types/types";
import Image from "next/image";
import Link from "next/link";

const UserMediaCard = async ({ user }: { user: MyExtendedUserRow }) => {
  // const {rows: [postsWithMedia]} = await poolDB.query(
  const {rows: postsWithMedia} = await poolDB.query(
    `SELECT * FROM posts WHERE user_id = $1 AND img IS NOT NULL ORDER BY created_at DESC LIMIT 8`, [user.id]
  )

  return (
    <div className="p-4 bg-white rounded-lg shadow-md text-sm flex flex-col gap-4">
      {/* TOP */}
      <div className="flex justify-between items-center font-medium">
        <span className="text-gray-500">User Media</span>
        <Link href="/" className="text-blue-500 text-xs">
          See all
        </Link>
      </div>
      {/* BOTTOM */}
      <div className="flex gap-4 justify-between flex-wrap">
        {postsWithMedia
          ? postsWithMedia.map((post) => (
              <div className="relative w-1/5 h-24" key={post.id}>
                <Image
                  src={post.img!} // PLEASE NOTE: Use ! only when you're confident the value won't be null or undefined at runtime
                  alt=""
                  fill
                  className="object-cover rounded-md"
                />
              </div>
            ))
          : "No media found!"}
      </div>
    </div>
  );
};


export default UserMediaCard;
