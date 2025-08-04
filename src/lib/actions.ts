"use server"
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@clerk/nextjs/server";
import poolDB from "./db";

// --------------------- Switch Follow ---------------------
export const switchFollow = async (thatUserId: string) => {
  const { userId: currentUserId } = await auth();

  if (!currentUserId) throw new Error("User is not authenticated!")

  // { rows: [existingFollow] } for more explanation on this type of destructuring check bottom of this
  try {
    // 1. Check if already following (by checking if they have a row with "UNIQUE (follower_id, following_id)" in the followers table)
    const { rows: [existingFollow] } = await poolDB.query(
      `SELECT id FROM followers WHERE follower_id = $1 AND following_id = $2`,
      [currentUserId, thatUserId]
    );
    console.log("existingFollowRequest........................", existingFollow)
    
    // 2. If already following, unfollow by deleting their "UNIQUE (follower_id, following_id)" row
    if (existingFollow) {
      await poolDB.query(`DELETE FROM followers WHERE id = $1`, [existingFollow.id]);
    } else {
      // 3. Check if follow request exists (by checking if they have a row with "UNIQUE (sender_id, receiver_id)" in the follow_requests table)
      const { rows: [existingFollowRequest] } = await poolDB.query(
        `SELECT id FROM follow_requests WHERE sender_id = $1 AND receiver_id = $2`, [currentUserId, thatUserId]
      );
      // console.log("existingFollowRequest........................", existingFollowRequest)

      if (existingFollowRequest) {
        // 4. If request already sent, Cancel request by deleting their "UNIQUE (sender_id, receiver_id)" row
        await poolDB.query(`DELETE FROM follow_requests WHERE id = $1`, [existingFollowRequest.id]);
      } else {
        // 5. Create new request "UNIQUE (sender_id, receiver_id)" row
        await poolDB.query(
          `INSERT INTO follow_requests (sender_id, receiver_id) VALUES ($1, $2)`,
          [currentUserId, thatUserId]
        );
      }
    }
  } catch (err) {
    console.log(err);
    throw new Error("Something went wrong!")//  if any error in the "try" above trigger this "throw new Error()" in this "catch()" the rest of the codes below the awaited "switchFollow(userId)"(inside "UserInfoCardInteraction.tsx") will not run
  }

};


// --------------------- Switch Block ---------------------
export const switchBlock = async (thatUserId: string) => {
  const { userId: currentUserId } = await auth();

  if (!currentUserId) throw new Error("User is not Authenticated!!")

  try {
    const {rows: [existingBlock]} = await poolDB.query(
      `SELECT id FROM blocks WHERE blocker_id = $1 AND blocked_id = $2`,
      [currentUserId, thatUserId]
    )

   if (existingBlock) {
     await poolDB.query( `DELETE FROM blocks WHERE id = $1`, [existingBlock.id])
   } else {
      await poolDB.query(
        `INSERT INTO blocks (blocker_id, blocked_id) VALUES($1, $2)`,
        [currentUserId, thatUserId]
      )
   }
  } catch (err) {
    console.log(err);
    throw new Error("Something went wrong!");
  }
};

// --------------------- Accept Follow Request ---------------------
export const acceptFollowRequest = async (thatUserId: string) => {
  const { userId: currentUserId } = await auth();

  if (!currentUserId) throw new Error("User is not Authenticated!!")

  try {
    // Check if a follow request exists
    const {rows: [existingFollowRequest] } = await poolDB.query( // we don't really need this part. The two blocks below are ok.
      `SELECT id FROM follow_requests WHERE sender_id = $1 AND receiver_id = $2 LIMIT 1`, [thatUserId, currentUserId]
    )
    // console.log("existingFollowRequest........................", existingFollow)

    // If a request exists, delete the follow request
    if (existingFollowRequest) {
      await poolDB.query(
        `DELETE FROM follow_requests WHERE sender_id = $1 AND receiver_id = $2`, [thatUserId, currentUserId]
      )
      // Create the follower relationship
      await poolDB.query(
        `INSERT INTO followers (follower_id, following_id) VALUES($1, $2)`, [thatUserId, currentUserId]
      )
    }
 
  } catch (err) {
    console.log(err);
    throw new Error("Something went wrong!");
  }
};

// --------------------- Decline Follow Request ---------------------
export const declineFollowRequest = async (thatUserId: string) => {
  const { userId: currentUserId } = await auth();

  if (!currentUserId) throw new Error("User is not Authenticated!!")

  try {
    // Check if a follow request exists
    const {rows: [existingFollowRequest] } = await poolDB.query( // we don't really need this part. The two blocks below are ok.
      `SELECT id FROM follow_requests WHERE sender_id = $1 AND receiver_id = $2 LIMIT 1`, [thatUserId, currentUserId]
    )
    // If a request exists, delete the follow request
    if (existingFollowRequest) {
      await poolDB.query(
        `DELETE FROM follow_requests WHERE sender_id = $1 AND receiver_id = $2`, [thatUserId, currentUserId]
      )
    }
  } catch (err) {
    console.log(err);
    throw new Error("Something went wrong!");
  }
};






