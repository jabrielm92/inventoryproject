"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { syncAllToZoho } from "@/lib/actions/zoho";

export default function SyncPanel({ mappedCount }: { mappedCount: number }) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<{ success: number; failed: number; total: number } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  async function runSync() {
    setSyncing(true);
    setError(null);
    setResult(null);
    try {
      const summary = await syncAllToZoho();
      setResult(summary);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-white p-4">
      <div className="flex-1">
        <p className="text-sm font-medium text-slate-900">Sync to Zoho</p>
        <p className="text-sm text-slate-500">
          {mappedCount} item{mappedCount === 1 ? "" : "s"} mapped and ready to sync.
        </p>
      </div>
      <button
        type="button"
        onClick={runSync}
        disabled={syncing || mappedCount === 0}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {syncing ? "Syncing..." : "Sync to Zoho"}
      </button>
      {result && (
        <p className="w-full text-sm text-slate-600">
          Synced {result.total}: {result.success} succeeded, {result.failed} failed.
        </p>
      )}
      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </div>
  );
}
