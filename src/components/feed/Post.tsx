import Image from "next/image";
import Comments from "./Comments";
import PostInteraction from "./PostInteraction";
import { Suspense } from "react";
import PostInfo from "./PostInfo";
import { auth } from "@clerk/nextjs/server";
import { PostRow, UserRow } from "@/types/types";

// types
export interface PostType extends PostRow {
  user_data: UserRow // Use nesting like this(instead of extends) when "user" is a separate(nested) object inside Post.
  like_user_ids: string[];
  comment_count: number;
}

const Post = async ({ post }: { post: PostType }) => {
  const { userId: currentUserId } = await auth();
  return (
    <div className="flex flex-col gap-4">
      {/* User Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Image
            src={post.user_data.avatar || "/noAvatar.png"}
            width={40}
            height={40}
            alt=""
            className="w-10 h-10 rounded-full"
          />
          <span className="font-medium">
              {post.user_data.name && post.user_data.surname 
              ? `${post.user_data.name} ${post.user_data.surname}` 
              : post.user_data.username}
          </span>
        </div>
        {currentUserId === post.user_data.id && <PostInfo postId={post.id} />}
      </div>
      {/* Post Description & Image */}
      <div className="flex flex-col gap-4">
        {post.img && (
          <div className="w-full min-h-96 relative">
            <Image
              src={post.img}
              fill
              className="object-cover rounded-md"
              alt=""
            />
          </div>
        )}
        <p>{post.description}</p>
      </div>
     {/* Post Interactions */}
      <Suspense fallback="Loading...">
        <PostInteraction
          postId={post.id}
          likes={post.like_user_ids} // array of id of users that liked the post (this is already an array due to the "json_agg" in our query).
          numberOfcomment={post.comment_count}
        />
      </Suspense>
      <Suspense fallback="Loading...">
        <Comments postId={post.id} />
      </Suspense>
    </div>
  );
};

export default Post;