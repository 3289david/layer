import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      username: true,
      name: true,
      avatar: true,
      bio: true,
      interests: true,
      socialMode: true,
      status: true,
      lastLat: true,
      lastLng: true,
      createdAt: true,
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

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { name, bio, interests, socialMode, status } = body;

  const user = await prisma.user.update({
    where: { id: session.userId },
    data: {
      ...(name && { name }),
      ...(bio !== undefined && { bio }),
      ...(interests && { interests }),
      ...(socialMode && { socialMode }),
      ...(status !== undefined && { status }),
    },
    select: {
      id: true,
      email: true,
      username: true,
      name: true,
      avatar: true,
      bio: true,
      interests: true,
      socialMode: true,
      status: true,
    },
  });

  return NextResponse.json({ user });
}
