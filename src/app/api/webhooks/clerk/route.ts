// /*
// page.tsx is for	UI-page,	Browser-routes and React-component (default) WHILE route.ts is for	API-endpoint,	Server-side actions,	GET, POST, etc. functions

//   route.ts:
//   Represents an API route or custom request handler. It is use for server-side logic like handling GET, POST, etc.
//   route.ts Must export GET, POST, etc., as functions.
//   Replaces pages/api from the old Pages Router.
// */ 

// import { Webhook } from "svix";
// import { headers } from "next/headers";
// import { WebhookEvent } from "@clerk/nextjs/server";
// import prisma from "@/lib/client";

// export async function POST(req: Request) {
//   // You can find this in the Clerk Dashboard -> Webhooks -> choose the endpoint
//   const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;

//   if (!WEBHOOK_SECRET) {
//     throw new Error(
//       "Please add WEBHOOK_SECRET from Clerk Dashboard to .env or .env.local"
//     );
//   }

//   // Get the headers
//   const headerPayload = headers();
//   const svix_id = headerPayload.get("svix-id");
//   const svix_timestamp = headerPayload.get("svix-timestamp");
//   const svix_signature = headerPayload.get("svix-signature");

//   // If there are no headers, error out
//   if (!svix_id || !svix_timestamp || !svix_signature) {
//     return new Response("Error occured -- no svix headers", {
//       status: 400,
//     });
//   }

//   // Get the body
//   const payload = await req.json();
//   const body = JSON.stringify(payload);

//   // Create a new Svix instance with your secret.
//   const wh = new Webhook(WEBHOOK_SECRET);

//   let evt: WebhookEvent;

//   // Verify the payload with the headers
//   try {
//     evt = wh.verify(body, {
//       "svix-id": svix_id,
//       "svix-timestamp": svix_timestamp,
//       "svix-signature": svix_signature,
//     }) as WebhookEvent;
//   } catch (err) {
//     console.error("Error verifying webhook:", err);
//     return new Response("Error occured", {
//       status: 400,
//     });
//   }

//   // Do something with the payload
//   // For this guide, you simply log the payload to the console
//   const { id } = evt.data;
//   const eventType = evt.type;
//   // console.log(`Webhook with and ID of ${id} and type of ${eventType}`)
//   // console.log('Webhook body:', body)

//   if (eventType === "user.created") {
//     try {
//       await prisma.user.create({
//         data: {
//           id: evt.data.id,
//           username: JSON.parse(body).data.username,
//           avatar: JSON.parse(body).data.image_url || "/noAvatar.png",
//           cover: "/noCover.png",
//         },
//       });
//       return new Response("User has been created!", { status: 200 });
//     } catch (err) {
//       console.log(err);
//       return new Response("Failed to create the user!", { status: 500 });
//     }
//   }
//   if (eventType === "user.updated") {
//     try {
//       await prisma.user.update({
//         where: {
//           id: evt.data.id,
//         },
//         data: {
//           username: JSON.parse(body).data.username,
//           avatar: JSON.parse(body).data.image_url || "/noAvatar.png",
//         },
//       });
//       return new Response("User has been updated!", { status: 200 });
//     } catch (err) {
//       console.log(err);
//       return new Response("Failed to update the user!", { status: 500 });
//     }
//   }

//   return new Response("Webhook received", { status: 200 });
// }


import { NextRequest } from 'next/server'
import { verifyWebhook } from '@clerk/nextjs/webhooks';
import poolDB from '@/lib/db';

// import { v4 as uuidv4 } from 'uuid';

// const myDemoId = uuidv4(); 

