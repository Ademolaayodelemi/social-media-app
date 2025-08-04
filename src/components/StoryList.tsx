"use client";

import { addStory } from "@/lib/actions";
import { StoryRow, UserRow } from "@/types/types";
import { useUser } from "@clerk/nextjs";
import { CldUploadWidget, CloudinaryUploadWidgetInfo } from "next-cloudinary";
import Image from "next/image";
import { useOptimistic, useState } from "react";

type StoryWithUser = StoryRow & {
  user_data: UserRow;
};

const StoryList = ({ stories, currentUserId }: {
  stories: StoryWithUser[];
  currentUserId: string;
}) => {
  const [storyList, setStoryList] = useState(stories);
  const [img, setImg] = useState<{ secure_url: string } | null>();
  const { user } = useUser();
  
  const add = async () => {

    if (!img?.secure_url) return;

    addOptimisticStory({
      id: Math.random(),
      img: img.secure_url,
      created_at: new Date(Date.now()),
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
      user_id: currentUserId,
      user_data: {
        id: currentUserId,
        username: "Sending...",
        avatar: user?.imageUrl || "/noAvatar.png",
        cover: "",
        description: "",
        name: "",
        surname: "",
        city: "",
        work: "",
        school: "",
        website: "",
        created_at: new Date(Date.now()),
      },
    });

    try {
      const createdStory = await addStory(img.secure_url);
      setStoryList((prev) => [createdStory!, ...prev]); // with "!" we are telling TypeScript that we are certain "createdStory" is not null or undefined here
      setImg(null)
    } catch (err) {
      console.log(err)
    }
  };
  const [optimisticStories, addOptimisticStory] = useOptimistic(
    storyList,
    (state, value: StoryWithUser) => [value, ...state]
  );

  return (
    <>
      <CldUploadWidget
        uploadPreset="larrySocialPreset"
        onSuccess={(result, { widget }) => {
          setImg(result.info  as CloudinaryUploadWidgetInfo);
          widget.close();
        }}
      >
        {({ open }) => {
          return (
            <div className="flex flex-col items-center gap-2 cursor-pointer relative">
              <Image
                src={img?.secure_url || "/noAvatar.png"}
                alt=""
                width={80}
                height={80}
                className="w-20 h-20 rounded-full ring-2 object-cover"
              />
              {img ? (
                <form action={add}>
                  <button className="text-xs bg-blue-500 p-1 rounded-md text-white"> Upload </button>
                </form>
              ) : (
                <span className="font-medium">Add a Story</span>
              )}
              <div className="absolute text-4xl text-black-200 top-1 " onClick={() => open()}>+</div>
            </div>
          );
        }}
      </CldUploadWidget>
      {/* STORY */}
      {optimisticStories.map((story) => (
        <div
          className="flex flex-col items-center gap-2 cursor-pointer"
          key={story.id}
        >
          <Image
            src={story.img || "/noAvatar.png"}
            alt=""
            width={80}
            height={80}
            className="w-20 h-20 rounded-full ring-2"
          />
          <span className="font-medium">
            {story.user_data.name || story.user_data.username}
          </span>
        </div>
      ))}
    </>
  );
};

export default StoryList;

// before NextJs could allow us to use this kind of image here we has to add the image domain name to NextJs configuration in "next.config.ts" 