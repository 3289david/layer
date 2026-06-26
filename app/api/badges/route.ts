import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const badges = await prisma.badge.findMany({
    include: {
      userBadges: {
        where: { userId: session.userId },
        select: { earnedAt: true },
      },
    },
    orderBy: { category: "asc" },
  });

  return NextResponse.json({ badges });
}
