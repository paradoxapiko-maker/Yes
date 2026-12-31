import { after, NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  runPostRegistrationEmailSequence,
  setUserMarketingConsent,
} from "@/lib/emailMarketing";

interface GoogleUserInfo {
  sub: string;
  email: string;
  name: string;
  picture?: string;
  email_verified?: boolean;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error) {
    console.error("Google OAuth error:", error);
    return NextResponse.redirect(
      `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/auth/login?error=google_auth_failed`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/auth/login?error=no_code`
    );
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error("Token exchange failed:", errorData);
      return NextResponse.redirect(
        `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/auth/login?error=token_exchange_failed`
      );
    }

    const { access_token } = await tokenResponse.json();

    // Get user info from Google
    const userInfoResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    if (!userInfoResponse.ok) {
      console.error("Failed to fetch user info");
      return NextResponse.redirect(
        `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/auth/login?error=user_info_failed`
      );
    }

    const googleUser: GoogleUserInfo = await userInfoResponse.json();

    // Check if user exists in database
    const existingUser = await db.execute({
      sql: "SELECT id, email, name FROM users WHERE lower(email) = ? LIMIT 1",
      args: [googleUser.email.toLowerCase()],
    });

    let userId: string;
    let userEmail: string;
    let userName: string;

    let isNewUser = false;

    if (existingUser.rows.length > 0) {
      // User exists
      const user = existingUser.rows[0];
      userId = String(user.id);
      userEmail = String(user.email);
      userName = String(user.name);
    } else {
      // Create new user with UUID matching users.id TEXT PRIMARY KEY
      const newId = crypto.randomUUID();
      await db.execute({
        sql: `INSERT INTO users (id, email, name, password, role, created_at)
              VALUES (?, ?, ?, '', 'USER', datetime('now'))`,
        args: [newId, googleUser.email.toLowerCase(), googleUser.name],
      });

      userId = newId;
      userEmail = googleUser.email.toLowerCase();
      userName = googleUser.name;
      isNewUser = true;
    }

    if (isNewUser) {
      try {
        await setUserMarketingConsent({
          userId,
          email: userEmail,
          name: userName || null,
          optIn: true,
          source: "register",
        });
        after(async () => {
          try {
            await runPostRegistrationEmailSequence({
              userId,
              email: userEmail,
              name: userName || null,
              sendWelcome: true,
            });
          } catch (seqErr) {
            console.error("Google OAuth post-register email sequence failed:", seqErr);
          }
        });
      } catch (prefErr) {
        console.error("Google OAuth email preference hook failed:", prefErr);
      }
    }

    // Set cookies and redirect (matching the existing login pattern)
    const response = NextResponse.redirect(
      `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/orders`
    );
    
    const cookieOptions = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365, // 1 year
    };

    response.cookies.set("shopnow_user_id", userId, cookieOptions);
    response.cookies.set("shopnow_customer_email", userEmail, cookieOptions);

    return response;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(
      `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/auth/login?error=auth_failed`
    );
  }
}
