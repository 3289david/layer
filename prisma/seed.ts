import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const badges = [
    { name: "First Step", description: "Check in to your first location", icon: "footprints", requirement: "visits", category: "exploration", threshold: 1 },
    { name: "Explorer", description: "Visit 10 different places", icon: "compass", requirement: "visits", category: "exploration", threshold: 10 },
    { name: "Wanderer", description: "Visit 50 different places", icon: "map", requirement: "visits", category: "exploration", threshold: 50 },
    { name: "World Traveler", description: "Visit 100 different places", icon: "globe", requirement: "visits", category: "exploration", threshold: 100 },
    { name: "First Post", description: "Share your first moment", icon: "camera", requirement: "posts", category: "social", threshold: 1 },
    { name: "Storyteller", description: "Share 10 moments", icon: "book", requirement: "posts", category: "social", threshold: 10 },
    { name: "Content Creator", description: "Share 50 moments", icon: "star", requirement: "posts", category: "social", threshold: 50 },
    { name: "Event Maker", description: "Create your first event", icon: "calendar", requirement: "events", category: "community", threshold: 1 },
    { name: "Community Builder", description: "Create 5 events", icon: "users", requirement: "events", category: "community", threshold: 5 },
    { name: "AR Pioneer", description: "Leave your first AR note", icon: "layers", requirement: "ar_notes", category: "ar", threshold: 1 },
    { name: "AR Artist", description: "Leave 20 AR notes", icon: "pen", requirement: "ar_notes", category: "ar", threshold: 20 },
    { name: "Circle Master", description: "Join 10 temporary circles", icon: "circle", requirement: "circles", category: "social", threshold: 10 },
  ];

  for (const badge of badges) {
    await prisma.badge.upsert({
      where: { name: badge.name },
      update: {},
      create: badge,
    });
  }

  console.log("Database seeded with badges.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
