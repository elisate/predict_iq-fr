import { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { api, type Business, type ModelTrainingRun } from "../../api";
import { ModelEvaluationModal } from "../ModelEvaluationModal";
import { PAGE_SIZE, Pagination } from "../Pagination";
import { BusinessHeaderBar } from "./BusinessHeaderBar";

interface ModelRunsPageProps {
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness: (id: number) => void;
}

export function ModelRunsPage({
  businesses,
  selectedBusinessId,
  onChangeBusiness,
}: ModelRunsPageProps) {
  const [runs, setRuns] = useState<ModelTrainingRun[]>([]);
  const [fitFilter, setFitFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [selectedRun, setSelectedRun] = useState<ModelTrainingRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadRuns(bizId: number) {
    setError(null);
    try {
      const res = await api.getModelRuns(bizId);
      setRuns(res.runs);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    if (selectedBusinessId) {
      loadRuns(selectedBusinessId);
    }
  }, [selectedBusinessId]);

  async function handleRetrain() {
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.retrainModel(selectedBusinessId);
      setMessage(
        res.training_run.promoted
          ? `Promoted ${res.training_run.model_version} (${res.training_run.fit_status}).`
          : `Kept existing production model (${res.training_run.fit_status}).`
      );
      await loadRuns(selectedBusinessId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const filteredRuns = useMemo(() => {
    return runs.filter((r) => {
      if (fitFilter && r.fit_status !== fitFilter) return false;
      if (statusFilter === "production" && !r.is_production) return false;
      if (statusFilter === "promoted" && !r.promoted) return false;
      if (statusFilter === "rejected" && r.promoted) return false;
      return true;
    });
  }, [runs, fitFilter, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [fitFilter, statusFilter, selectedBusinessId]);

  const pagedRuns = filteredRuns.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <BusinessHeaderBar
        businesses={businesses}
        selectedBusinessId={selectedBusinessId}
        onChangeBusiness={onChangeBusiness}
        onRetrain={handleRetrain}
        busy={busy}
      />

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

      {runs[0] && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 tabular-nums">
          <div className="dtechel-card p-4">
            <p className="text-xs text-[var(--text-muted)]">R&sup2; Score</p>
            <p className="text-xl font-semibold text-[var(--accent-emerald)] mt-1">{runs[0].profit_r2.toFixed(3)}</p>
          </div>
          <div className="dtechel-card p-4">
            <p className="text-xs text-[var(--text-muted)]">MAE</p>
            <p className="text-xl font-semibold mt-1">${runs[0].profit_mae.toFixed(2)}</p>
          </div>
          <div className="dtechel-card p-4">
            <p className="text-xs text-[var(--text-muted)]">Accuracy</p>
            <p className="text-xl font-semibold mt-1">{(runs[0].invest_accuracy * 100).toFixed(1)}%</p>
          </div>
          <div className="dtechel-card p-4">
            <p className="text-xs text-[var(--text-muted)]">Precision</p>
            <p className="text-xl font-semibold mt-1">{(runs[0].invest_precision * 100).toFixed(1)}%</p>
          </div>
          <div className="dtechel-card p-4">
            <p className="text-xs text-[var(--text-muted)]">Recall</p>
            <p className="text-xl font-semibold mt-1">{(runs[0].invest_recall * 100).toFixed(1)}%</p>
          </div>
          <div className="dtechel-card p-4">
            <p className="text-xs text-[var(--text-muted)]">F1 Score</p>
            <p className="text-xl font-semibold text-[var(--accent-ember)] mt-1">
              {(runs[0].invest_f1 * 100).toFixed(1)}%
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="dtechel-card p-4 flex flex-wrap items-center gap-3">
        <select className="dtechel-input !w-44" value={fitFilter} onChange={(e) => setFitFilter(e.target.value)}>
          <option value="">All Fit Statuses</option>
          <option value="Best Fit">Best Fit</option>
          <option value="Overfit">Overfit</option>
          <option value="Underfit">Underfit</option>
        </select>
        <select
          className="dtechel-input !w-48"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Deployment Statuses</option>
          <option value="production">Production</option>
          <option value="promoted">Promoted</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="dtechel-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">Model Training &amp; Validation History (.joblib)</h2>
          <span className="text-xs text-[var(--text-muted)]">{filteredRuns.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm tabular-nums">
            <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
              <tr>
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
                  <td className="px-4 py-2.5 font-mono text-xs">{r.model_version}</td>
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
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        r.promoted
                          ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                          : "bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]"
                      }`}
                    >
                      {r.is_production ? "Production" : r.promoted ? "Promoted" : "Rejected"}
                    </span>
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
                  <td colSpan={9} className="px-4 py-8 text-center text-[var(--text-muted)]">
                    No matching training runs.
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
