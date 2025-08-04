// import { User } from "@prisma/client";
import { MyExtendedUserRow } from "@/types/types";
import Ad from "../Ad";
import Birthdays from "./Birthdays";
import FriendRequests from "./FriendRequests";
import UserInfoCard from "./UserInfoCard";
import UserMediaCard from "./UserMediaCard";
import { Suspense } from "react";

const RightMenu = ({ user }: { user?: MyExtendedUserRow }) => {
  // console.log("user....................", user)
  return (
    <div className="flex flex-col gap-6">
      {user ? (
        <>
        {/*below we wrap the components in a <Suspense> boundary. This means the fallback will be shown while the promise is being resolved. */}
          <Suspense fallback="loading...">
            <UserInfoCard user={user} />
          </Suspense>
          <Suspense fallback="loading...">
            <UserMediaCard user={user} />
          </Suspense>
        </>
      ) : null}
      <FriendRequests />
      <Birthdays />
      <Ad size="md" />
    </div>
  );
};

export default RightMenu;