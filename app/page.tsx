import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q, category } = await searchParams;

  const items = await prisma.item.findMany({
    where: {
      AND: [
        q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { barcode: { contains: q, mode: "insensitive" } },
                { category: { contains: q, mode: "insensitive" } },
              ],
            }
          : {},
        category ? { category } : {},
      ],
    },
    orderBy: { name: "asc" },
  });

  const categoryRows = await prisma.item.findMany({
    distinct: ["category"],
    select: { category: true },
    orderBy: { category: "asc" },
  });
  const categories = categoryRows.map((c) => c.category).filter((c): c is string => !!c);

  const lowStockCount = items.filter((i) => i.quantity <= i.lowStockThreshold).length;

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-slate-900">Dashboard</h1>
        {lowStockCount > 0 && (
          <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
            {lowStockCount} item{lowStockCount === 1 ? "" : "s"} low on stock
          </span>
        )}
      </div>

      <form method="get" className="flex flex-wrap gap-2">
        <input
          type="text"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search name, barcode, category..."
          className="min-w-[200px] flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <select
          name="category"
          defaultValue={category ?? ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Filter
        </button>
        {(q || category) && (
          <Link
            href="/"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Clear
          </Link>
        )}
      </form>

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Barcode</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Name</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Category</th>
              <th className="px-3 py-2 text-right font-medium text-slate-500">Qty</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Location</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => {
              const low = item.quantity <= item.lowStockThreshold;
              return (
                <tr key={item.id} className={low ? "bg-red-50" : undefined}>
                  <td className="px-3 py-2 font-mono text-xs text-slate-500">
                    <Link href={`/items/${item.id}`} className="hover:underline">
                      {item.barcode}
                    </Link>
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      href={`/items/${item.id}`}
                      className="font-medium text-slate-900 hover:underline"
                    >
                      {item.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-slate-600">{item.category ?? "—"}</td>
                  <td
                    className={`px-3 py-2 text-right font-medium ${
                      low ? "text-red-700" : "text-slate-900"
                    }`}
                  >
                    {item.quantity} {item.unit}
                    {low && <span className="ml-1">⚠</span>}
                  </td>
                  <td className="px-3 py-2 text-slate-600">{item.location ?? "—"}</td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                  No items found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
