import prisma from "./db";

export async function checkAndAwardBadges(userId: string) {
  const [postsCount, visitsCount, eventsCount, arNotesCount, circlesCount] = await Promise.all([
    prisma.post.count({ where: { userId } }),
    prisma.visit.count({ where: { userId } }),
    prisma.event.count({ where: { userId } }),
    prisma.arNote.count({ where: { userId } }),
    prisma.circleMember.count({ where: { userId } }),
  ]);

  const counts: Record<string, number> = {
    posts: postsCount,
    visits: visitsCount,
    events: eventsCount,
    ar_notes: arNotesCount,
    circles: circlesCount,
  };

  const badges = await prisma.badge.findMany();
  const existingBadges = await prisma.userBadge.findMany({
    where: { userId },
    select: { badgeId: true },
  });
  const existingIds = new Set(existingBadges.map((b) => b.badgeId));

  const toAward = badges.filter(
    (badge) =>
      !existingIds.has(badge.id) &&
      (counts[badge.requirement] ?? 0) >= badge.threshold
  );

  if (toAward.length > 0) {
    await prisma.userBadge.createMany({
      data: toAward.map((badge) => ({ userId, badgeId: badge.id })),
      skipDuplicates: true,
    });
  }

  return toAward;
}
