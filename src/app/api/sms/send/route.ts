import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const to = String(body.to ?? "").trim();
  const message = String(body.message ?? "").trim();

  if (!to || !message) {
    return NextResponse.json(
      { error: "Recipient phone number and message are required." },
      { status: 400 }
    );
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_FROM_NUMBER;

  if (accountSid && authToken && fromNumber) {
    try {
      const params = new URLSearchParams({
        To: to,
        From: fromNumber,
        Body: message,
      });

      const auth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          {
            ok: false,
            status: "Failed",
            provider: "Twilio",
            error: data?.message || "Twilio API error",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        status: "Sent",
        provider: "Twilio SMS",
        sid: data.sid,
      });
    } catch {
      return NextResponse.json(
        {
          ok: false,
          status: "Failed",
          provider: "Twilio",
          error: "Failed to reach Twilio API.",
        },
        { status: 502 }
      );
    }
  }

  // Built-in simulation mode when Twilio credentials are not configured
  return NextResponse.json({
    ok: true,
    status: "Simulated",
    provider: "Built-in SMS Sandbox (set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER for live SMS)",
    sid: `SIM-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
  });
}
