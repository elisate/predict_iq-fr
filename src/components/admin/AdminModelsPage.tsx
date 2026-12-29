import { useEffect, useMemo, useState } from "react";
import { Database, Eye, RefreshCw, Search } from "lucide-react";
import { api, type Business, type ModelTrainingRun } from "../../api";
import { ModelEvaluationModal } from "../ModelEvaluationModal";
import { PAGE_SIZE, Pagination } from "../Pagination";

export function AdminModelsPage() {
  const [runs, setRuns] = useState<ModelTrainingRun[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [search, setSearch] = useState("");
  const [businessFilter, setBusinessFilter] = useState("");
  const [fitFilter, setFitFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [selectedRun, setSelectedRun] = useState<ModelTrainingRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    setError(null);
    try {
      const [runsRes, bizRes] = await Promise.all([api.getModelRuns(), api.getBusinesses()]);
      setRuns(runsRes.runs);
      setBusinesses(bizRes.businesses);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filteredRuns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return runs.filter((r) => {
      if (businessFilter && String(r.business) !== businessFilter) return false;
      if (fitFilter && r.fit_status !== fitFilter) return false;
      if (statusFilter === "production" && !r.is_production) return false;
      if (statusFilter === "promoted" && !r.promoted) return false;
      if (statusFilter === "rejected" && r.promoted) return false;
      if (
        q &&
        !(r.business_name || "").toLowerCase().includes(q) &&
        !r.model_version.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [runs, businessFilter, fitFilter, statusFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [businessFilter, fitFilter, statusFilter, search]);

  const pagedRuns = filteredRuns.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function handleMonthlyRetrain() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.runMonthlyRetrain();
      const promotedCount = res.results.filter((r) => r.promoted).length;
      const keptCount = res.results.filter((r) => r.status === "ok" && !r.promoted).length;
      setMessage(`${promotedCount} promoted, ${keptCount} retained.`);
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateDataset() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.generateDataset();
      setMessage("Sample dataset generated and models trained.");
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Model Registry</h1>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleMonthlyRetrain} disabled={busy} className="btn-ember flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} />
            <span>Monthly Retrain</span>
          </button>
          <button
            onClick={handleGenerateDataset}
            disabled={busy}
            className="px-3.5 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-sm font-medium flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Database className="w-4 h-4" />
            <span>Seed Data</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3 rounded-md border border-[var(--accent-emerald)]/30 bg-[var(--accent-emerald)]/10 text-[var(--accent-emerald)] text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-md border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)] text-sm">
          {error}
        </div>
      )}

      <div className="dtechel-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            className="dtechel-input !pl-9"
            placeholder="Search business or version..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="dtechel-input !w-48"
          value={businessFilter}
          onChange={(e) => setBusinessFilter(e.target.value)}
        >
          <option value="">All Businesses</option>
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select className="dtechel-input !w-36" value={fitFilter} onChange={(e) => setFitFilter(e.target.value)}>
          <option value="">All Fit</option>
          <option value="Best Fit">Best Fit</option>
          <option value="Overfit">Overfit</option>
          <option value="Underfit">Underfit</option>
        </select>
        <select
          className="dtechel-input !w-40"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Status</option>
          <option value="production">Production</option>
          <option value="promoted">Promoted</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="dtechel-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">Training &amp; Validation Runs (.joblib)</h2>
          <span className="text-xs text-[var(--text-muted)]">{filteredRuns.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm tabular-nums">
            <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Business</th>
                <th className="px-4 py-2.5 text-left font-medium">Ver</th>
                <th className="px-4 py-2.5 text-right font-medium">R&sup2; / MAE</th>
                <th className="px-4 py-2.5 text-right font-medium">Acc</th>
                <th className="px-4 py-2.5 text-right font-medium">Prec</th>
                <th className="px-4 py-2.5 text-right font-medium">Recall</th>
                <th className="px-4 py-2.5 text-right font-medium">F1</th>
                <th className="px-4 py-2.5 text-left font-medium">Fit</th>
                <th className="px-4 py-2.5 text-left font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {pagedRuns.map((r) => (
                <tr key={r.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-2.5">{r.business_name || "Global"}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[var(--text-muted)]">{r.model_version}</td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <span className="text-[var(--accent-emerald)]">{r.profit_r2.toFixed(3)}</span>
                    <span className="text-xs text-[var(--text-muted)]"> / ${r.profit_mae.toFixed(0)}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right">{(r.invest_accuracy * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2.5 text-right">{(r.invest_precision * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2.5 text-right">{(r.invest_recall * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2.5 text-right font-medium">{(r.invest_f1 * 100).toFixed(1)}%</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        r.fit_status === "Best Fit"
                          ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                          : r.fit_status === "Overfit"
                          ? "bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]"
                          : "bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]"
                      }`}
                    >
                      {r.fit_status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {r.promoted ? (
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]">
                        {r.is_production ? "Production" : "Promoted"}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]">
                        Rejected
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => setSelectedRun(r)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] text-xs font-medium cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </button>
                  </td>
                </tr>
              ))}
              {pagedRuns.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-[var(--text-muted)]">
                    No matching runs.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination totalItems={filteredRuns.length} currentPage={page} onPageChange={setPage} />
      </div>

      <ModelEvaluationModal run={selectedRun} onClose={() => setSelectedRun(null)} />
    </div>
  );
}
