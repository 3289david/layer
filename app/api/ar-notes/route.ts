import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";
import { getBoundingBox } from "@/lib/geo";
import { checkAndAwardBadges } from "@/lib/badges";
import { z } from "zod";

const createSchema = z.object({
  content: z.string().min(1).max(200),
  lat: z.number(),
  lng: z.number(),
  placeId: z.string().optional(),
  color: z.string().optional().default("#7c3aed"),
  fontSize: z.number().min(10).max(32).optional().default(16),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = parseFloat(searchParams.get("lat") || "0");
  const lng = parseFloat(searchParams.get("lng") || "0");
  const radius = parseInt(searchParams.get("radius") || "100");
  const placeId = searchParams.get("placeId");

  if (placeId) {
    const notes = await prisma.arNote.findMany({
      where: {
        placeId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      include: { user: { select: { id: true, username: true, name: true, avatar: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ notes });
  }

  if (!lat || !lng) {
    return NextResponse.json({ error: "lat/lng or placeId required" }, { status: 400 });
  }

  const box = getBoundingBox(lat, lng, radius);

  const notes = await prisma.$queryRaw<Array<{
    id: string;
    content: string;
    lat: number;
    lng: number;
    placeId: string | null;
    userId: string;
    color: string;
    fontSize: number;
    createdAt: Date;
    distance: number;
    user_username: string;
    user_name: string;
    user_avatar: string | null;
  }>>`
    SELECT
      n.*,
      (6371000 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(n.lat)) * cos(radians(n.lng) - radians(${lng})) + sin(radians(${lat})) * sin(radians(n.lat))))) AS distance,
      u.username as user_username, u.name as user_name, u.avatar as user_avatar
    FROM ar_notes n
    JOIN users u ON u.id = n."userId"
    WHERE n.lat BETWEEN ${box.minLat} AND ${box.maxLat}
      AND n.lng BETWEEN ${box.minLng} AND ${box.maxLng}
      AND (n."expiresAt" IS NULL OR n."expiresAt" > NOW())
    HAVING distance < ${radius}
    ORDER BY distance ASC
    LIMIT 30
  `;

  return NextResponse.json({
    notes: notes.map((n) => ({
      ...n,
      distance: Math.round(n.distance),
      user: { username: n.user_username, name: n.user_name, avatar: n.user_avatar },
    })),
  });
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const data = createSchema.parse(body);

  const note = await prisma.arNote.create({
    data: {
      content: data.content,
      lat: data.lat,
      lng: data.lng,
      placeId: data.placeId || undefined,
      userId: session.userId,
      color: data.color ?? "#7c3aed",
      fontSize: data.fontSize ?? 16,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
    include: { user: { select: { id: true, username: true, name: true, avatar: true } } },
  });

  await checkAndAwardBadges(session.userId).catch(() => {});

  return NextResponse.json({ note }, { status: 201 });
}
