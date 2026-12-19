import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const store = await cookies();
  const userId = store.get("shopnow_user_id")?.value;
  const email = store.get("shopnow_customer_email")?.value;

  return NextResponse.json({
    authenticated: Boolean(userId || email),
  });
}
