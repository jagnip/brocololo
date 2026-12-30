// Apply the schema migration first, then run before deploying the new read behavior.
// ADMIN_CLERK_IDS and DATABASE_URL must target the environment being migrated.
import "dotenv/config";
import { prisma } from "../lib/db/index";
import { mapShoppingItemCustomizations } from "./shopping-item-customization-mapping";

async function main() {
  const clerkIds = [...new Set((process.env.ADMIN_CLERK_IDS ?? "").split(",").map((id) => id.trim()).filter(Boolean))];
  if (!clerkIds.length) throw new Error("ADMIN_CLERK_IDS must contain at least one admin Clerk ID");
  const users = await prisma.user.findMany({ where: { clerkId: { in: clerkIds } }, select: { id: true, clerkId: true } });
  const missing = clerkIds.filter((id) => !users.some((user) => user.clerkId === id));
  if (missing.length) throw new Error(`Admin users not found: ${missing.join(", ")}`);
  const items = await prisma.shoppingItem.findMany({ where: { userId: null }, select: { id: true, supermarketUrl: true, additionalInfo: true, substitutionNote: true } });
  const data = mapShoppingItemCustomizations(items, users.map((user) => user.id));
  const result = await prisma.shoppingItemUserCustomization.createMany({ data, skipDuplicates: true });
  console.log(`Created ${result.count} customizations (${data.length} eligible; existing values preserved).`);
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
