"use client";

import { useState } from "react";

export function PayButton({ reference, label }: { reference: string; label: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn-gold"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await fetch(`/api/bookings/${reference}/pay`, { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (data.redirect) window.location.href = data.redirect;
        else setBusy(false);
      }}
    >
      {label}
    </button>
  );
}
