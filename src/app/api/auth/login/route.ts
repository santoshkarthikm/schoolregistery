import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const mode = String(body.mode ?? "signin");
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");
  const selectedClass = String(body.selectedClass ?? "Grade 10-A").trim() || "Grade 10-A";

  if (mode === "signup") {
    if (!username || password.length < 4) {
      return NextResponse.json(
        { error: "Please enter a username and a password (at least 4 characters)." },
        { status: 400 }
      );
    }
    const res = NextResponse.json({ ok: true, selectedClass, user: username });
    res.cookies.set("edupulse_auth", JSON.stringify({ user: username, selectedClass }), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  }

  if (username.toLowerCase() !== "admin" || password !== "admin") {
    return NextResponse.json(
      { error: "Invalid credentials. Use username 'admin' and password 'admin', or Sign up." },
      { status: 401 }
    );
  }

  const res = NextResponse.json({ ok: true, selectedClass, user: "admin" });
  res.cookies.set("edupulse_auth", JSON.stringify({ user: "admin", selectedClass }), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}
