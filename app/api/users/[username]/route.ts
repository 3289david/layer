import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const session = await getSessionFromRequest(req);
  const { username } = await params;

  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      name: true,
      avatar: true,
      bio: true,
      interests: true,
      socialMode: true,
      status: true,
      createdAt: true,
      userBadges: {
        include: { badge: true },
        orderBy: { earnedAt: "desc" },
      },
      visits: {
        include: { place: true },
        orderBy: { visitedAt: "desc" },
        take: 20,
        distinct: ["placeId"],
      },
      _count: {
        select: {
          posts: true,
          visits: true,
          followers: true,
          following: true,
          userBadges: true,
        },
      },
    },
  });

  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const isFollowing = session
    ? !!(await prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: session.userId, followingId: user.id } },
      }))
    : false;

  return NextResponse.json({ user: { ...user, isFollowing } });
}
