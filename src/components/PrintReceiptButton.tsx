"use client";

import { Printer } from "lucide-react";

export function PrintReceiptButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryDark text-white text-xs sm:text-sm font-bold shadow-sm transition"
    >
      <Printer className="w-4 h-4 text-brand-yellow" />
      <span>Kvitansiyani PDF / Chop etish</span>
    </button>
  );
}
