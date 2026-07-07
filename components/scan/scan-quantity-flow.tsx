"use client";

import { useRef, useState } from "react";
import ScanInput, { type ScanInputHandle } from "./scan-input";
import AddNewItemForm from "./add-new-item-form";
import { findItemByBarcode, scanIn, scanOut } from "@/lib/actions/items";
import { REASON_LABELS } from "@/lib/constants";
import type { Item, TransactionReason } from "@prisma/client";

type Direction = "in" | "out";

export default function ScanQuantityFlow({
  direction,
  reasons,
}: {
  direction: Direction;
  reasons: TransactionReason[];
}) {
  const scanRef = useRef<ScanInputHandle>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [notFoundBarcode, setNotFoundBarcode] = useState<string | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState<TransactionReason>(reasons[0]);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOverride, setConfirmOverride] = useState<{ available: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleScan(barcode: string) {
    setMessage(null);
    setError(null);
    setConfirmOverride(null);
    const found = await findItemByBarcode(barcode);
    if (found) {
      setItem(found);
      setNotFoundBarcode(null);
      setQuantity("1");
      setReason(reasons[0]);
      setNote("");
    } else {
      setItem(null);
      setNotFoundBarcode(barcode);
    }
  }

  function reset() {
    setItem(null);
    setNotFoundBarcode(null);
    setConfirmOverride(null);
    setTimeout(() => scanRef.current?.focus(), 0);
  }

  async function submit(override = false) {
    if (!item) return;
    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      setError("Enter a quantity greater than zero");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (direction === "in") {
        const updated = await scanIn({ itemId: item.id, quantity: qty, reason, note });
        setMessage(
          `Added ${qty} ${updated.unit} to ${updated.name} — now ${updated.quantity} in stock.`,
        );
        reset();
      } else {
        const result = await scanOut({
          itemId: item.id,
          quantity: qty,
          reason,
          note,
          allowNegative: override,
        });
        if (result.insufficientStock) {
          setConfirmOverride({ available: result.available });
          return;
        }
        setMessage(
          `Removed ${qty} ${result.item.unit} from ${result.item.name} — now ${result.item.quantity} in stock.`,
        );
        reset();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-lg font-semibold text-slate-900">
        {direction === "in" ? "Scan In" : "Scan Out"}
      </h1>

      {message && (
        <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>
      )}

      {!item && !notFoundBarcode && <ScanInput ref={scanRef} onScan={handleScan} />}

      {notFoundBarcode && (
        <AddNewItemForm
          barcode={notFoundBarcode}
          onCreated={(created) => {
            setItem(created);
            setNotFoundBarcode(null);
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
              Current quantity: {item.quantity} {item.unit}
              {item.location ? ` · ${item.location}` : ""}
            </p>
          </div>

          {confirmOverride ? (
            <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">
              Only {confirmOverride.available} {item.unit} in stock. Scanning out {quantity} will
              take the count negative.
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => submit(true)}
                  disabled={submitting}
                  className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Confirm anyway
                </button>
                <button
                  onClick={reset}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    autoFocus
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Reason</label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value as TransactionReason)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                  >
                    {reasons.map((r) => (
                      <option key={r} value={r}>
                        {REASON_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Note (optional)
                </label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex gap-2">
                <button
                  onClick={() => submit(false)}
                  disabled={submitting}
                  className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : direction === "in"
                      ? "Confirm scan in"
                      : "Confirm scan out"}
                </button>
                <button
                  onClick={reset}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
