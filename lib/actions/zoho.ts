"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { searchZohoItems, getZohoItem, createInventoryAdjustment } from "@/lib/zoho";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Not authenticated");
  }
  return session.user.id;
}

export async function searchZoho(query: string) {
  await requireUserId();
  if (!query.trim()) return [];
  return searchZohoItems(query.trim());
}

export async function mapItemToZoho(itemId: string, zohoItemId: string) {
  await requireUserId();
  await prisma.item.update({ where: { id: itemId }, data: { zohoItemId } });
  revalidatePath("/settings/zoho");
}

export async function unmapItemFromZoho(itemId: string) {
  await requireUserId();
  await prisma.item.update({ where: { id: itemId }, data: { zohoItemId: null } });
  revalidatePath("/settings/zoho");
}

export async function syncAllToZoho() {
  await requireUserId();
  const items = await prisma.item.findMany({
    where: { zohoItemId: { not: null } },
    orderBy: { name: "asc" },
  });

  let success = 0;
  let failed = 0;

  for (const item of items) {
    try {
      const zohoItem = await getZohoItem(item.zohoItemId as string);
      const delta = item.quantity - (zohoItem.stock_on_hand ?? 0);

      if (delta !== 0) {
        await createInventoryAdjustment(
          item.zohoItemId as string,
          delta,
          `InvTrack sync: set ${item.name} to ${item.quantity}`,
        );
      }

      await prisma.zohoSyncLog.create({
        data: {
          itemId: item.id,
          status: "SUCCESS",
          message:
            delta === 0
              ? "Already in sync"
              : `Adjusted Zoho stock by ${delta > 0 ? "+" : ""}${delta} to match InvTrack quantity (${item.quantity})`,
        },
      });
      success++;
    } catch (err) {
      await prisma.zohoSyncLog.create({
        data: {
          itemId: item.id,
          status: "FAILED",
          message: err instanceof Error ? err.message : "Unknown error",
        },
      });
      failed++;
    }
  }

  revalidatePath("/settings/zoho");
  return { success, failed, total: items.length };
}
