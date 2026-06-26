import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";
import { getBoundingBox } from "@/lib/geo";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  lat: z.number(),
  lng: z.number(),
  type: z.string().default("general"),
  address: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = parseFloat(searchParams.get("lat") || "0");
  const lng = parseFloat(searchParams.get("lng") || "0");
  const radius = parseInt(searchParams.get("radius") || "1000");

  if (!lat || !lng) {
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }

  const box = getBoundingBox(lat, lng, radius);

  const places = await prisma.$queryRaw<Array<{
    id: string;
    name: string;
    description: string | null;
    lat: number;
    lng: number;
    type: string;
    address: string | null;
    verified: boolean;
    distance: number;
    post_count: bigint;
    presence_count: bigint;
    event_count: bigint;
  }>>`
    SELECT
      p.*,
      (6371000 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(p.lat)) * cos(radians(p.lng) - radians(${lng})) + sin(radians(${lat})) * sin(radians(p.lat))))) AS distance,
      COUNT(DISTINCT po.id) as post_count,
      COUNT(DISTINCT pr.id) as presence_count,
      COUNT(DISTINCT e.id) as event_count
    FROM places p
    LEFT JOIN posts po ON po."placeId" = p.id
    LEFT JOIN presences pr ON pr."placeId" = p.id
    LEFT JOIN events e ON e."placeId" = p.id AND e."endsAt" > NOW()
    WHERE p.lat BETWEEN ${box.minLat} AND ${box.maxLat}
      AND p.lng BETWEEN ${box.minLng} AND ${box.maxLng}
    GROUP BY p.id
    HAVING (6371000 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(p.lat)) * cos(radians(p.lng) - radians(${lng})) + sin(radians(${lat})) * sin(radians(p.lat))))) < ${radius}
    ORDER BY distance ASC
    LIMIT 50
  `;

  return NextResponse.json({
    places: places.map((p) => ({
      ...p,
      post_count: Number(p.post_count),
      presence_count: Number(p.presence_count),
      event_count: Number(p.event_count),
      distance: Math.round(p.distance),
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

  // Check if a place already exists very nearby (within 50m)
  const nearby = await prisma.$queryRaw<Array<{ id: string; name: string; distance: number }>>`
    SELECT id, name,
      (6371000 * acos(LEAST(1.0, cos(radians(${data.lat})) * cos(radians(lat)) * cos(radians(lng) - radians(${data.lng})) + sin(radians(${data.lat})) * sin(radians(lat))))) AS distance
    FROM places
    HAVING distance < 50
    ORDER BY distance
    LIMIT 1
  `;

  if (nearby.length > 0) {
    return NextResponse.json({ error: "A place already exists here", existing: nearby[0] }, { status: 409 });
  }

  const place = await prisma.place.create({ data });
  return NextResponse.json({ place }, { status: 201 });
}
