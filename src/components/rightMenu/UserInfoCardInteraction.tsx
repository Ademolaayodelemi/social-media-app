"use client";

import { switchBlock, switchFollow } from "@/lib/actions";
import { useOptimistic, useState } from "react";

const UserInfoCardInteraction = ({ userId, isUserBlocked, isFollowing, isFollowingSent }: { userId: string, isUserBlocked: boolean, isFollowing: boolean, isFollowingSent: boolean }) => {
  
  const [userState, setUserState] = useState({
    following: isFollowing,
    blocked: isUserBlocked,
    followingRequestSent: isFollowingSent
  });


  const follow = async () => {
    switchOptimisticState("follow");
    try {
      // because we awaits response from "switchFollow(userId)", if any error in the "try" there trigger "throw new Error()" in the "catch()" of "switchFollow() function (inside "actions.ts"), 
      // the rest of the codes below this "await switchFollow(userId)" here will not run. Then "useState()" will revert the "useOptimistic" update
      await switchFollow(userId);
      setUserState((prev) => ({ //here we update "following" and "followingRequestSent" locally before the response from the db overides
        ...prev,
        following: false,
        followingRequestSent: !prev.following && !prev.followingRequestSent, //if NOT(!)following(false) AND NOT(!) followingRequestSent(false) the overall condition becomes true if both are false. Some explanation at the bottom.
      }));
    } catch (err) {
      console.log("error.....", err)
    }
  };


  const block = async () => {
    switchOptimisticState("block");
    try {
      await switchBlock(userId);
      setUserState((prev) => ({ ...prev, blocked: !prev.blocked })); //here we update "blocked" locally before the response from the db overides
    } catch (err) {
      console.log("error.....", err)
    }
  };

  const [optimisticState, switchOptimisticState] = useOptimistic(
    userState,
    (state, action: "follow" | "block") => {
      if (action === "follow") {
        return {
          ...state,
          following: false,
          followingRequestSent: !state.following && !state.followingRequestSent //if NOT(!)following(false) AND NOT(!) followingRequestSent(false) the overall condition becomes true if both are false. Some explanation at the bottom.
        };
      }
  // else
      return { ...state, blocked: !state.blocked };
    }
  );
  
  return (
    <>
      <form action={follow}>
        <button className="w-full bg-blue-500 text-white text-sm rounded-md p-2">
          { optimisticState.following ? "Following" :
            (optimisticState.followingRequestSent ? "Friend Request Sent" : "Follow")
          }
        </button>
      </form>
      <form action={block} className="self-end ">
        <button>
          <span className="text-red-400 text-xs cursor-pointer">
            {optimisticState.blocked ? "Unblock User" : "Block User"}
          </span>
        </button>
      </form>
    </>
  );
};

export default UserInfoCardInteraction;

/*
 followingRequestSent: !prev.following && !prev.followingRequestSent, //This sets followingRequestSent to true only if both:
 the user is not currently following (!prev.following), AND a follow request has not already been sent (!prev.followingRequestSent).
//meaning: "Only send a follow request if the user is not already following AND hasn’t already sent a request."

*/ 