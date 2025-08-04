"use client";

import { deleteComment } from "@/lib/actions";
import { useState } from "react";
import { Ellipsis } from "lucide-react";

const DeleteComment = ({ commentId }: { commentId: number }) => {
  const [open, setOpen] = useState(false);

  const handleDelete = async () => {
    try {
      await deleteComment(commentId); // call the action
      window.location.reload(); // reload the page
    } catch (err) {
      console.error("Failed to delete comment:", err);
    }
  };

  return (
    <div className="relative">
      <Ellipsis
        onClick={() => setOpen((prev) => !prev)}
        className="cursor-pointer"
      />

      {open && (
        <div className="absolute top-4 right-0 bg-white p-4 w-32 rounded-lg flex flex-col gap-2 text-xs shadow-lg z-30">
          <button
            onClick={handleDelete}
            className="text-red-500 text-left hover:underline"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
};

export default DeleteComment;





























// "use client";

// // import { useState, startTransition } from "react";
// // import DeleteComment from "./DeleteComment"; // adjust path
// import { CommentRow } from "@/types/types";

// import { deleteComment } from "@/lib/actions";
// import { useState } from "react";
// import { Ellipsis } from 'lucide-react';

// const CommentList = ({ initialComments }: { initialComments: CommentRow[] }) => {
//   const [comments, setComments] = useState(initialComments);

//   const handleDelete = (id: number) => {
//     // Optimistically update the UI
//     setComments((prev) => prev.filter((comment) => comment.id !== id));

//     // Actually delete from DB
//     startTransition(() => {
//       deleteComment(id).catch((err) => {
//         console.error("Delete failed:", err);
//         // Optionally: rollback UI
//       });
//     });
//   };

//   return (
//     <div>
//       {comments.map((comment) => (
//         <div key={comment.id} className="flex justify-between items-center">
//           <p>{comment.text}</p>
//           <deleteComment commentId={comment.id} onDelete={handleDelete} />
//         </div>
//       ))}
//     </div>
//   );
// };

// export default CommentList;




























// "use client";

// import { deleteComment } from "@/lib/actions";
// import { useState } from "react";
// import { Ellipsis } from 'lucide-react';

// const DeleteComment = ({ commentId }: { commentId: number }) => {
//   const [open, setOpen] = useState(false);

//   const delcommemt = () => {
// console.log("testing.......................")
//     deleteComment.bind(null, commentId);
//     try {

//     } catch(err){
//       console.log(err)
//     }
//   }

//   return (
//     <div className="relative">
//       <Ellipsis 
//         onClick={() => setOpen((prev) => !prev)}
//         className="cursor-pointer"
//       />
   
//       {open && (
//         <div className="absolute top-4 right-0 bg-white p-4 w-32 rounded-lg flex flex-col gap-2 text-xs shadow-lg z-30">
         
//           <form action={delcommemt}>
//             <button className="text-red-500" onClick={delcommemt}>Delete</button>
//           </form>
//         </div>
//       )}
//     </div>
//   );
// };

// export default DeleteComment;