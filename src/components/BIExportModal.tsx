import { useState } from "react";
import { Check, Copy, Download, ExternalLink } from "lucide-react";
import { api } from "../api";
import { Modal } from "./Modal";

interface BIExportModalProps {
  open: boolean;
  onClose: () => void;
  businessId?: number | null;
  year?: number;
  month?: number;
}

export function BIExportModal({ open, onClose, businessId, year, month }: BIExportModalProps) {
  const [copied, setCopied] = useState(false);

  const csvUrl = api.getBiExportUrl({
    business_id: businessId ?? undefined,
    year,
    month,
    format: "csv",
  });
  const jsonUrl = api.getBiExportUrl({
    business_id: businessId ?? undefined,
    year,
    month,
    format: "json",
  });

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Modal open={open} title="Generate Power BI / Looker Studio Dashboard" onClose={onClose}>
      <div className="space-y-5 text-sm">
        <p className="text-xs text-[var(--text-muted)]">
          Export your live PostgreSQL records (filtered by selected year &amp; month) or connect directly via REST URL.
        </p>

        {/* Power BI */}
        <div className="p-4 rounded-md bg-[var(--bg-panel)] border border-[var(--border-subtle)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm">Microsoft Power BI</span>
            <span className="text-[11px] px-2 py-0.5 rounded bg-[#f59e0b]/15 text-[#f59e0b] font-medium">
              Web / CSV
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            In Power BI Desktop, choose <strong>Get Data &rarr; Web</strong> and paste the live JSON feed URL, or import the CSV file.
          </p>
          <div className="flex items-center gap-2">
            <input readOnly value={jsonUrl} className="dtechel-input font-mono text-[11px]" />
            <button
              type="button"
              onClick={() => handleCopy(jsonUrl)}
              className="px-3 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[var(--accent-emerald)]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy URL"}</span>
            </button>
          </div>
        </div>

        {/* Looker Studio */}
        <div className="p-4 rounded-md bg-[var(--bg-panel)] border border-[var(--border-subtle)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm">Google Looker Studio</span>
            <span className="text-[11px] px-2 py-0.5 rounded bg-[#3b82f6]/15 text-[#3b82f6] font-medium">
              CSV Upload
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Download the formatted CSV dataset and upload it in Looker Studio via <strong>Create &rarr; Data Source &rarr; File Upload</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={csvUrl}
              download="predictiq_bi_export.csv"
              className="btn-ember inline-flex items-center gap-1.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download BI CSV</span>
            </a>
            <a
              href="https://lookerstudio.google.com/"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium inline-flex items-center gap-1.5"
            >
              <span>Open Looker Studio</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </Modal>
  );
}
