"use client";

import * as XLSX from "xlsx";
import { Download } from "lucide-react";

export function ExcelExportButton({
  filename,
  sheetName,
  rows,
  label = "Excel (.xlsx) yuklab olish",
}: {
  filename: string;
  sheetName: string;
  rows: Record<string, string | number>[];
  label?: string;
}) {
  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
    XLSX.writeFile(wb, filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-sm transition"
    >
      <Download className="w-4 h-4" />
      <span>{label}</span>
    </button>
  );
}
