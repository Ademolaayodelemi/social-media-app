"use client";
// const { user, isLoaded } = useUser();

// if (!isLoaded) return null; // Don't render until user is loaded

import { CommentRow, UserRow } from "@/types/types";
import { addComment } from "@/lib/actions";
import { useUser } from "@clerk/nextjs";
import Image from "next/image";
import { startTransition, useOptimistic, useState } from "react";
import DeleteComment from "./DeleteComment";

type CommentWithUser = CommentRow & {
  user_data: UserRow;
};

const CommentList = ({ previousComments, postId }: { previousComments: CommentWithUser[]; postId: number }) => {
  const { user } = useUser();
  // console.log("user...............", user)
  
  
  const [commentDesc, setCommentDesc] = useState("");
  const [commentState, setCommentState] = useState(previousComments);


  const [optimisticComments, addOptimisticComment] = useOptimistic(
    commentState,
    (state, data: CommentWithUser) => [data, ...state]
  );
  const addNewComment = async () => {
    if (!user || !commentDesc.trim()) return;

    // because we are not using server action with our form this time, useOptimistic's updater (addOptimisticComment) is outside of a server action which is
    //  required to keep optimistic updates predictable and aligned with concurrent rendering. So we wrap the "addOptimisticComment" inside "startTransition"
    const commentData = {
      id: `temp-${Math.random()}`,
      description: commentDesc,
      created_at: new Date(),
      updated_at: new Date(),
      user_id: user.id,
      post_id: postId,
      user_data: {
        id: user.id,
        username: user.username ?? user.firstName ?? "You",
        avatar: user.imageUrl ?? "/noAvatar.png",
        name: user.firstName ?? "",
        surname: user.lastName ?? "",
        cover: "",
        description: "",
        city: "",
        work: "",
        school: "",
        website: "",
        created_at: new Date(),
      },
    }
    startTransition(() => {
      addOptimisticComment(commentData);
    });
    setCommentDesc(""); // clear input
    
    try {
      // const newComment = await addComment(postId, desc);
      await addComment(postId, commentDesc);
      setCommentState((prev) => [commentData, ...prev]);
    } catch (err) {
      console.error("Failed to add comment:", err);
    }
  };

  return (
    <>
      {user && ( //if no "user", this part will not show
        <div className="flex items-center gap-4 mt-4">
          <Image
            src={user.imageUrl || "/noAvatar.png"}
            alt={`${user.username || "User"}'s avatar`}
            width={32}
            height={32}
            className="w-8 h-8 rounded-full"
          />
          <form onSubmit={(e) => {
              e.preventDefault();
              addNewComment();
            }}
            className="flex-1 flex items-center justify-between bg-slate-100 rounded-xl text-sm px-6 py-2 w-full"
          >
            <input
              type="text"
              placeholder="Write a comment..."
              className="bg-transparent outline-none flex-1"
              value={commentDesc}
              // we'll use an emoji component to change the description, that is why I use a state instead of formData
              onChange={(e) => setCommentDesc(e.target.value)} //here we just decided to the normal react form instead of the NextJs concept
              maxLength={280}
            />
            <button type="submit" disabled={!commentDesc.trim()} className="ml-2"> {/* if field is empty(!commentDesc.trim()) disable button */}
              <Image
                src="/emoji.png"
                alt="Send"
                width={16}
                height={16}
                className="cursor-pointer"
              />
            </button>
          </form>
        </div>
      )}


      <div className="mt-6">
        {optimisticComments.map((comment) => (
          <div className="flex gap-4 justify-between mt-6" key={comment.id}>
            {/* AVATAR */}
            <Image
              src={comment.user_data.avatar || "/noAvatar.png"}
              alt={`${comment.user_data.username || "Unknown"}'s avatar`}
              width={40}
              height={40}
              className="w-10 h-10 rounded-full"
            />
            {/* DESC */}
            <div className="flex flex-col gap-2 flex-1">
              <span className="font-medium">
                {comment.user_data.name && comment.user_data.surname
                  ? `${comment.user_data.name} ${comment.user_data.surname}`
                  : comment.user_data.username || "Unknown user"}
              </span>
              <p>{comment.description}</p>
              <div className="flex items-center gap-8 text-xs text-gray-500 mt-2">
                <div className="flex items-center gap-4">
                  <Image
                    src="/like.png"
                    alt="Like icon"
                    width={12}
                    height={12}
                    className="cursor-pointer w-4 h-4"
                  />
                  <span className="text-gray-300">|</span>
                  <span className="text-gray-500">0 Likes</span>
                </div>
                <div className="">Reply</div>
              </div>
            </div>
            {/* ICON */}
            {user?.id === comment.user_data.id && <DeleteComment commentId={comment.id as number} />}
          </div>
        ))}
      </div>
    </>
  );
};

export default CommentList;

/*




--------------------- startTransition and useTransition ---------------------
Important Notes
- Inside startTransition, React may delay or interrupt rendering.
- Only wrap non-urgent state updates.
- Don't use it for things that must feel immediate (e.g., button clicks that show dialogs).
--------------------- startTransition  ---------------------
startTransition is a function from React that lets you mark updates as non-urgent or low priority, so 
they don’t block more critical updates like user input. It's particularly useful in concurrent rendering introduced with React 18+.

📌 Why use startTransition?
By default, React treats all state updates as urgent. But sometimes, you want an update to happen in the 
background, especially if it's heavy (e.g. fetching data, rendering a big list, etc.), and shouldn't block things like typing or clicking.
That’s where startTransition comes in — it tells React:
“This update can be interrupted if needed. Prioritize responsiveness over finishing this update immediately.”
import { startTransition } from 'react';

startTransition(() => {
  // non-urgent update here
  setState(heavyOrDeferredState);
  });

Let’s say you have a search box that filters a big list.

Without startTransition:
<input onChange={e => setQuery(e.target.value)} />
This causes re-render with each keystroke — it can lag if the list is huge.

With startTransition:
<input
  onChange={(e) => {
    const value = e.target.value;
    startTransition(() => {
      setQuery(value); // happens in background
    });
  }}
/>
Now, typing stays responsive, and React can pause the filtering if the user keeps typing.


  ---------------------  useTransition ---------------------
With useTransition
React also offers useTransition, a hook version that gives you a isPending boolean to show loading
const [isPending, startTransition] = useTransition();

<input
  onChange={(e) => {
    const value = e.target.value;
    startTransition(() => {
      setQuery(value);
    });
  }}
/>

{isPending && <Spinner />}


*/ 