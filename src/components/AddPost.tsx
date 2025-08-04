"use client";

import { useUser } from "@clerk/nextjs";
// import { auth } from "@clerk/nextjs/server";
import { CldUploadWidget, CloudinaryUploadWidgetInfo } from "next-cloudinary";
import Image from "next/image";
import { useState } from "react";
import AddPostButton from "./AddPostButton";
import { addPost } from "@/lib/actions";

const AddPost = () => {
  const { user, isLoaded } = useUser();
  const [img, setImg] = useState<{ secure_url: string } | null>();

  if (!isLoaded) {
    return "Loading...";
  }

  return (
    <div className="p-4 bg-white shadow-md rounded-lg flex gap-4 justify-between text-sm">
      {/* AVATAR */}
      <Image
        src={user?.imageUrl || "/noAvatar.png"}
        alt=""
        width={48}
        height={48}
        className="w-12 h-12 object-cover rounded-full"
      />
      {/* POST */}
      <div className="flex-1">
        {/* TEXT INPUT */}
        <form
          /*
          Here, instead of passing formAction directly, you're passing an anonymous arrow function that: receives the FormData, then calls formAction, manually adding extra arguments like cover.
          This pattern is useful when you need to: Send additional context or state to the action (e.g., from React state like an uploaded image URL), Or modify the form data before calling the handler.
           here we added an anonymous/arrow function bcos we are passing an object to the formAction function so as to be able to include "cover" as extra payload along with "formData"
          */ 
          action={(formData)=>addPost(formData, img?.secure_url || "")} // “If img exists and has a secure_url, use that. Otherwise, just use an empty string.”
          className="flex gap-4">
          <textarea
            placeholder="What's on your mind?"
            className="flex-1 bg-slate-100 rounded-lg p-2"
            name="desc"
          ></textarea>
          <div className="">
            <Image
              src="/emoji.png"
              alt=""
              width={20}
              height={20}
              className="w-5 h-5 cursor-pointer self-end"
            />
            <AddPostButton />
          </div>
        </form>
        {/* POST OPTIONS */}
        <div className="flex items-center gap-4 mt-4 text-gray-400 flex-wrap">
          <CldUploadWidget
            uploadPreset="larrySocialPreset"
            onSuccess={(result, { widget }) => {
              setImg(result.info as CloudinaryUploadWidgetInfo); // we use type "CloudinaryUploadWidgetInfo" from Cloudinary
              widget.close(); // this will make the widget to close itself after the state is set
            }}
          >
            {({ open }) => { //this open is a function provided by the widget that opens the upload dialog when called. When the user clicks the UI, open() is called to let them pick an image.
              return (
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => open()}> <Image src="/addimage.png" alt="" width={20} height={20} /> Photo </div>
              );
            }}
          </CldUploadWidget>
          <div className="flex items-center gap-2 cursor-pointer"> <Image src="/addVideo.png" alt="" width={20} height={20} /> Video </div>
          <div className="flex items-center gap-2 cursor-pointer"> <Image src="/poll.png" alt="" width={20} height={20} /> Poll </div>
          <div className="flex items-center gap-2 cursor-pointer"> <Image src="/addevent.png" alt="" width={20} height={20} /> Event </div>
        </div>
      </div>
    </div>
  );
};

export default AddPost;
