import { prisma } from "@/lib/prisma";
import MapItemControl from "@/components/zoho/map-item-control";
import SyncPanel from "@/components/zoho/sync-panel";

export default async function ZohoSettingsPage() {
  const items = await prisma.item.findMany({ orderBy: { name: "asc" } });
  const mappedCount = items.filter((i) => i.zohoItemId).length;

  const syncLogs = await prisma.zohoSyncLog.findMany({
    orderBy: { syncedAt: "desc" },
    take: 50,
    include: { item: true },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4">
      <h1 className="text-lg font-semibold text-slate-900">Zoho Inventory Sync</h1>

      <SyncPanel mappedCount={mappedCount} />

      <div>
        <h2 className="mb-2 text-sm font-semibold text-slate-900">Item mapping</h2>
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-slate-500">Barcode</th>
                <th className="px-3 py-2 text-left font-medium text-slate-500">Name</th>
                <th className="px-3 py-2 text-right font-medium text-slate-500">Qty</th>
                <th className="px-3 py-2 text-left font-medium text-slate-500">Zoho mapping</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2 font-mono text-xs text-slate-500">{item.barcode}</td>
                  <td className="px-3 py-2 font-medium text-slate-900">{item.name}</td>
                  <td className="px-3 py-2 text-right text-slate-900">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="px-3 py-2">
                    <MapItemControl itemId={item.id} zohoItemId={item.zohoItemId} />
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-slate-400">
                    No items yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold text-slate-900">Sync history</h2>
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-slate-500">Date</th>
                <th className="px-3 py-2 text-left font-medium text-slate-500">Item</th>
                <th className="px-3 py-2 text-left font-medium text-slate-500">Status</th>
                <th className="px-3 py-2 text-left font-medium text-slate-500">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {syncLogs.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                    {log.syncedAt.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-slate-900">{log.item.name}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        log.status === "SUCCESS"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-500">{log.message ?? "—"}</td>
                </tr>
              ))}
              {syncLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-slate-400">
                    No sync runs yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
