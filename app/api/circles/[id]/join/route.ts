import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";
import { checkAndAwardBadges } from "@/lib/badges";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: circleId } = await params;

  const circle = await prisma.circle.findUnique({ where: { id: circleId } });
  if (!circle) return NextResponse.json({ error: "Circle not found" }, { status: 404 });
  if (circle.expiresAt < new Date()) return NextResponse.json({ error: "Circle has expired" }, { status: 410 });

  try {
    await prisma.circleMember.create({ data: { circleId, userId: session.userId } });
    await checkAndAwardBadges(session.userId).catch(() => {});
    return NextResponse.json({ joined: true });
  } catch {
    return NextResponse.json({ error: "Already a member" }, { status: 409 });
  }
}
