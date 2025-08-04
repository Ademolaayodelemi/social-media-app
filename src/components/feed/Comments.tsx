import CommentList from "./CommentList";
import poolDB from "@/lib/db";

const Comments = async ({postId}: {postId:number}) => {

  const { rows: prevComments } = await poolDB.query(
    // { rows: [prevComments] } will only return the first comment. { rows: prevComments } will return all comments
    // Always use row_to_json(u) NOT row_to_json(u.*) unless you have a very specific reason
  `SELECT 
      c.*, 
      row_to_json(u) AS user_data
    FROM comments c
    JOIN users u ON  u.id = c.user_id
    WHERE c.post_id = $1
  `, [postId])

  return (
    <div className="">
      {/* WRITE */}
      <CommentList previousComments={prevComments} postId={postId}/>
    </div>
  );
};

export default Comments;

/*
comments...................... {
  id: 'ea2c4b1c-8ab9-4569-8920-46d7b2d37daa',
  description: 'Photographer and blogger.',
  created_at: 2024-02-14T19:53:37.834Z,
  updated_at: 2025-06-01T03:03:43.694Z,
  user_id: 'ea2c4b1c-8ab9-4569-8920-46d7b2d37daa',
  post_id: 1021,
  username: 'omunroe',
  avatar: 'https://i.pravatar.cc/150?img=46',
  cover: 'https://picsum.photos/800/200?random=46',
  name: 'Ororo',
  surname: 'Munroe',
  city: 'Queens',
  school: 'Harvard',
  work: 'Gamma Lab',
  website: 'https://omunroe.com'
}



comments22222222...................... {
  id: 'ea2c4b1c-8ab9-4569-8920-46d7b2d37daa',
  description: 'Photographer and blogger.',
  created_at: 2024-02-14T19:53:37.834Z,
  updated_at: 2025-06-01T03:03:43.694Z,
  user_id: 'ea2c4b1c-8ab9-4569-8920-46d7b2d37daa',
  post_id: 1021,
  username: 'omunroe',
  avatar: 'https://i.pravatar.cc/150?img=46',
  cover: 'https://picsum.photos/800/200?random=46',
  name: 'Ororo',
  surname: 'Munroe',
  city: 'Queens',
  school: 'Harvard',
  work: 'Gamma Lab',
  website: 'https://omunroe.com'
}
comments22222
*/ 