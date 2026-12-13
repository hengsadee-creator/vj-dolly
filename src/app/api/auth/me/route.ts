import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { getStoredFanAccountById } from "@/lib/user-accounts";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);
  if (!user) {
    return NextResponse.json({ user: null });
  }

  const stored = await getStoredFanAccountById(user.id);
  if (stored) {
    return NextResponse.json({
      user: {
        ...user,
        name: stored.name || user.name,
        picture: stored.picture ?? user.picture,
        bio: stored.bio ?? user.bio,
        lang: stored.lang ?? user.lang,
      },
    });
  }

  return NextResponse.json({ user });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
