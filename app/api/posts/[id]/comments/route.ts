import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";
import { z } from "zod";

const schema = z.object({ content: z.string().min(1).max(500) });

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: postId } = await params;

  const comments = await prisma.comment.findMany({
    where: { postId },
    include: { user: { select: { id: true, username: true, name: true, avatar: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ comments });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: postId } = await params;
  const body = await req.json();
  const { content } = schema.parse(body);

  const comment = await prisma.comment.create({
    data: { content, postId, userId: session.userId },
    include: { user: { select: { id: true, username: true, name: true, avatar: true } } },
  });

  return NextResponse.json({ comment }, { status: 201 });
}
