"use client";

import { updateProfile } from "@/lib/actions";
import Image from "next/image";
import { useActionState, useState } from "react";
import { CldUploadWidget, CloudinaryUploadWidgetInfo } from "next-cloudinary";
import { useRouter } from "next/navigation";// use this (NOT the "next/router" one)
import UpdateButton from "./UpdateButton";
import { MyExtendedUserRow } from "@/types/types";



const UpdateUser = ({ user }: { user: MyExtendedUserRow }) => {
  const [openPanel, setOpenPanel] = useState(false);
  // const [cover, setCover] = useState<any>(false);
  const [cover, setCover] = useState<{ secure_url: string } | null>();

  // inside the formAction (updateProfile) you can make CRUD operation or whatever we want AND ALSO return  a new state meaning whatever you return will be the new state.
  const [state, formAction] = useActionState(updateProfile, {success: false, error: false}); // In earlier/old React Canary versions, this API was part of React DOM and called useFormState.

  const router = useRouter();

  const handleClose = () => {
    setOpenPanel(false);
    if (state.success) router.refresh(); //We cn also revalidate the path in the server action
  };
  // larryUploads
  return (
    <>
      <span className="text-blue-500 text-xs cursor-pointer" onClick={() => setOpenPanel(true)} > Update </span>

      {openPanel && (
        <div className="absolute w-screen h-screen left-0 top-0 bg-black bg-opacity-65 flex items-center justify-center z-50 ">
          <form
          /*
          Here, instead of passing formAction directly, you're passing an anonymous arrow function that: receives the FormData, then calls formAction, manually adding extra arguments like cover.
          This pattern is useful when you need to: Send additional context or state to the action (e.g., from React state like an uploaded image URL), Or modify the form data before calling the handler.
           here we added an anonymous/arrow function bcos we are passing an object to the formAction function so as to be able to include "cover" as extra payload along with "formData"
          */
            action={(formData) => formAction({ formData, cover: cover?.secure_url || "" })} // “If cover exists and has a secure_url, use that. Otherwise, just use an empty string.”
            className="p-12 bg-white rounded-lg shadow-md flex flex-col gap-2 w-full md:w-1/2 xl:w-1/3 relative"
          >
            {/* TITLE */}
            <h1>Update Profile</h1>
            <div className="mt-4 text-xs text-gray-500"> Use the navbar profile to change the avatar or username. </div>
            {/* COVER PIC UPLOAD */}
            <CldUploadWidget uploadPreset="larrySocialPreset" onSuccess={(result) => setCover(result.info as CloudinaryUploadWidgetInfo)} >
              {({ open }) => { //this open is a function provided by the widget that opens the upload dialog when called. When the user clicks the UI, open() is called to let them pick an image.
                return (
                  <div className="flex flex-col gap-4 my-4" onClick={() => open()} >
                    <label htmlFor="">Cover Picture</label>
                    <div className="flex items-center gap-2 cursor-pointer">
                      <Image
                        src={user.cover || "/noCover.png"}
                        alt=""
                        width={48}
                        height={32}
                        className="w-12 h-8 rounded-md object-cover"
                      />
                      <span className="text-xs underline text-gray-600"> Change </span>
                    </div>
                  </div>
                );
              }}
            </CldUploadWidget>

            
            {/* WRAPPER */}
            <div className="flex flex-wrap justify-between gap-2 xl:gap-4">

              {/* INPUT */}
              <div className="flex flex-col gap-4">
                <label htmlFor="" className="text-xs text-gray-500"> Name </label>
                <input
                  type="text"
                  placeholder={user.name || "John"}
                  className="ring-1 ring-gray-300 p-[13px] rounded-md text-sm"
                  name="name" />
              </div>
              <div className="flex flex-col gap-4">
                <label htmlFor="" className="text-xs text-gray-500"> Surname </label>
                <input
                  type="text"
                  placeholder={user.surname || "Doe"}
                  className="ring-1 ring-gray-300 p-[13px] rounded-md text-sm"
                  name="surname" />
              </div>
              {/* INPUT */}
              <div className="flex flex-col gap-4">
                <label htmlFor="" className="text-xs text-gray-500"> Description </label>
                <input
                  type="text"
                  placeholder={user.description || "Life is beautiful..."}
                  className="ring-1 ring-gray-300 p-[13px] rounded-md text-sm"
                  name="description" />
              </div>
              {/* INPUT */}
              <div className="flex flex-col gap-4">
                <label htmlFor="" className="text-xs text-gray-500"> City </label>
                <input
                  type="text"
                  placeholder={user.city || "New York"}
                  className="ring-1 ring-gray-300 p-[13px] rounded-md text-sm"
                  name="city" />
              </div>
              {/* INPUT */}
              <div className="flex flex-col gap-4">
                <label htmlFor="" className="text-xs text-gray-500"> School </label>
                <input
                  type="text"
                  placeholder={user.school || "MIT"}
                  className="ring-1 ring-gray-300 p-[13px] rounded-md text-sm"
                  name="school" />
              </div>
              {/* INPUT */}

              <div className="flex flex-col gap-4">
                <label htmlFor="" className="text-xs text-gray-500"> Work </label>
                <input
                  type="text"
                  placeholder={user.work || "Apple Inc."}
                  className="ring-1 ring-gray-300 p-[13px] rounded-md text-sm"
                  name="work" />
              </div>
              {/* INPUT */}

              <div className="flex flex-col gap-4">
                <label htmlFor="" className="text-xs text-gray-500"> Website </label>
                <input
                  type="text"
                  placeholder={user.website || "lama.dev"}
                  className="ring-1 ring-gray-300 p-[13px] rounded-md text-sm"
                  name="website"
                />
              </div>
            </div>

            
            {/* useFormStatus will not return status information for a <form> rendered in the same component. 
            The useFormStatus Hook only returns status information for a parent <form> and not for any <form> 
            rendered in the same component calling the Hook, or child components. 
            useFormStatus does not track the form rendered in this component `pending` will never be true if we don't externalise the 
            button (by creating <UpdateButton/>) and call the "useFormStatus" inside of it
            That is why we called useFormStatus from inside <UpdateButton/> and then locate <UpdateButton/> inside this <form>.
            */}
            <UpdateButton/>

            {state.success && ( <span className="text-green-500">Profile has been updated!</span> )}
            {state.error && ( <span className="text-red-500">Something went wrong!</span> )}

            <div className="absolute text-xl right-5 top-3 cursor-pointer" onClick={handleClose} > X </div>
          </form>
        </div>
      )}
    </>
  );
};

