import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

const POLAR_WEBHOOK_SECRET = process.env.POLAR_WEBHOOK_SECRET;

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("webhook-signature") || "";

  // Verify Polar webhook signature
  if (POLAR_WEBHOOK_SECRET) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(POLAR_WEBHOOK_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const signatureBytes = Buffer.from(signature.replace("sha256=", ""), "hex");
    const bodyBytes = encoder.encode(body);

    const valid = await crypto.subtle.verify("HMAC", key, signatureBytes, bodyBytes);
    if (!valid) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  const event = JSON.parse(body);

  if (event.type === "order.created" || event.type === "subscription.active") {
    const userId = event.data?.metadata?.userId;
    if (userId) {
      await prisma.user.update({
        where: { id: userId },
        data: { socialMode: "premium" } as any,
      }).catch(console.error);
    }
  }

  return NextResponse.json({ received: true });
}
