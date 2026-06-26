import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getSessionFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSessionFromRequest(req);

  const place = await prisma.place.findUnique({
    where: { id },
    include: {
      presences: {
        include: { user: { select: { id: true, username: true, name: true, avatar: true, status: true } } },
        orderBy: { lastSeen: "desc" },
        take: 50,
      },
      events: {
        where: { endsAt: { gt: new Date() } },
        include: {
          user: { select: { id: true, username: true, name: true, avatar: true } },
          attendees: { include: { user: { select: { id: true, username: true, name: true, avatar: true } } } },
        },
        orderBy: { startsAt: "asc" },
      },
      circles: {
        where: { expiresAt: { gt: new Date() } },
        include: {
          members: { include: { user: { select: { id: true, username: true, name: true, avatar: true } } } },
        },
      },
      _count: { select: { posts: true, visits: true, presences: true } },
    },
  });

  if (!place) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }

  // Record visit if authenticated
  if (session) {
    await prisma.visit.create({
      data: { userId: session.userId, placeId: id },
    }).catch(() => {});
  }

  return NextResponse.json({ place });
}
