"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import CameraScanner from "./camera-scanner";

export type ScanInputHandle = {
  focus: () => void;
};

interface ScanInputProps {
  onScan: (barcode: string) => void;
  disabled?: boolean;
  label?: string;
}

const ScanInput = forwardRef<ScanInputHandle, ScanInputProps>(function ScanInput(
  { onScan, disabled, label },
  ref,
) {
  const [mode, setMode] = useState<"keyboard" | "camera">("keyboard");
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
  }));

  useEffect(() => {
    if (mode === "keyboard" && !disabled) {
      inputRef.current?.focus();
    }
  }, [mode, disabled]);

  useEffect(() => {
    function onWindowFocus() {
      if (mode === "keyboard" && !disabled) {
        inputRef.current?.focus();
      }
    }
    window.addEventListener("focus", onWindowFocus);
    return () => window.removeEventListener("focus", onWindowFocus);
  }, [mode, disabled]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      const code = value.trim();
      if (code) {
        onScan(code);
        setValue("");
      }
    }
  }

  const handleDetected = useCallback(
    (code: string) => {
      onScan(code);
    },
    [onScan],
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-slate-500">
          {label ?? "Scan a barcode"}
        </label>
        <button
          type="button"
          onClick={() => setMode(mode === "keyboard" ? "camera" : "keyboard")}
          className="text-xs font-medium text-blue-600 hover:underline"
        >
          {mode === "keyboard" ? "Use camera instead" : "Use scanner / keyboard"}
        </button>
      </div>

      {mode === "keyboard" ? (
        <input
          ref={inputRef}
          type="text"
          value={value}
          disabled={disabled}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ready — scan an item or type a barcode..."
          autoComplete="off"
          className="w-full rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-base tracking-wide text-slate-700 focus:border-slate-500 focus:bg-white focus:outline-none disabled:opacity-50"
        />
      ) : (
        <CameraScanner onDetected={handleDetected} active={!disabled} />
      )}
    </div>
  );
});

export default ScanInput;
