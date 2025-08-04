/*
  In TypeScript, naming files like "types.ts" VS. xxxx.type.ts is mostly about organization and clarity. Here's the difference:

1. types.ts
  A generic name.
  General-purpose file for shared types across multiple parts of the app.
  Contains types that are not specific to one domain, module, or entity.
  Typically used when:
  All types in the file are general-purpose or used across multiple modules.
  You're in a small project or module where having all types in one file makes sense.

  Example contents:
    export type ID = string | number;
    export interface Pagination {
      page: number;
      pageSize: number;
    }



  2. xxxx.type.ts (e.g user.type.ts (or user.types.ts))
    A specific name.
    Typically used when:
    The file contains types related only to users (e.g., User, UserProfile, UserSettings).
    You're in a larger project and want modular, scoped types.

    Example contents:
    export interface User {
      id: string;
      name: string;
      email: string;
    }
  export type UserRole = 'admin' | 'user' | 'moderator';
  
  Recommendation
    Use user.type.ts for scalability and maintainability, especially in a modular codebase.
    Reserve types.ts for shared/global types or small modules.



    ✅ Purpose of .type in filenames
    The .type in comment.type.ts is not required by TypeScript — it's purely a naming convention to make it clear what the file contains.
    Improves clarity: Signals that the file only contains types or interfaces, not logic or implementation.
    Helps organization: Makes it easy to distinguish between files like:
    comment.ts → might contain business logic, functions, or components.
    comment.type.ts → contains only type definitions (interfaces, type aliases).

*/ 

// Any type define here(in the "PostProps.type.ts") is globally available and we can use them in other files and components even without
// defining or importing them. Also, we can use them in our functions without having to pass them as arguments

export interface MyExtendedUserRow extends UserRow { //Here I define a new interface that extends UserRow and includes the extra fields:
  following_count: number;
  follower_count: number; // computed
  post_count: number;
  is_blocked: boolean; // also mentioned in your code
}

export interface UserRow {
  id: string;
  username: string;
  avatar: string | null;
  cover: string | null;
  name: string | null;
  surname: string | null;
  description: string | null;
  city: string | null;
  school: string | null;
  work: string | null;
  website: string | null;
  created_at: Date; // or string
}

export interface PostRow {
  id: number;
  description: string;
  img: string | null;
  created_at: Date;
  updated_at: Date;
  user_id: string;
}

export interface CommentRow {
  id: number | string;
  description: string;
  created_at: Date;
  updated_at: Date;
  user_id: string;
  post_id: number;
}

export interface LikeRow {
  id: number;
  created_at: Date;
  user_id: string;
  post_id: number | null;
  comment_id: number | null;
}

export interface FollowerRow {
  id: number;
  created_at: Date;
  follower_id: string;
  following_id: string;
}

export interface FollowRequestRow {
  id: number;
  created_at: Date;
  sender_id: string;
  receiver_id: string;
}

export interface BlockRow {
  id: number;
  created_at: Date;
  blocker_id: string;
  blocked_id: string;
}

export interface StoryRow {
  id: number;
  created_at: Date;
  expires_at: Date;
  img: string;
  user_id: string;
}