export default UpdateUser;

/*

Key Concepts Used
Feature	Description
useState	Manages uploaded image state.
CldUploadWidget	Cloudinary widget for uploading files.
Render prop	Passes open() to trigger upload UI.
onClick	Calls open() to upload new image.
Image from Next.js	Optimized image loading.

✅ What Happens on Upload
User clicks the cover image area.
Cloudinary upload widget opens.
User selects an image.
onSuccess is triggered → result.info is stored in cover state.
You can now send cover to your server or render it in the UI.



  This implementation for uploading a cover photo using Cloudinary’s Upload Widget (<CldUploadWidget>).
  1. State Management
  const [cover, setCover] = useState<any>(false);
  - Initializes a state variable cover using useState.
  - Initially set to false.
  - Once a user uploads an image, this will store the uploaded image info (especially its URL).

  2. <CldUploadWidget> Component
  <CldUploadWidget
    uploadPreset="social"
    onSuccess={(result) => setCover(result.info)}
  >
  - uploadPreset="social": Cloudinary upload preset name used to configure things like allowed formats, storage location, etc.
  - onSuccess={(result) => setCover(result.info)}: Callback triggered after a successful upload. It saves the uploaded image's info to the cover state (especially result.info.secure_url).

   3. Render Prop Pattern
   {({ open }) => {
  return (
    ...
    onClick={() => open()}
  );
  }}

  - CldUploadWidget uses a render prop.
  - open is a function provided by the widget that opens the upload dialog when called.
  - When the user clicks the UI, open() is called to let them pick an image.

  <div className="flex flex-col gap-4 my-4" onClick={() => open()} >
  <Image>: Next.js optimized image component.
    - Shows either the current cover image (user.cover) or a default placeholder (/noCover.png).
  - onClick={() => open()}: Opens the Cloudinary upload modal when clicked.
  - "Change": A visual cue for users to update the image.
  */ 