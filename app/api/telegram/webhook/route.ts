import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { setWebhook } from "@/lib/telegram";

/**
 * POST /api/telegram/webhook
 * Registers the Telegram webhook URL with Telegram's servers.
 * Admin only. Called once after deployment.
 *
 * Body: { url?: string }  — if omitted, auto-builds from NEXT_PUBLIC_APP_URL
 */
export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const webhookUrl =
    body.url ||
    `${process.env.NEXT_PUBLIC_APP_URL}/api/telegram/connect`;

  if (!webhookUrl.startsWith("https://")) {
    return NextResponse.json(
      {
        error:
          "Webhook URL must start with https://. " +
          "Telegram requires HTTPS — it won't work on http://localhost. " +
          "Deploy to Vercel first, then register the webhook.",
      },
      { status: 400 }
    );
  }

  const result = await setWebhook(webhookUrl);

  if (result.ok) {
    return NextResponse.json({
      success: true,
      webhookUrl,
      message: `Webhook registered: ${webhookUrl}`,
    });
  }

  return NextResponse.json({ success: false, error: result.error }, { status: 500 });
}
