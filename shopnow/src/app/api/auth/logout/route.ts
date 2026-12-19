import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ success: true });
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
  response.cookies.set("shopnow_user_id", "", cookieOptions);
  response.cookies.set("shopnow_customer_email", "", cookieOptions);
  return response;
}
