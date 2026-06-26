import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";

const POLAR_API_URL = "https://api.polar.sh";
const POLAR_ACCESS_TOKEN = process.env.POLAR_ACCESS_TOKEN;
const POLAR_PRODUCT_ID = process.env.POLAR_PRODUCT_ID;

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!POLAR_ACCESS_TOKEN || !POLAR_PRODUCT_ID) {
    return NextResponse.json({ error: "Payment not configured" }, { status: 503 });
  }

  const { successUrl, cancelUrl } = await req.json().catch(() => ({}));

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const res = await fetch(`${POLAR_API_URL}/v1/checkouts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${POLAR_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      product_id: POLAR_PRODUCT_ID,
      success_url: successUrl || `${appUrl}/premium/success`,
      customer_email: session.email,
      metadata: { userId: session.userId },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error("Polar checkout error:", err);
    return NextResponse.json({ error: "Failed to create checkout" }, { status: 500 });
  }

  const data = await res.json();
  return NextResponse.json({ url: data.url });
}