// --------------------- Update Profile ---------------------

type UpdateProfileState = {
  success: boolean;
  error: boolean;
};

type UpdateProfilePayload = {
  formData: FormData;
  cover: string;
};

const userProfileSchema = z.object({
  cover: z.string().optional(),
  name: z.string().max(60).optional(),
  surname: z.string().max(60).optional(),
  description: z.string().max(255).optional(),
  city: z.string().max(60).optional(),
  school: z.string().max(60).optional(),
  work: z.string().max(60).optional(),
  website: z.string().max(60).optional(),
});

export const updateProfile = async (
  _prevState: UpdateProfileState,
  payload: UpdateProfilePayload
): Promise<UpdateProfileState> => {
  const { formData, cover } = payload;

  // Convert FormData to an object (more explanation at the bottom)
  // FormData is not a plain object and it only works with the ".entries"(to get all fields/data all at once INSTEAD of using "formData.get()" one after the other) FIRST and NOT Object.entries in this case
  // FormData is a special built-in web API object, not a regular JavaScript object. It doesn't have its keys/values stored as enumerable properties.
  // formData.entries() returns an iterator of [key, value] pairs.
  // Object.fromEntries() turns that into a plain object.
  const rawFields = Object.fromEntries(formData.entries());

  // Combine filtered form fields with cover image url
  const inputData = { cover, ...rawFields }

  ////// Remove empty fields
  // Object.entries(rawFields) converts the object into an array of [key, value] pairs (all valus will be stored inside "value").
  // using Object.entries() above will make all the keys(or properties) to go one side(left) values to go one side(right) and we can choose which one to use inside filter()
  // .filter(([_, value]) => value !== "") removes any entry where the value is an empty string.
  // Object.fromEntries(...) converts the filtered entries back into an object.
  const filteredFields = Object.fromEntries( 
    // Please note that "_" is just a placeholdr to fill up the part not needed. It can be replaced with any name.
    Object.entries(inputData).filter(([_, value]) => value !== "") //"putAnythingHere" is just a placeholder for the key (often ignored in this case)
  );

  // Validate using Zod schema (schema at the top)
  const result = userProfileSchema.safeParse(filteredFields);

  if (!result.success) {
    console.error("Validation errors:", result.error.flatten().fieldErrors);
    return { success: false, error: true };
  }

  const validatedData = result.data;
  
// Get the current user ID
  const { userId: currentUserId } = await auth();

  if (!currentUserId) {
    return { success: false, error: true };
  }

  // Prepare the dynamic SQL query
  // Object.entries(validatedData) converts the object into an array of [key, value] pairs
  // using this will make all the keys(properties or key) to go one side(left) and we can choose which to filter values to go one side(right) 
  const fieldsToUpdate = Object.entries(validatedData);

  if (fieldsToUpdate.length === 0) {// nothing to update
    return { success: false, error: true }; 
  }
  
  // using Object.entries() above will make all the keys(or properties) to go one side(left) values to go one side(right) and we can choose which one to use inside filter()
  // Please note that "_" is just a placeholdr to fill up the part not needed. It can be replaced with any name.
  //to generate parameterized placeholders e.g username = $1, avatar = $2, cover = $3, etc. we use "map()" to get ${key} = ${index + 1} which will give us the key (e.g username, avatar, cover etc) AND ALSO ${0 + 1}, ${1 + 1}, ${2 + 1}, ${3 + 1} etc
  // it importan we use the .join(", ") method which works with arrays to combine all the elements of an array into a single STRING, using the specified separator(optional. If omitted, the default separator is a comma ","). const arr = ['apple', 'banana', 'cherry']; arr.join(", ") will give // Output: "apple, banana, cherry"
  const setPlaceholder = fieldsToUpdate.map(([key, _], index) => `${key} = $${index + 1}`).join(", "); 
  // Please note that "_" is just a placeholdr to fill up the part not needed. It can be replaced with any name.
  const values = fieldsToUpdate.map(([_, value]) => value);

  // see why we cant't use  setPlaceholder + 1 instead of values.length + 1 at the bottom
  const idPlceholder = values.length + 1//to also generate parameterized placeholders for "id", we use the NEXT number after the last number from ${index + 1} above e.g $5. To get this we add "1" to the last number from ${index + 1} using ${values.length + 1} which will be e.g 4 + 1 = 5 

  try {
    await poolDB.query(
      `UPDATE users SET ${setPlaceholder} WHERE id = $${idPlceholder}`, 
      [...values, currentUserId] // and here we spread the values
    );

    return { success: true, error: false };
  } catch (err) {
    console.error("Database update error:", err);
    return { success: false, error: true };
  }
};

