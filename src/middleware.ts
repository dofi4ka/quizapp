import { defineMiddleware } from "astro:middleware";
import { v4 as uuidv4 } from "uuid";
import { db, UserSession } from "astro:db";

export const onRequest = defineMiddleware(async (context, next) => {
  let sessionId = context.cookies.get("session_id")?.value;

  if (!sessionId) {
    sessionId = uuidv4();
    context.cookies.set("session_id", sessionId, {
      path: "/",
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365, // 1 year
    });
    
    // Create the session in the database
    try {
      await db.insert(UserSession).values({
        id: sessionId,
        createdAt: new Date(),
      });
    } catch (e) {
      console.error("Failed to create user session in DB:", e);
    }
  }

  context.locals.sessionId = sessionId;

  return next();
});
