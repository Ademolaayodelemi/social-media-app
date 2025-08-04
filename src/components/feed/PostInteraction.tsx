"use client"

// import { Heart, HeartOff } from 'lucide-react'; // Icon components
// import { ThumbsUp } from 'lucide-react';
import { switchLike } from "@/lib/actions";
// import { useAuth } from "@clerk/nextjs";
import Image from "next/image";
import { useOptimistic, useState } from "react";


type PostInteractionProps = {
  postId: number;
  likes: string[]; // Array of user IDs who liked the post (the query is designed to return array)
  numberOfcomment: number; // total number of comments on the post
};

// Main component for rendering post interactions (like, comment, share)
const PostInteraction = ({ postId, likes, numberOfcomment }: PostInteractionProps) => {

  // const { userId } = useAuth(); // we use "useAuth()" inside client component // it should be uncomment later
  const userId = "user_2wY1mGYMM7qvlVqTgcV00VhaJcY" // this is just for testing. It should be deleted later
  
  
  // Initial like state derived from current user's ID
  const initialLikeState = {
      likeCount: likes.length,
      isLiked: userId ? likes.includes(userId) : false, // "likes.includes(userId)" checks if the current user’s ID exists in the likes array (if true, they have already liked the post).
    };
    
    // Local state to hold the actual like status and count
    // const [likeState, setLikeState] = useState(initialLikeState);
    const [likeState, setLikeState] = useState(initialLikeState);
    // Optimistic state for instant UI feedback. This creates a temporary state before the server confirms the action.
    const [optimisticLike, updateOptimisticLike] = useOptimistic(
      likeState,
      (state) => ({
        likeCount: state.isLiked ? state.likeCount - 1 : state.likeCount + 1,
        isLiked: !state.isLiked,
      })
    );
  
  //  Handler to toggle like on the post. Uses optimistic UI, then updates the real state after server call.
  const handleLikeAction = async () => {
    if (!userId) return
    // type ({ likeCount: number; isLiked: boolean; } | undefined) is inferred automatically by TypeScript based on how we use useOptimistic.
    updateOptimisticLike(undefined); //dummy argument
    try {
      await switchLike(postId); // actual server call to like/unlike
      // update local state after confirmation
      setLikeState((state) => ({ 
        likeCount: state.isLiked ? state.likeCount - 1 : state.likeCount + 1,
        isLiked: !state.isLiked,
      }));
    } catch (err) {
      console.error("Failed to like the post:", err);
    }
  };

  return (
    <div className="flex items-center justify-between text-sm my-4">
      <div className="flex gap-8">
        <div className="flex items-center gap-4 bg-slate-50 p-2 rounded-xl">
          <form action={handleLikeAction}>
            <button>
              <Image
                src={optimisticLike.isLiked ? "/liked.png" : "/like.png"}
                width={16}
                height={16}
                alt=""
                className="cursor-pointer"
              />
              {/* <ThumbsUp /> */}
            </button>
          </form>
          <span className="text-gray-300">|</span>
          <span className="text-gray-500">
            {optimisticLike.likeCount}
            <span className="hidden md:inline"> Likes</span>
          </span>
        </div>
        <div className="flex items-center gap-4 bg-slate-50 p-2 rounded-xl">
          <Image
            src="/comment.png"
            width={16}
            height={16}
            alt=""
            className="cursor-pointer"
          />
          <span className="text-gray-300">|</span>
          <span className="text-gray-500">
            {numberOfcomment}<span className="hidden md:inline"> Comments</span>
          </span>
        </div>
      </div>
      <div className="">
        <div className="flex items-center gap-4 bg-slate-50 p-2 rounded-xl">
          <Image
            src="/share.png"
            width={16}
            height={16}
            alt=""
            className="cursor-pointer"
          />
          <span className="text-gray-300">|</span>
          <span className="text-gray-500">
            <span className="hidden md:inline"> Share</span>
          </span>
        </div>
      </div>
    </div>
  );



// return (
//   <div className="flex flex-col items-start space-y-2">
//     {/* Like button with heart icon */}
//     <button
//       onClick={() => startTransition(likeAction)}
//       className="flex items-center space-x-1 text-red-500 hover:text-red-600 disabled:opacity-50"
//       disabled={isPending}
//       >
//       {optimisticLike.isLiked ? (
//         // Filled heart when liked
//         <Heart fill="currentColor" className="w-5 h-5" />
//       ) : (
//         // Outline heart when not liked
//         <HeartOff className="w-5 h-5" />
//       )}
//       <span>{optimisticLike.likeCount}</span>
//     </button>

//     {/* Display comment count */}
//     <span className="text-sm text-gray-600">{commentNumber} comments</span>

//     {/* Error message with retry option */}
//     {error && (
//       <div className="text-xs text-red-600">
//         {error}{' '}
//         <button onClick={likeAction} className="underline">
//           Retry
//         </button>
//       </div>
//     )}
//   </div>
// );
};

export default PostInteraction;




//we use the setLikeState() here to trigger a re-render(calls the component function again) only if the new value is different from the previous one. (THIS CLAIM AHAS NOT BEEN CONFIRMED BY ME)