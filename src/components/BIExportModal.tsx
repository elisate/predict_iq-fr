import { useState } from "react";
import { Check, Copy, Download, ExternalLink, FileText } from "lucide-react";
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
  const powerBiBundleUrl = api.getBiExportUrl({
    business_id: businessId ?? undefined,
    year,
    month,
    format: "powerbi_bundle",
  });
  const lookerBundleUrl = api.getBiExportUrl({
    business_id: businessId ?? undefined,
    year,
    month,
    format: "looker_bundle",
  });
  const pdfUrl = api.getBiExportUrl({
    business_id: businessId ?? undefined,
    year,
    month,
    format: "pdf",
  });

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const scopeLabel = year && month ? `${year}-${String(month).padStart(2, "0")}` : year ? `Year ${year}` : "All Periods";

  return (
    <Modal open={open} title="Export Dashboard" onClose={onClose}>
      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pb-1">
          <span>Export format</span>
          <span className="px-2 py-0.5 rounded bg-[var(--bg-panel)] border border-[var(--border-subtle)] font-mono">
            {scopeLabel}
          </span>
        </div>

        {/* PDF Report */}
        <div className="p-3.5 rounded-md bg-[var(--bg-panel)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-sm">PDF Report</div>
            <div className="text-xs text-[var(--text-muted)]">KPI cards, charts, and top 5 tables</div>
          </div>
          <a
            href={pdfUrl}
            download="predictiq_dashboard_report.pdf"
            className="btn-ember inline-flex items-center gap-1.5 text-xs shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </a>
        </div>

        {/* Power BI */}
        <div className="p-3.5 rounded-md bg-[var(--bg-panel)] border border-[var(--border-subtle)] space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-sm">Power BI</div>
              <div className="text-xs text-[var(--text-muted)]">Power Query (.pq) + CSV tables</div>
            </div>
            <a
              href={powerBiBundleUrl}
              download="predictiq_powerbi_dashboard.zip"
              className="px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export .zip</span>
            </a>
          </div>
          <div className="flex items-center gap-2">
            <input readOnly value={jsonUrl} className="dtechel-input font-mono text-[11px]" />
            <button
              type="button"
              onClick={() => handleCopy(jsonUrl)}
              className="px-3 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[var(--accent-emerald)]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy Feed"}</span>
            </button>
          </div>
        </div>

        {/* Looker Studio */}
        <div className="p-3.5 rounded-md bg-[var(--bg-panel)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-sm">Looker Studio</div>
            <div className="text-xs text-[var(--text-muted)]">CSV dataset &amp; field schema</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={lookerBundleUrl}
              download="predictiq_looker_dashboard.zip"
              className="px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.zip</span>
            </a>
            <a
              href={csvUrl}
              download="predictiq_bi_export.csv"
              className="px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </a>
            <a
              href="https://lookerstudio.google.com/"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium inline-flex items-center gap-1.5"
            >
              <span>Open</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </Modal>
  );
}
