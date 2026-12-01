import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const username = String(body.username ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const selectedClass = String(body.selectedClass ?? "Grade 10-A").trim() || "Grade 10-A";

  if (username !== "admin" || password !== "admin") {
    return NextResponse.json(
      { error: "Invalid credentials. Use username 'admin' and password 'admin'." },
      { status: 401 }
    );
  }

  const res = NextResponse.json({ ok: true, selectedClass });
  res.cookies.set("edupulse_auth", JSON.stringify({ user: "admin", selectedClass }), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}
