"use client";

import { useRef, useState } from "react";
import ScanInput, { type ScanInputHandle } from "./scan-input";
import AddNewItemForm from "./add-new-item-form";
import { findItemByBarcode, stockTakeRecount } from "@/lib/actions/items";
import type { Item } from "@prisma/client";

export default function StockTakeFlow() {
  const scanRef = useRef<ScanInputHandle>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [notFoundBarcode, setNotFoundBarcode] = useState<string | null>(null);
  const [count, setCount] = useState("0");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [scannedCount, setScannedCount] = useState(0);

  async function handleScan(barcode: string) {
    setMessage(null);
    setError(null);
    const found = await findItemByBarcode(barcode);
    if (found) {
      setItem(found);
      setCount(String(found.quantity));
      setNotFoundBarcode(null);
    } else {
      setItem(null);
      setNotFoundBarcode(barcode);
    }
  }

  function reset() {
    setItem(null);
    setNotFoundBarcode(null);
    setTimeout(() => scanRef.current?.focus(), 0);
  }

  async function submit() {
    if (!item) return;
    const qty = Number(count);
    if (Number.isNaN(qty) || qty < 0) {
      setError("Enter a valid count");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const updated = await stockTakeRecount({ itemId: item.id, countedQuantity: qty });
      setMessage(`${updated.name} recorded at ${updated.quantity} ${updated.unit}.`);
      setScannedCount((c) => c + 1);
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-slate-900">Initial Stock-Take</h1>
        <span className="text-xs text-slate-500">{scannedCount} scanned this session</span>
      </div>
      <p className="text-sm text-slate-500">
        Scan every item on the shelf once. Unknown barcodes create a new item; known barcodes let
        you confirm or correct the count.
      </p>

      {message && (
        <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>
      )}

      {!item && !notFoundBarcode && <ScanInput ref={scanRef} onScan={handleScan} />}

      {notFoundBarcode && (
        <AddNewItemForm
          barcode={notFoundBarcode}
          onCreated={() => {
            setScannedCount((c) => c + 1);
            reset();
          }}
          onCancel={reset}
        />
      )}

      {item && (
        <div className="space-y-3 rounded-md border border-slate-200 bg-white p-4">
          <div>
            <p className="font-mono text-sm text-slate-500">{item.barcode}</p>
            <p className="text-base font-semibold text-slate-900">{item.name}</p>
            <p className="text-sm text-slate-500">
              Previously recorded: {item.quantity} {item.unit}
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Counted quantity
            </label>
            <input
              type="number"
              min={0}
              autoFocus
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              onClick={submit}
              disabled={submitting}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Confirm count"}
            </button>
            <button
              onClick={reset}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Skip
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
