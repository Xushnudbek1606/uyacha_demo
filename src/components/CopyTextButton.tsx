"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export function CopyTextButton({
  text,
  label = "Eslatma matnini nusxalash",
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
        copied
          ? "bg-emerald-50 text-emerald-800 border-emerald-300"
          : "bg-brand-bg hover:bg-brand-yellow/30 text-brand-primary border-brand-primary/20"
      }`}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? "Nusxalandi!" : label}</span>
    </button>
  );
}
