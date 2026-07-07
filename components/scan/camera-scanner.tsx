"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";

export default function CameraScanner({
  onDetected,
  active,
}: {
  onDetected: (code: string) => void;
  active: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const lastCodeRef = useRef<{ code: string; time: number } | null>(null);

  useEffect(() => {
    if (!active || !videoRef.current) return;

    const reader = new BrowserMultiFormatReader();
    let controls: { stop: () => void } | undefined;
    let cancelled = false;

    reader
      .decodeFromVideoDevice(undefined, videoRef.current, (result) => {
        if (cancelled || !result) return;
        const code = result.getText();
        const now = Date.now();
        if (
          lastCodeRef.current &&
          lastCodeRef.current.code === code &&
          now - lastCodeRef.current.time < 2000
        ) {
          return;
        }
        lastCodeRef.current = { code, time: now };
        onDetected(code);
      })
      .then((c) => {
        controls = c;
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to access camera");
      });

    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, [active, onDetected]);

  return (
    <div className="overflow-hidden rounded-md border border-slate-300 bg-black">
      {error ? (
        <p className="p-4 text-center text-sm text-red-400">{error}</p>
      ) : (
        <video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline />
      )}
    </div>
  );
}