// --------------------- Switch Like ---------------------
export const switchLike = async (postId: number) => {
  // Get the current user ID
  const { userId: currentUserId } = await auth();

  if (!currentUserId) throw new Error("User is not authenticated!");

  try {
    // 1. Check if the user has already liked this post
    const { rows: [existingLike] } = await poolDB.query(
      `SELECT id FROM likes WHERE user_id = $1 AND post_id = $2 LIMIT 1`, 
      [currentUserId, postId]
    );

    if (existingLike) {
      await poolDB.query(
        `DELETE FROM likes WHERE id = $1`, [existingLike.id]
      );
    } else {
      await poolDB.query(
        `INSERT INTO likes (user_id, post_id) VALUES($1, $2)`, 
        [currentUserId, postId]
      );
    }
  } catch (err) {
    console.log(err);
    throw new Error("Something went wrong");
  }
};

// --------------------- Add Comment ---------------------
// type CommentWithUser = CommentRow & {
//   user_data: UserRow;
// };
// Promise<CommentWithUser>
export const addComment = async (postId: number, desc: string) => {
// Get the current user ID
// console.log("createdComment......................", desc)
  const { userId: currentUserId } = await auth();

  if (!currentUserId) throw new Error("User is not authenticated!");

  try {
    const {rows: [createdComment]} = await poolDB.query(`
      INSERT INTO comments (description, user_id, post_id) VALUES($1, $2, $3) RETURNING *
      `, [desc, currentUserId, postId])
      return createdComment 
  } catch (err) {
    console.log(err);
    throw new Error("Something went wrong!");
  }
};

// --------------------- Add Post ---------------------
// EXPLANATIONS AT THE BOTTOM.
export const addPost = async (formData: FormData, img: string) => {
  
  // console.log("formData.............", formData, FormData);
  const postDesc = formData.get("desc") as string; // When working with forms that have many fields, you may want to consider using the entries() ("Object.fromEntries()") method.
  const descSchema  = z.string().min(1).max(255);
  const validatedDesc = descSchema.safeParse(postDesc);
  
  if (!validatedDesc.success) {
    console.log("description is not valid");
    return; //stop execution here
  }
  const descData = validatedDesc.data
  
  const { userId: currentUserId } = await auth();
  if (!currentUserId) throw new Error("User is not authenticated!");
  
  try {
    await poolDB.query(
      `INSERT INTO posts (description, img, user_id) VALUES($1, $2, $3)`,
      [descData, img, currentUserId]
    )
    
    revalidatePath("/"); //revalidate the data for the root path ("/")
  } catch (err) {
    console.log(err);
  }
}
// --------------------- Add Story ---------------------
export const addStory = async (img: string) => {
  const { userId: currentUserId } = await auth();
  if (!currentUserId) throw new Error("User is not authenticated!");
  try {
    // Step 1: First delete any existing story for this user(because a user can only have one story)
    await poolDB.query(
      `DELETE FROM stories WHERE user_id = $1`,
      [currentUserId]
    );
    
    // Step 2: Insert new story and return it with user data
    const { rows: [createdStory] } = await poolDB.query(
      `
      INSERT INTO stories (user_id, img, expires_at)
      VALUES ($1, $2, NOW() + INTERVAL '24000 hours')
      RETURNING *,
      (SELECT row_to_json(u) FROM users u WHERE u.id = stories.user_id) AS user_data
      `,
      [currentUserId, img]
    );
    return createdStory;
  } catch (err) {
    console.error("Error adding story:", err);
    throw new Error("Could not add story.");
  }
};


// --------------------- Delete Post ---------------------
export const deletePost = async (postId: number) => {
  const { userId: currentUserId } = await auth();

  if (!currentUserId) throw new Error("User is not authenticated!");

  try {
    await poolDB.query(
      `DELETE FROM posts WHERE id = $1 AND user_id = $2
      `, [postId, currentUserId]
    )
    
    revalidatePath("/")
  } catch (err) {
    console.log(err);
  }
};

// --------------------- Delete comment ---------------------
export const deleteComment = async (commentId: number) => {
  const { userId: currentUserId } = await auth();

  if (!currentUserId) throw new Error("User is not authenticated!");

  try {
    await poolDB.query(
      `DELETE FROM comments WHERE id = $1 AND user_id = $2
      `, [commentId, currentUserId]
    )

    revalidatePath("/")
  } catch (err) {
    console.log(err);
  }
};

