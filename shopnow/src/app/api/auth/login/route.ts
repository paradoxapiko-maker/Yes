import { after, NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { sendLoginMemberEmailIfConsented } from "@/lib/emailMarketing";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "E-post och lösenord krävs" },
        { status: 400 }
      );
    }

    const result = await db.execute({
      sql: `SELECT id, email, password, name FROM users WHERE lower(email) = ? LIMIT 1`,
      args: [email],
    });

    const user = result.rows[0] as unknown as
      | { id: string; email: string; password: string | null; name: string | null }
      | undefined;

    if (!user?.password || !(await bcrypt.compare(password, user.password))) {
      return NextResponse.json(
        { error: "Fel e-postadress eller lösenord" },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name },
    });

    const cookieOptions = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    };
    response.cookies.set("shopnow_user_id", user.id, cookieOptions);
    response.cookies.set("shopnow_customer_email", user.email.toLowerCase(), cookieOptions);

    // Skickar relevant medlemsmeddelande efter svaret via Next.js after() så Vercel inte avbryter utskicket
    after(async () => {
      try {
        await sendLoginMemberEmailIfConsented({
          userId: user.id,
          email: user.email,
          name: user.name,
        });
      } catch (emailErr) {
        console.error("Post-login member email failed:", emailErr);
      }
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Inloggning misslyckades. Försök igen." },
      { status: 500 }
    );
  }
}
