import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";
import { getBoundingBox } from "@/lib/geo";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const lat = parseFloat(searchParams.get("lat") || "0");
  const lng = parseFloat(searchParams.get("lng") || "0");
  const radius = parseInt(searchParams.get("radius") || "200");

  if (!lat || !lng) return NextResponse.json({ error: "lat/lng required" }, { status: 400 });

  const currentUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { interests: true, socialMode: true },
  });

  if (!currentUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const box = getBoundingBox(lat, lng, radius);
  const cutoff = new Date(Date.now() - 10 * 60 * 1000); // 10 min ago

  const nearby = await prisma.$queryRaw<Array<{
    id: string;
    username: string;
    name: string;
    avatar: string | null;
    bio: string | null;
    interests: string[];
    status: string | null;
    socialMode: string;
    lastLat: number;
    lastLng: number;
    distance: number;
  }>>`
    SELECT
      u.id, u.username, u.name, u.avatar, u.bio, u.interests, u.status, u."socialMode", u."lastLat", u."lastLng",
      (6371000 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(u."lastLat")) * cos(radians(u."lastLng") - radians(${lng})) + sin(radians(${lat})) * sin(radians(u."lastLat"))))) AS distance
    FROM users u
    WHERE u.id != ${session.userId}
      AND u."socialMode" != 'off'
      AND u."lastLat" IS NOT NULL
      AND u."lastLng" IS NOT NULL
      AND u."lastSeen" > ${cutoff}
      AND u."lastLat" BETWEEN ${box.minLat} AND ${box.maxLat}
      AND u."lastLng" BETWEEN ${box.minLng} AND ${box.maxLng}
    HAVING distance < ${radius}
    ORDER BY distance ASC
    LIMIT 20
  `;

  return NextResponse.json({
    users: nearby.map((u) => ({
      ...u,
      distance: Math.round(u.distance),
      commonInterests: currentUser.interests.filter((i) => u.interests.includes(i)),
    })),
  });
}
