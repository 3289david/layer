import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const placeId = searchParams.get("placeId");
  const before = searchParams.get("before");

  if (!placeId) return NextResponse.json({ error: "placeId required" }, { status: 400 });

  const messages = await prisma.message.findMany({
    where: {
      placeId,
      ...(before && { createdAt: { lt: new Date(before) } }),
    },
    include: { user: { select: { id: true, username: true, name: true, avatar: true } } },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  return NextResponse.json({ messages });
}
