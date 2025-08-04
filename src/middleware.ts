/*
  middleware.ts
  Purpose:
  Runs before a request is completed, allowing you to intercept and modify requests/responses.
  
  Typical Use Cases:
  Authentication checks
  Redirects
  Locale detection
  Logging or analytics
  
  File Location: Root of the project: middleware.ts
*/ 

// import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// const isProtectedRoute = createRouteMatcher(["/settings(.*)",])

// export default clerkMiddleware(async (auth, req) => {
//   if (isProtectedRoute(req)) {
//     console.log("check..................", await auth())
//     const { userId } = await auth();

//     if (!userId) {
//       return new Response('Unauthorized', { status: 401 }); //If userId is null or undefined, the user is not signed in.
//     }
//   }
// });

// export const config = {
//   matcher: [
//     // Skip Next.js internals and all static files, unless found in search params
//     '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
//     // Always run for API routes
//     '/(api|trpc)(.*)',
//   ],
// };


// OR

import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/settings(.*)","/"]);

export default clerkMiddleware((auth, req) => {
  if (isProtectedRoute(req)) auth.protect(); // It's "auth.protect()" NOT "auth().protect()"
});

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};