/*
"{ rows: [existingFollow] }"
const { rows: [existingFollow] } = await client.query();
This destructures the first row of the result and assigns it to existingFollow.
It's equivalent to:
const result = await client.query();
const existingFollow = result.rows[0];
✅ Use this when you expect only one row from the query, and you want just that single row object.

"{ rows: existingFollow }"
const { rows: existingFollow } = await client.query();
This assigns the entire rows array to existingFollow.
It's equivalent to:
const result = await client.query();
const existingFollow = result.rows;
✅ Use this when you expect multiple rows and want to iterate or access the full array.





  const postDesc = formData.get("desc") as string;
  "<form><input type="text" name="desc" value="This is a post description"></form>"
  formData.get("desc") will retrieve "This is a post description", and postDesc will store that value as a string.
  This line extracts a field from the form data with the name "desc".
  "formData.get("desc")": returns the value associated with the desc key in the form (could be string or File, or even null).

  "as string": is a type assertion, telling TypeScript to treat the returned value as a string (probably because you know the form only sends strings for this field).

  formData: FormData: MEANS “This function will receive an argument called "formData", and it must be of type "FormData".”
  FormData (also the type): FormData is a built-in web API that lets you construct a set of key/value pairs to simulate a form submission — including file uploads.

  "zod"
  "z" is from "zod" (imported at the top)
  The code z.string().min(1).max(255) is using Zod, a TypeScript-first schema validation library. This snippet defines a schema for validating a string with the following constraints:
  z.string(): The value must be a string.
  .min(1): The string must be at least 1 character long (i.e., it cannot be empty).
  .max(255): The string must be at most 255 characters long.

✅ -------- const rawFields = Object.fromEntries(formData.entries()) --------
This is the recommended and standard way to convert a FormData object to a plain JavaScript object.

FormData is not a plain object and it only works with the ".entries"(to get all fields/data all at once INSTEAD of using "formData.get()" one after the other) FIRST and NOT Object.entries in this case
FormData is a special built-in web API object, not a regular JavaScript object. It doesn't have its keys/values stored as enumerable properties.
-- formData.entries() returns an iterator of [key, value] pairs from the FormData object.

Object.entries() (e.g formData.entries()) makes it simpler to use objects in loops:
The Object.entries() method returns an array of the key/value pairs of an object.

The difference between items.entries() and Object.entries(items) lies in what items is:
1. Object.entries(items)
Use when items is a plain object.
It will Converts the object’s own enumerable string-keyed properties into an array of [key, value] pairs.
const items = { a: 1, b: 2 };
console.log(Object.entries(items)); 
// Output: [['a', 1], ['b', 2]]

2. items.entries()
Use .entries when extracting formData from a form
FormData is not a plain object and it only works with the ".entries"(to get all fields/data all at once INSTEAD of using "formData.get()" one after the other) FIRST and NOT Object.entries in this case
FormData is a special built-in web API object, not a regular JavaScript object. It doesn't have its keys/values stored as enumerable properties.
-- formData.entries() returns an iterator of [key, value] pairs from the FormData object.
Returns an iterator of [key, value] pairs (or [index, value] for arrays and sets).
Example 1 – Array:
const items = ['a', 'b', 'c'];
console.log([...items.entries()]);
// Output: [[0, 'a'], [1, 'b'], [2, 'c']]

Summary:
Use Case	Syntax	Result Type	Applicable To
Plain object	Object.entries(obj)	Array of [key, value]	Objects
Array/Map/Set etc.	items.entries()	Iterable of [key, value]	Arrays, Maps, Sets
If you call .entries() on a plain object, you'll get a TypeError, since plain objects don’t have an .entries() method.


-- Object.fromEntries(...) then takes that iterator and converts it into an object.
    The fromEntries() method creates an object from a list of key/value pairs.
    e.g const fruits = [
      ["apples", 300],
      ["pears", 900],
      ["bananas", 500]
    ];

"formData.get VS Object.fromEntries()":
"formData.get(name)":
Purpose: Get the first value associated with a specific form field name.
Returns: A single value (string or File) or null if not found.
Use case: When you need just one specific field from the form.

"Object.fromEntries(formData)":
Purpose: Convert all key-value pairs from a FormData object into a plain object.
Returns: An object with all form fields as properties.
Use case: When you want to work with the whole form as a regular JS object (e.g., for JSON serialization).



const person = {
  firstName : "John",
  lastName  : "Doe",
  age     : 50,
  eyeColor  : "blue"
};

const items = [
  ["name", "Alice"],
  ["email", ""],
  ["age", "25"]
];

let text = Object.entries(person);
let text2 = items.entries()



 Remove empty fields
  "Object.fromEntries" convert back to object
  "Object.entries" convert to array for us to be able to use the array method (filter())
  const items = [
  ["name", "Alice"],
  ["email", ""],
  ["age", "25"]
]; this is how to use an array method like filter() with this kind of data
// "Object.fromEntries" convert back to object and stored inside "filteredFields"


  // Yhy we cant't use  setPlaceholder + 1 instead of values.length + 1 











*/ 

