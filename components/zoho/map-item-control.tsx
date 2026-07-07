"use client";

import { useState } from "react";
import { searchZoho, mapItemToZoho, unmapItemFromZoho } from "@/lib/actions/zoho";
import type { ZohoInventoryItem } from "@/lib/zoho";

export default function MapItemControl({
  itemId,
  zohoItemId,
}: {
  itemId: string;
  zohoItemId: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ZohoInventoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runSearch(q: string) {
    setQuery(q);
    setError(null);
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const found = await searchZoho(q);
      setResults(found);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }

  async function selectZohoItem(zohoItem: ZohoInventoryItem) {
    setError(null);
    try {
      await mapItemToZoho(itemId, zohoItem.item_id);
      setOpen(false);
      setQuery("");
      setResults([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to map item");
    }
  }

  async function unmap() {
    setError(null);
    try {
      await unmapItemFromZoho(itemId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to unmap item");
    }
  }

  if (!open) {
    return (
      <div className="flex items-center gap-2">
        {zohoItemId ? (
          <>
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
              Mapped
            </span>
            <button
              onClick={unmap}
              className="text-xs font-medium text-red-600 hover:underline"
              type="button"
            >
              Unmap
            </button>
          </>
        ) : (
          <button
            onClick={() => setOpen(true)}
            className="text-xs font-medium text-blue-600 hover:underline"
            type="button"
          >
            Map to Zoho
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="w-64 space-y-1">
      <input
        autoFocus
        value={query}
        onChange={(e) => runSearch(e.target.value)}
        placeholder="Search Zoho by name or SKU..."
        className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-slate-500 focus:outline-none"
      />
      {loading && <p className="text-xs text-slate-400">Searching...</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
      {results.length > 0 && (
        <div className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200 bg-white">
          {results.map((r) => (
            <button
              key={r.item_id}
              type="button"
              onClick={() => selectZohoItem(r)}
              className="block w-full px-2 py-1 text-left text-xs hover:bg-slate-50"
            >
              <span className="font-medium text-slate-900">{r.name}</span>{" "}
              <span className="text-slate-400">{r.sku}</span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="text-xs text-slate-500 hover:underline"
      >
        Cancel
      </button>
    </div>
  );
}
