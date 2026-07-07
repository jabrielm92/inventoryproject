import { notFound } from "next/navigation";
import Link from "next/link";
import { getItemWithHistory } from "@/lib/actions/items";
import { REASON_LABELS, TYPE_LABELS } from "@/lib/constants";

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = await getItemWithHistory(id);
  if (!item) notFound();

  const low = item.quantity <= item.lowStockThreshold;

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <Link href="/" className="text-sm text-blue-600 hover:underline">
        ← Back to dashboard
      </Link>

      <div className="rounded-md border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-slate-500">{item.barcode}</p>
            <h1 className="text-lg font-semibold text-slate-900">{item.name}</h1>
            <p className="text-sm text-slate-500">
              {item.category ?? "Uncategorized"} · {item.location ?? "No location set"}
            </p>
          </div>
          <div className={`rounded-md px-4 py-2 text-right ${low ? "bg-red-50" : "bg-slate-50"}`}>
            <p className={`text-xl font-semibold ${low ? "text-red-700" : "text-slate-900"}`}>
              {item.quantity} {item.unit}
            </p>
            <p className="text-xs text-slate-500">
              Low stock threshold: {item.lowStockThreshold}
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Date</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Type</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Reason</th>
              <th className="px-3 py-2 text-right font-medium text-slate-500">Change</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">User</th>
              <th className="px-3 py-2 text-left font-medium text-slate-500">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {item.transactions.map((t) => (
              <tr key={t.id}>
                <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                  {t.createdAt.toLocaleString()}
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
            {item.transactions.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                  No transactions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
