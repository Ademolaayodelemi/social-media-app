"use client";

/*
  useFormStatus will not return status information for a <form> rendered in the same component. 
  The useFormStatus Hook only returns status information for a parent <form> and not for any <form> 
  rendered in the same component calling the Hook, or child components.
*/ 

import { useFormStatus } from "react-dom";

const UpdateButton = () => {
  const { pending } = useFormStatus();

  return (
    <button
      className="bg-blue-500 p-2 mt-2 rounded-md text-white disabled:bg-opacity-50 disabled:cursor-not-allowed"
      disabled={pending}
    >
      {pending ? "Updating..." : "Update"}
    </button>
  );
};

export default UpdateButton;