export async function POST(req: NextRequest) {
  const evt = await verifyWebhook(req)
  
 
  // For this guide, log payload to console
  const { id } = evt.data // this is me making "id" global.
  const eventType = evt.type
  // console.log(`Received webhook with ID ${id} and event type of ${eventType}`)
  // console.log('Webhook payload:', evt.data)
  
  if (eventType === "user.created") { // "eventType === "user.created"": this is typeScript also checking which type to choose (hover on "eventType" to the types)
    // console.log("Creating user............................", evt.data.username);
    const { username, image_url } = evt.data;
    const avatar = image_url || "/noAvatar.png";
    const cover = "/noCover.png"
    
    try {
      // please make sure the endpoint is enebled inside https://dashboard.clerk.com/apps/app_2vV...
      const result = await poolDB.query(
        //The table name "user" is a reserved keyword in PostgreSQL, the table shold be named "users".
        `INSERT INTO users (id, username, avatar, cover) VALUES ($1, $2, $3, $4) RETURNING *`, // you can also specify which of the data to return (e.g RETURNING id, username;) // The "RETURNING *" means return/display this particular record immediately after inserting it into the table.
          [id, username, avatar, cover]

        // "INSERT INTO users (id, username, avatar, cover, name, surname, description, city, school, work, website) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
        // [myDemoId, 'johndoe', 'https://avatar.url', 'https://cover.url', 'John', 'Doe', 'Software Developer', 'New York', 'MIT', 'Google', 'https://johndoe.dev']
      );

      if (result.rowCount === 0) throw new Error('No user found with the provided id.');
      
      return new Response("User has been created!", { status: 201 });

    } catch (err) {
      console.log("Failed to create the user!..................", err);
      return new Response("Failed to create the user!", { status: 500 });
    }
  }

  if (eventType === "user.updated") { // "eventType === "user.created"": this is typeScript also checking which type to choose (hover on "eventType" to the types)
    const { username, image_url } = evt.data;
    const avatar = image_url || "/noAvatar.png";
    try {
      const result = await poolDB.query(
        "UPDATE users SET username = $1, avatar = $2 WHERE id = $3",
          [username, avatar, id]
    );

    if (result.rowCount === 0) throw new Error('No user found with the provided id.');

      return new Response("User has been updated!", { status: 200 });
    } catch (err) {
      console.log(err);
      return new Response("Failed to update the user!", { status: 500 });
    }
  }

  return new Response('Webhook received', { status: 200 })

}



/*
In Node.js PostgreSQL libraries like pg, you usually have:

pool.query() — when you use a connection pool (recommended for most apps)
db.query() — if your db is a single client instance, or if you wrapped the pool in a custom db object.


Typically, pool.query() is BETTER for most server applications because:

Connection pooling:
It automatically manages multiple connections to the database. Every query pulls a free connection from the pool instead of opening a new one every time.

Performance:
Reusing connections reduces the overhead of creating/tearing down TCP connections to your database. Faster queries, especially under load.

Error handling:
The pool will handle dead connections and reconnect automatically.

Scaling:
If your app grows (more traffic), pooling is critical to avoid bottlenecking your database.







 -------------------- API Routes (routes.ts) VS Server Actions --------------------
 1. -------------------- API Routes (routes.ts) --------------------
 API routes are traditional server endpoints—like REST APIs.
 
 ✅ Use case:
 -- When you want to create RESTful API endpoints.
 -- When your client component (or external client like Postman) needs to make a fetch() request.
 -- Suitable for public or cross-origin access.
 ----------------------------------------
 Example
 // app/api/posts/route.ts
 import { NextResponse } from 'next/server';
 
 export async function GET() {
  const posts = await getAllPosts();
  return NextResponse.json(posts);
  }
  ----------------------------------------
  
  
  ✅ How it works:
  -- API routes live in app/api/.../route.ts.
  -- Each file exports HTTP methods (GET, POST, etc.).
  -- Called via fetch('/api/posts') on the client or server.
  
  ✅ Pros:
  -- Familiar REST-style endpoint.
  -- Can be called from anywhere, including external clients.
  -- Works with tools like Postman, mobile apps, etc.
  
  ❌ Cons:
  -- You must manually serialize/deserialize data (e.g., JSON).
  -- Slightly more overhead due to full HTTP round-trip.
  
  
  -------------------- API Routes (routes.ts) VS Server Actions --------------------
  2. Server Actions
  Server Actions are new and unique to App Router (Next.js 13+). They're functions defined inside server 
  components (or use server) that run on the server, but can be called directly from forms or client 
  components without an API route.
  
  ✅ Use case:
  -- Directly mutate or fetch data from client-side without setting up API routes.
  -- Ideal for form submissions, small mutations (e.g., likes, comments).
  -- Cleaner than fetch-based API call boilerplate.
  Example
  ----------------------------------------
  'use server';

  export async function addPost(formData: FormData) {
    const title = formData.get('title');
    await db.post.create({ data: { title } });
  }

  Used like:
  <form action={addPost}>
  <input name="title" />
  <button type="submit">Submit</button>
</form>


✅ How it works:
-- Declared with 'use server' in the function file.
-- Can be imported and used directly in server/client components.
-- Automatically serialized by Next.js (no fetch() required).

✅ Pros:
-- Less boilerplate—no need to define separate API route.
-- More secure—function never exposed via public route.
-- Integrated into React’s form handling.

❌ Cons:
-- Not directly callable via fetch() or external tools.
-- Only works inside the App Router.
-- May be confusing if you mix both patterns heavily.

  ----------------------------------------
Final Tip:
Use API routes when:
You need REST endpoints or external access.
You want to fetch with GET/POST manually.

Use Server Actions when:
Working with forms or tightly-coupled UI logic.
You want cleaner, co-located server logic with your UI.




*/ 


