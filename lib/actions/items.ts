"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { TransactionReason, TransactionType, type Item } from "@prisma/client";
import { revalidatePath } from "next/cache";

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Not authenticated");
  }
  return session.user.id;
}

export async function findItemByBarcode(barcode: string) {
  return prisma.item.findUnique({ where: { barcode: barcode.trim() } });
}

export async function createItem(input: {
  barcode: string;
  name: string;
  category?: string;
  unit?: string;
  quantity: number;
  lowStockThreshold?: number;
  location?: string;
  reason?: TransactionReason;
}) {
  const userId = await requireUserId();
  const barcode = input.barcode.trim();
  const name = input.name.trim();

  if (!barcode) throw new Error("Barcode is required");
  if (!name) throw new Error("Name is required");
  if (input.quantity < 0) throw new Error("Starting quantity cannot be negative");

  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.item.create({
      data: {
        barcode,
        name,
        category: input.category?.trim() || null,
        unit: input.unit?.trim() || "each",
        quantity: input.quantity,
        lowStockThreshold: input.lowStockThreshold ?? 0,
        location: input.location?.trim() || null,
      },
    });
    await tx.transaction.create({
      data: {
        itemId: created.id,
        userId,
        type: TransactionType.SCAN_IN,
        quantityChange: input.quantity,
        reason: input.reason ?? TransactionReason.INITIAL_COUNT,
        note: "Item created",
      },
    });
    return created;
  });

  revalidatePath("/");
  revalidatePath("/stock-take");
  revalidatePath("/transactions");
  return item;
}

export async function scanIn(input: {
  itemId: string;
  quantity: number;
  reason: TransactionReason;
  note?: string;
}) {
  const userId = await requireUserId();
  if (input.quantity <= 0) throw new Error("Quantity must be greater than zero");

  const updated = await prisma.$transaction(async (tx) => {
    const item = await tx.item.update({
      where: { id: input.itemId },
      data: { quantity: { increment: input.quantity } },
    });
    await tx.transaction.create({
      data: {
        itemId: input.itemId,
        userId,
        type: TransactionType.SCAN_IN,
        quantityChange: input.quantity,
        reason: input.reason,
        note: input.note?.trim() || null,
      },
    });
    return item;
  });

  revalidatePath("/");
  revalidatePath("/transactions");
  return updated;
}

export async function scanOut(input: {
  itemId: string;
  quantity: number;
  reason: TransactionReason;
  note?: string;
  allowNegative?: boolean;
}): Promise<
  | { insufficientStock: true; available: number }
  | { insufficientStock: false; item: Item }
> {
  const userId = await requireUserId();
  if (input.quantity <= 0) throw new Error("Quantity must be greater than zero");

  const item = await prisma.item.findUniqueOrThrow({ where: { id: input.itemId } });

  if (!input.allowNegative && input.quantity > item.quantity) {
    return { insufficientStock: true, available: item.quantity };
  }

  const updated = await prisma.$transaction(async (tx) => {
    const upd = await tx.item.update({
      where: { id: input.itemId },
      data: { quantity: { decrement: input.quantity } },
    });
    await tx.transaction.create({
      data: {
        itemId: input.itemId,
        userId,
        type: TransactionType.SCAN_OUT,
        quantityChange: -input.quantity,
        reason: input.reason,
        note: input.note?.trim() || null,
      },
    });
    return upd;
  });

  revalidatePath("/");
  revalidatePath("/transactions");
  return { insufficientStock: false, item: updated };
}

export async function correctItem(input: {
  itemId: string;
  newQuantity: number;
  note: string;
}) {
  const userId = await requireUserId();
  if (input.newQuantity < 0) throw new Error("Quantity cannot be negative");
  if (!input.note.trim()) throw new Error("A note explaining the correction is required");

  const item = await prisma.item.findUniqueOrThrow({ where: { id: input.itemId } });
  const delta = input.newQuantity - item.quantity;

  const updated = await prisma.$transaction(async (tx) => {
    const upd = await tx.item.update({
      where: { id: input.itemId },
      data: { quantity: input.newQuantity },
    });
    await tx.transaction.create({
      data: {
        itemId: input.itemId,
        userId,
        type: TransactionType.CORRECTION,
        quantityChange: delta,
        reason: TransactionReason.CORRECTION,
        note: input.note.trim(),
      },
    });
    return upd;
  });

  revalidatePath("/");
  revalidatePath("/transactions");
  return updated;
}

export async function stockTakeRecount(input: { itemId: string; countedQuantity: number }) {
  const userId = await requireUserId();
  if (input.countedQuantity < 0) throw new Error("Quantity cannot be negative");

  const item = await prisma.item.findUniqueOrThrow({ where: { id: input.itemId } });
  const delta = input.countedQuantity - item.quantity;

  const updated = await prisma.$transaction(async (tx) => {
    const upd = await tx.item.update({
      where: { id: input.itemId },
      data: { quantity: input.countedQuantity },
    });
    await tx.transaction.create({
      data: {
        itemId: input.itemId,
        userId,
        type: TransactionType.CORRECTION,
        quantityChange: delta,
        reason: TransactionReason.INITIAL_COUNT,
        note: "Stock-take recount",
      },
    });
    return upd;
  });

  revalidatePath("/");
  revalidatePath("/stock-take");
  revalidatePath("/transactions");
  return updated;
}

export async function searchItems(query: string) {
  const q = query.trim();
  if (!q) {
    return prisma.item.findMany({ orderBy: { name: "asc" }, take: 20 });
  }
  return prisma.item.findMany({
    where: {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { barcode: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
      ],
    },
    orderBy: { name: "asc" },
    take: 20,
  });
}

export async function getItemWithHistory(itemId: string) {
  return prisma.item.findUnique({
    where: { id: itemId },
    include: {
      transactions: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, email: true } } },
      },
    },
  });
}
