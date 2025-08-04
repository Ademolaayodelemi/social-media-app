
import { auth } from "@clerk/nextjs/server";
import StoryList from "./StoryList";
import poolDB from "@/lib/db";

const Stories = async () => {
  const { userId: currentUserId } = await auth();

  if (!currentUserId) return null;

  const {rows} = await poolDB.query(
  // const {rows: [stories]} = await poolDB.query(
    /*
    Get non-expired stories
    Only from people you follow or yourself(currentUserId)
    With user info nested neatly in user_data

    Where I am the the follower (WHERE f.follower_id = $1) and the person I am following has story in the story table (AND f.following_id = s.user_id)
    */ 
    `SELECT s.*,
        row_to_json(u) AS user_data
    FROM stories s
    JOIN users u ON s.user_id = u.id
    WHERE s.expires_at > NOW()
        AND (
          EXISTS ( SELECT 1 FROM followers f WHERE f.follower_id = $1 AND f.following_id = s.user_id ) 
        OR s.user_id = $1 ) ORDER BY created_at DESC`, [currentUserId]
  );
  return (
    <div className="p-4 bg-white rounded-lg shadow-md overflow-scroll text-xs scrollbar-hide">
      <div className="flex gap-8 w-max">
        <StoryList stories={rows} currentUserId={currentUserId}/>
        {/* <StoryList stories={stories} currentUserId={currentUserId}/> */}
      </div>
    </div>
  );
};

export default Stories;
/*
f.following_id = s.user_id means the person/people i'm following that have story in the stort table
AND f.follower_id = $1 means and the fo

Line-by-Line Explanation
----------------------------
"SELECT s.*,
row_to_json(u) AS user_data"

👉 Get all columns from the stories table (s.*)
👉 Also get all user columns from the users table, but pack them into a single nested JSON object and call it "user_data"
----------------------------

"JOIN users u ON s.user_id = u.id"
👉 We're joining the users table so that we can get info(user details) about the user who posted the story(story poster)
👉 s.user_id = u.id connects each story to the right user
----------------------------
WHERE s.expires_at > NOW()
👉 Only include stories that haven’t expired yet
----------------------------

AND (
  EXISTS (
    SELECT 1
    FROM followers f
    WHERE f.follower_id = $1 AND f.following_id = s.user_id
  )
  OR s.user_id = $1
)

Where I am the the follower (WHERE f.follower_id = $1) and the person I am following has story in the story table (AND f.following_id = s.user_id)

EXISTS (...): means checks if the story’s author is followed by the current user
"OR s.user_id = $1": means includes current user stories too

The EXISTS operator is used to test for the existence of any record in a sub query. It returns TRUE if the sub query returns one or more records.
There is also "NOT EXISTS"
Checks if the currently logged-in user is following the person who posted the story.
"EXISTS (...)" means checks if the current user is following the story's user (f.follower_id = $1 AND f.following_id = s.user_id). includes the current user's own stories (OR s.user_id = $1).
"f.following_id = s.user_id AND f.follower_id" mean if the "id" if the person is in the "stories" table AND also in the "followers" table if TRUE, it means i am following the story teller
----------------------------
----------------------------
*/ 
