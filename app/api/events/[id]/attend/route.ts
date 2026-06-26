import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import prisma from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: eventId } = await params;

  const event = await prisma.event.findUnique({ where: { id: eventId }, include: { _count: { select: { attendees: true } } } });
  if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });

  if (event.maxAttendees && event._count.attendees >= event.maxAttendees) {
    return NextResponse.json({ error: "Event is full" }, { status: 409 });
  }

  try {
    await prisma.eventAttendee.create({ data: { eventId, userId: session.userId } });
    const count = await prisma.eventAttendee.count({ where: { eventId } });
    return NextResponse.json({ attending: true, count });
  } catch {
    await prisma.eventAttendee.delete({ where: { eventId_userId: { eventId, userId: session.userId } } });
    const count = await prisma.eventAttendee.count({ where: { eventId } });
    return NextResponse.json({ attending: false, count });
  }
}
