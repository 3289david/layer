import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";
import { z } from "zod";
import { checkAndAwardBadges } from "@/lib/badges";

const createSchema = z.object({
  name: z.string().min(1).max(60),
  placeId: z.string(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const placeId = searchParams.get("placeId");

  if (!placeId) return NextResponse.json({ error: "placeId required" }, { status: 400 });

  // Clean expired circles
  await prisma.circle.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const circles = await prisma.circle.findMany({
    where: { placeId, expiresAt: { gt: new Date() } },
    include: {
      members: {
        include: { user: { select: { id: true, username: true, name: true, avatar: true } } },
      },
      _count: { select: { members: true, messages: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ circles });
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const data = createSchema.parse(body);

  const circle = await prisma.circle.create({
    data: {
      name: data.name,
      placeId: data.placeId,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    },
  });

  // Auto-join creator
  await prisma.circleMember.create({ data: { circleId: circle.id, userId: session.userId } });
  await checkAndAwardBadges(session.userId).catch(() => {});

  const full = await prisma.circle.findUnique({
    where: { id: circle.id },
    include: {
      members: { include: { user: { select: { id: true, username: true, name: true, avatar: true } } } },
      _count: { select: { members: true, messages: true } },
    },
  });

  return NextResponse.json({ circle: full }, { status: 201 });
}
