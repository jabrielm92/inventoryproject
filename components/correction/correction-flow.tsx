"use client";

import { useEffect, useState, type FormEvent } from "react";
import { searchItems, correctItem } from "@/lib/actions/items";
import type { Item } from "@prisma/client";

export default function CorrectionFlow() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Item[]>([]);
  const [selected, setSelected] = useState<Item | null>(null);
  const [newQuantity, setNewQuantity] = useState("0");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    searchItems(query).then((items) => {
      if (!cancelled) setResults(items);
    });
    return () => {
      cancelled = true;
    };
  }, [query]);

  function selectItem(item: Item) {
    setSelected(item);
    setNewQuantity(String(item.quantity));
    setMessage(null);
    setError(null);
  }

  function reset() {
    setSelected(null);
    setNote("");
    setQuery("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setError(null);
    setSubmitting(true);
    try {
      const updated = await correctItem({
        itemId: selected.id,
        newQuantity: Number(newQuantity),
        note,
      });
      setMessage(`${updated.name} corrected to ${updated.quantity} ${updated.unit}.`);
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save correction");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-lg font-semibold text-slate-900">Manual Correction</h1>
      <p className="text-sm text-slate-500">
        Search for an item and set its count directly. A note explaining the correction is
        required.
      </p>

      {message && (
        <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>
      )}

      {!selected && (
        <div className="space-y-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, barcode, or category..."
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            autoFocus
          />
          <div className="divide-y divide-slate-100 rounded-md border border-slate-200 bg-white">
            {results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectItem(item)}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"
              >
                <span>
                  <span className="font-medium text-slate-900">{item.name}</span>{" "}
                  <span className="font-mono text-xs text-slate-400">{item.barcode}</span>
                </span>
                <span className="text-slate-500">
                  {item.quantity} {item.unit}
                </span>
              </button>
            ))}
            {results.length === 0 && (
              <p className="px-3 py-6 text-center text-sm text-slate-400">No items found.</p>
            )}
          </div>
        </div>
      )}

      {selected && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-md border border-slate-200 bg-white p-4"
        >
          <div>
            <p className="font-mono text-sm text-slate-500">{selected.barcode}</p>
            <p className="text-base font-semibold text-slate-900">{selected.name}</p>
            <p className="text-sm text-slate-500">
              Current quantity: {selected.quantity} {selected.unit}
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Corrected quantity
            </label>
            <input
              type="number"
              min={0}
              autoFocus
              value={newQuantity}
              onChange={(e) => setNewQuantity(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Note (required)
            </label>
            <input
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Recounted shelf, found miscount"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save correction"}
            </button>
            <button
              type="button"
              onClick={reset}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
