import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";
import { getBoundingBox } from "@/lib/geo";
import { checkAndAwardBadges } from "@/lib/badges";
import { z } from "zod";

const createSchema = z.object({
  content: z.string().optional(),
  imageUrl: z.string().optional(),
  lat: z.number(),
  lng: z.number(),
  placeId: z.string().optional(),
  type: z.string().default("post"),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = parseFloat(searchParams.get("lat") || "0");
  const lng = parseFloat(searchParams.get("lng") || "0");
  const radius = parseInt(searchParams.get("radius") || "500");
  const placeId = searchParams.get("placeId");
  const userId = searchParams.get("userId");
  const before = searchParams.get("before");
  const dateFilter = searchParams.get("date");

  if (placeId) {
    const posts = await prisma.post.findMany({
      where: {
        placeId,
        ...(before && { createdAt: { lt: new Date(before) } }),
        ...(dateFilter && {
          createdAt: {
            gte: new Date(dateFilter + "T00:00:00.000Z"),
            lt: new Date(dateFilter + "T23:59:59.999Z"),
          },
        }),
      },
      include: {
        user: { select: { id: true, username: true, name: true, avatar: true } },
        _count: { select: { comments: true, likes: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return NextResponse.json({ posts });
  }

  if (userId) {
    const posts = await prisma.post.findMany({
      where: { userId, ...(before && { createdAt: { lt: new Date(before) } }) },
      include: {
        user: { select: { id: true, username: true, name: true, avatar: true } },
        place: { select: { id: true, name: true } },
        _count: { select: { comments: true, likes: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return NextResponse.json({ posts });
  }

  if (!lat || !lng) {
    return NextResponse.json({ error: "lat/lng or placeId required" }, { status: 400 });
  }

  const box = getBoundingBox(lat, lng, radius);

  const posts = await prisma.$queryRaw<Array<{
    id: string;
    content: string | null;
    imageUrl: string | null;
    lat: number;
    lng: number;
    placeId: string | null;
    userId: string;
    type: string;
    createdAt: Date;
    distance: number;
    user_id: string;
    user_username: string;
    user_name: string;
    user_avatar: string | null;
    like_count: bigint;
    comment_count: bigint;
  }>>`
    SELECT
      p.id, p.content, p."imageUrl", p.lat, p.lng, p."placeId", p."userId", p.type, p."createdAt",
      (6371000 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(p.lat)) * cos(radians(p.lng) - radians(${lng})) + sin(radians(${lat})) * sin(radians(p.lat))))) AS distance,
      u.id as user_id, u.username as user_username, u.name as user_name, u.avatar as user_avatar,
      COUNT(DISTINCT l.id) as like_count,
      COUNT(DISTINCT c.id) as comment_count
    FROM posts p
    JOIN users u ON u.id = p."userId"
    LEFT JOIN likes l ON l."postId" = p.id
    LEFT JOIN comments c ON c."postId" = p.id
    WHERE p.lat BETWEEN ${box.minLat} AND ${box.maxLat}
      AND p.lng BETWEEN ${box.minLng} AND ${box.maxLng}
      ${before ? `AND p."createdAt" < '${new Date(before).toISOString()}'` : ""}
    GROUP BY p.id, u.id
    HAVING (6371000 * acos(LEAST(1.0, cos(radians(${lat})) * cos(radians(p.lat)) * cos(radians(p.lng) - radians(${lng})) + sin(radians(${lat})) * sin(radians(p.lat))))) < ${radius}
    ORDER BY p."createdAt" DESC
    LIMIT 50
  `;

  return NextResponse.json({
    posts: posts.map((p) => ({
      id: p.id,
      content: p.content,
      imageUrl: p.imageUrl,
      lat: p.lat,
      lng: p.lng,
      placeId: p.placeId,
      type: p.type,
      createdAt: p.createdAt,
      distance: Math.round(p.distance),
      user: { id: p.user_id, username: p.user_username, name: p.user_name, avatar: p.user_avatar },
      _count: { likes: Number(p.like_count), comments: Number(p.comment_count) },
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

  if (!data.content && !data.imageUrl) {
    return NextResponse.json({ error: "Content or image required" }, { status: 400 });
  }

  const post = await prisma.post.create({
    data: {
      content: data.content,
      imageUrl: data.imageUrl,
      lat: data.lat,
      lng: data.lng,
      placeId: data.placeId || undefined,
      userId: session.userId,
      type: data.type,
    },
    include: {
      user: { select: { id: true, username: true, name: true, avatar: true } },
      _count: { select: { comments: true, likes: true } },
    },
  });

  await checkAndAwardBadges(session.userId).catch(() => {});

  return NextResponse.json({ post }, { status: 201 });
}
