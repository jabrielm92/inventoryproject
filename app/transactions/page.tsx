import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { REASON_LABELS, TYPE_LABELS } from "@/lib/constants";
import { TransactionType, type Prisma } from "@prisma/client";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    userId?: string;
    type?: string;
    item?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const { userId, type, item, from, to } = await searchParams;

  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });

  const isValidType =
    type !== undefined && (Object.values(TransactionType) as string[]).includes(type);

  const where: Prisma.TransactionWhereInput = {
    userId: userId || undefined,
    type: isValidType ? (type as TransactionType) : undefined,
    item: item
      ? {
          OR: [
            { name: { contains: item, mode: "insensitive" } },
            { barcode: { contains: item, mode: "insensitive" } },
          ],
        }
      : undefined,
    createdAt:
      from || to
        ? {
            gte: from ? new Date(from) : undefined,
            lte: to ? new Date(`${to}T23:59:59`) : undefined,
          }
        : undefined,
  };

  const transactions = await prisma.transaction.findMany({
    where,
    include: { item: true, user: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4">
      <h1 className="text-lg font-semibold text-slate-900">Transaction Log</h1>

      <form method="get" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <input
          type="text"
          name="item"
          defaultValue={item ?? ""}
          placeholder="Item name or barcode"
          className="rounded-md border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
        />
        <select
          name="userId"
          defaultValue={userId ?? ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All users</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <select
          name="type"
          defaultValue={type ?? ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All types</option>
          {Object.values(TransactionType).map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <div className="flex gap-1">
          <input
            type="date"
            name="from"
            defaultValue={from ?? ""}
            className="w-full rounded-md border border-slate-300 px-2 py-2 text-sm"
          />
          <input
            type="date"
            name="to"
            defaultValue={to ?? ""}
            className="w-full rounded-md border border-slate-300 px-2 py-2 text-sm"
          />
        </div>
        <div className="col-span-2 flex gap-2 sm:col-span-5">
          <button
            type="submit"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Filter
          </button>
          <Link
            href="/transactions"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Clear
          </Link>
        </div>
      </form>

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Date</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Item</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Type</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Reason</th>
              <th className="px-3 py-2 text-right font-medium text-slate-500">Change</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">User</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.map((t) => (
              <tr key={t.id}>
                <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                  {t.createdAt.toLocaleString()}
                </td>
                <td className="px-3 py-2">
                  <Link href={`/items/${t.itemId}`} className="font-medium text-slate-900 hover:underline">
                    {t.item.name}
                  </Link>
                  <p className="font-mono text-xs text-slate-400">{t.item.barcode}</p>
                </td>
                <td className="px-3 py-2 text-slate-600">{TYPE_LABELS[t.type]}</td>
                <td className="px-3 py-2 text-slate-600">{REASON_LABELS[t.reason]}</td>
                <td
                  className={`px-3 py-2 text-right font-medium ${
                    t.quantityChange < 0 ? "text-red-600" : "text-green-700"
                  }`}
                >
                  {t.quantityChange > 0 ? `+${t.quantityChange}` : t.quantityChange}
                </td>
                <td className="px-3 py-2 text-slate-600">{t.user.name}</td>
                <td className="px-3 py-2 text-slate-500">{t.note ?? "—"}</td>
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-slate-400">
                  No transactions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
