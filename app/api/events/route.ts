import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";
import { getBoundingBox } from "@/lib/geo";
import { checkAndAwardBadges } from "@/lib/badges";
import { z } from "zod";

const createSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().optional(),
  lat: z.number(),
  lng: z.number(),
  placeId: z.string().optional(),
  startsAt: z.string(),
  endsAt: z.string(),
  isSecret: z.boolean().default(false),
  maxAttendees: z.number().optional(),
  imageUrl: z.string().optional(),
  category: z.string().default("general"),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = parseFloat(searchParams.get("lat") || "0");
  const lng = parseFloat(searchParams.get("lng") || "0");
  const radius = parseInt(searchParams.get("radius") || "5000");
  const placeId = searchParams.get("placeId");
  const upcoming = searchParams.get("upcoming") === "true";

  if (placeId) {
    const events = await prisma.event.findMany({
      where: {
        placeId,
        ...(upcoming && { endsAt: { gt: new Date() } }),
      },
      include: {
        user: { select: { id: true, username: true, name: true, avatar: true } },
        attendees: {
          include: { user: { select: { id: true, username: true, name: true, avatar: true } } },
          take: 20,
        },
        _count: { select: { attendees: true } },
      },
      orderBy: { startsAt: "asc" },
    });
    return NextResponse.json({ events });
  }

  if (!lat || !lng) {
    return NextResponse.json({ error: "lat/lng or placeId required" }, { status: 400 });
  }

  const box = getBoundingBox(lat, lng, radius);

  const events = await prisma.$queryRaw<Array<{
    id: string;
    title: string;
    description: string | null;
    lat: number;
    lng: number;
    placeId: string | null;
    userId: string;
    startsAt: Date;
    endsAt: Date;
    isSecret: boolean;
    maxAttendees: number | null;
    imageUrl: string | null;
    category: string;
    createdAt: Date;
    distance: number;
    attendee_count: bigint;
    user_username: string;
    user_name: string;
    user_avatar: string | null;
  }>>`
    SELECT
      e.*,
      (6371000 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(e.lat)) * cos(radians(e.lng) - radians(${lng})) + sin(radians(${lat})) * sin(radians(e.lat))))) AS distance,
      COUNT(DISTINCT ea.id) as attendee_count,
      u.username as user_username, u.name as user_name, u.avatar as user_avatar
    FROM events e
    JOIN users u ON u.id = e."userId"
    LEFT JOIN event_attendees ea ON ea."eventId" = e.id
    WHERE e.lat BETWEEN ${box.minLat} AND ${box.maxLat}
      AND e.lng BETWEEN ${box.minLng} AND ${box.maxLng}
      AND e."endsAt" > NOW()
      AND e."isSecret" = false
    GROUP BY e.id, u.id
    HAVING (6371000 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(e.lat)) * cos(radians(e.lng) - radians(${lng})) + sin(radians(${lat})) * sin(radians(e.lat))))) < ${radius}
    ORDER BY e."startsAt" ASC
    LIMIT 50
  `;

  return NextResponse.json({
    events: events.map((e) => ({
      ...e,
      isSecret: e.isSecret,
      attendee_count: Number(e.attendee_count),
      distance: Math.round(e.distance),
      user: { username: e.user_username, name: e.user_name, avatar: e.user_avatar },
    })),
  });
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const data = createSchema.parse(body);

  const event = await prisma.event.create({
    data: {
      title: data.title,
      description: data.description,
      lat: data.lat,
      lng: data.lng,
      placeId: data.placeId || undefined,
      userId: session.userId,
      startsAt: new Date(data.startsAt),
      endsAt: new Date(data.endsAt),
      isSecret: data.isSecret,
      maxAttendees: data.maxAttendees,
      imageUrl: data.imageUrl,
      category: data.category,
    },
    include: {
      user: { select: { id: true, username: true, name: true, avatar: true } },
      _count: { select: { attendees: true } },
    },
  });

  // Auto-join creator
  await prisma.eventAttendee.create({ data: { eventId: event.id, userId: session.userId } });
  await checkAndAwardBadges(session.userId).catch(() => {});

  return NextResponse.json({ event }, { status: 201 });
}
