import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { verifyToken } from "./lib/auth";
import prisma from "./lib/db";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Track active presence: socketId -> { userId, placeId, lat, lng }
const presenceMap = new Map<string, { userId: string; placeId: string; lat: number; lng: number; username: string; name: string; avatar: string | null; status: string | null }>();

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error occurred handling", req.url, err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  });

  const io = new SocketIOServer(httpServer, {
    path: "/api/socket",
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace("Bearer ", "");
    if (!token) {
      return next(new Error("Authentication required"));
    }
    const payload = await verifyToken(token);
    if (!payload) {
      return next(new Error("Invalid token"));
    }
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, username: true, name: true, avatar: true, status: true },
    });
    if (!user) return next(new Error("User not found"));
    (socket as any).user = user;
    next();
  });

  io.on("connection", (socket) => {
    const user = (socket as any).user;

    // Join place room
    socket.on("join:place", async ({ placeId, lat, lng }: { placeId: string; lat: number; lng: number }) => {
      socket.join(`place:${placeId}`);
      presenceMap.set(socket.id, { userId: user.id, placeId, lat, lng, username: user.username, name: user.name, avatar: user.avatar, status: user.status });

      // Upsert presence in DB
      await prisma.presence.upsert({
        where: { userId_placeId: { userId: user.id, placeId } },
        update: { lat, lng, lastSeen: new Date() },
        create: { userId: user.id, placeId, lat, lng },
      });

      // Emit presence update to room
      const roomPresence = getRoomPresence(placeId);
      io.to(`place:${placeId}`).emit("presence:update", roomPresence);

      // Notify room of new user
      socket.to(`place:${placeId}`).emit("user:joined", {
        userId: user.id,
        username: user.username,
        name: user.name,
        avatar: user.avatar,
      });
    });

    // Leave place room
    socket.on("leave:place", async ({ placeId }: { placeId: string }) => {
      socket.leave(`place:${placeId}`);
      presenceMap.delete(socket.id);

      await prisma.presence.deleteMany({
        where: { userId: user.id, placeId },
      });

      const roomPresence = getRoomPresence(placeId);
      io.to(`place:${placeId}`).emit("presence:update", roomPresence);
      socket.to(`place:${placeId}`).emit("user:left", { userId: user.id });
    });

    // Send chat message to place
    socket.on("message:place", async ({ placeId, content }: { placeId: string; content: string }) => {
      if (!content?.trim()) return;

      const message = await prisma.message.create({
        data: { content: content.trim(), userId: user.id, placeId },
        include: { user: { select: { id: true, username: true, name: true, avatar: true } } },
      });

      io.to(`place:${placeId}`).emit("message:new", {
        id: message.id,
        content: message.content,
        createdAt: message.createdAt,
        user: message.user,
        placeId,
      });
    });

    // Send message to circle
    socket.on("message:circle", async ({ circleId, content }: { circleId: string; content: string }) => {
      if (!content?.trim()) return;

      const member = await prisma.circleMember.findUnique({
        where: { circleId_userId: { circleId, userId: user.id } },
      });
      if (!member) return;

      const message = await prisma.message.create({
        data: { content: content.trim(), userId: user.id, circleId },
        include: { user: { select: { id: true, username: true, name: true, avatar: true } } },
      });

      io.to(`circle:${circleId}`).emit("message:new", {
        id: message.id,
        content: message.content,
        createdAt: message.createdAt,
        user: message.user,
        circleId,
      });
    });

    // Join circle room
    socket.on("join:circle", async ({ circleId }: { circleId: string }) => {
      const member = await prisma.circleMember.findUnique({
        where: { circleId_userId: { circleId, userId: user.id } },
      });
      if (!member) return;
      socket.join(`circle:${circleId}`);
    });

    // Update user status/location
    socket.on("update:status", async ({ status, lat, lng }: { status: string; lat: number; lng: number }) => {
      await prisma.user.update({
        where: { id: user.id },
        data: { status, lastLat: lat, lastLng: lng, lastSeen: new Date() },
      });

      // Update all presences for this user
      const existing = presenceMap.get(socket.id);
      if (existing) {
        presenceMap.set(socket.id, { ...existing, status });
        io.to(`place:${existing.placeId}`).emit("presence:update", getRoomPresence(existing.placeId));
      }
    });

    // New post broadcast to place
    socket.on("post:new", ({ placeId, post }: { placeId: string; post: unknown }) => {
      socket.to(`place:${placeId}`).emit("post:new", post);
    });

    socket.on("disconnect", async () => {
      const presence = presenceMap.get(socket.id);
      if (presence) {
        presenceMap.delete(socket.id);
        await prisma.presence.deleteMany({
          where: { userId: user.id, placeId: presence.placeId },
        }).catch(() => {});
        const roomPresence = getRoomPresence(presence.placeId);
        io.to(`place:${presence.placeId}`).emit("presence:update", roomPresence);
        io.to(`place:${presence.placeId}`).emit("user:left", { userId: user.id });
      }
    });
  });

  function getRoomPresence(placeId: string) {
    const users: Array<{ userId: string; username: string; name: string; avatar: string | null; status: string | null }> = [];
    presenceMap.forEach((p) => {
      if (p.placeId === placeId) {
        users.push({ userId: p.userId, username: p.username, name: p.name, avatar: p.avatar, status: p.status });
      }
    });
    return { placeId, count: users.length, users };
  }

  httpServer
    .once("error", (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Layer ready on http://${hostname}:${port}`);
    });
});
