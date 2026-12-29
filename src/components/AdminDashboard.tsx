import { useEffect, useState } from "react";
import {
  Building2,
  Database,
  DollarSign,
  Eye,
  FileSpreadsheet,
  GitBranch,
  Plus,
  RefreshCw,
} from "lucide-react";
import { api, type AdminOverview, type ModelTrainingRun } from "../api";
import { ModelEvaluationModal } from "./ModelEvaluationModal";

interface AdminDashboardProps {
  section: "overview" | "businesses" | "models";
}

export function AdminDashboard({ section }: AdminDashboardProps) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedRun, setSelectedRun] = useState<ModelTrainingRun | null>(null);

  const [form, setForm] = useState({
    name: "",
    code: "",
    industry: "Retail & Commerce",
    owner_name: "",
    email: "",
  });

  async function loadOverview() {
    setLoading(true);
    try {
      const data = await api.getAdminOverview();
      setOverview(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, [section]);

  async function handleCreateBusiness(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const created = await api.createBusiness(form);
      setMessage(`Added ${created.name} (${created.code}).`);
      setForm({ name: "", code: "", industry: "Retail & Commerce", owner_name: "", email: "" });
      await loadOverview();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleMonthlyRetrain() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.runMonthlyRetrain();
      const promotedCount = res.results.filter((r) => r.promoted).length;
      const keptCount = res.results.filter((r) => r.status === "ok" && !r.promoted).length;
      setMessage(`${promotedCount} promoted, ${keptCount} retained.`);
      await loadOverview();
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
      setMessage("Sample dataset generated.");
      await loadOverview();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (loading && !overview) {
    return <div className="text-sm text-[var(--text-muted)] py-12 text-center">Loading...</div>;
  }

  return (
    <div className="space-y-6">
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

      {/* OVERVIEW SECTION */}
      {section === "overview" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="dtechel-card p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Businesses</p>
                <p className="text-2xl font-semibold mt-1">{overview?.total_businesses ?? 0}</p>
              </div>
              <Building2 className="w-5 h-5 text-[var(--text-muted)]" />
            </div>
            <div className="dtechel-card p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Branches</p>
                <p className="text-2xl font-semibold mt-1">{overview?.total_branches ?? 0}</p>
              </div>
              <GitBranch className="w-5 h-5 text-[var(--text-muted)]" />
            </div>
            <div className="dtechel-card p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Records</p>
                <p className="text-2xl font-semibold mt-1">{overview?.total_records ?? 0}</p>
              </div>
              <FileSpreadsheet className="w-5 h-5 text-[var(--text-muted)]" />
            </div>
            <div className="dtechel-card p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Total Profit</p>
                <p className="text-2xl font-semibold text-[var(--accent-emerald)] mt-1">
                  ${(overview?.total_profit ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
              </div>
              <DollarSign className="w-5 h-5 text-[var(--accent-emerald)]" />
            </div>
          </div>

          <div className="dtechel-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-sm font-semibold">Registered Businesses</h2>
              <span className="text-xs text-[var(--text-muted)]">{overview?.businesses.length ?? 0}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm tabular-nums">
                <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Business</th>
                    <th className="px-4 py-2.5 text-left font-medium">Industry</th>
                    <th className="px-4 py-2.5 text-right font-medium">Branches</th>
                    <th className="px-4 py-2.5 text-right font-medium">Products</th>
                    <th className="px-4 py-2.5 text-right font-medium">Records</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {overview?.businesses.map((b) => (
                    <tr key={b.id} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-3">
                        <div className="font-medium">{b.name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{b.code}</div>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{b.industry}</td>
                      <td className="px-4 py-3 text-right">{b.branches_count}</td>
                      <td className="px-4 py-3 text-right">{b.products_count}</td>
                      <td className="px-4 py-3 text-right">{b.records_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* BUSINESSES SECTION */}
      {section === "businesses" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="dtechel-card p-5 h-fit">
            <h2 className="text-sm font-semibold mb-4">Add Business</h2>
            <form onSubmit={handleCreateBusiness} className="space-y-3">
              <input
                required
                className="dtechel-input"
                placeholder="Business Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                required
                className="dtechel-input"
                placeholder="Code (e.g. BIZ-KSE)"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              />
              <input
                className="dtechel-input"
                placeholder="Industry"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
              />
              <input
                className="dtechel-input"
                placeholder="Owner"
                value={form.owner_name}
                onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
              />
              <input
                type="email"
                className="dtechel-input"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <button type="submit" disabled={busy} className="btn-ember w-full flex items-center justify-center gap-1.5">
                <Plus className="w-4 h-4" />
                <span>Add Business</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 dtechel-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-sm font-semibold">Directory</h2>
              <span className="text-xs text-[var(--text-muted)]">{overview?.businesses.length ?? 0}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm tabular-nums">
                <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Business</th>
                    <th className="px-4 py-2.5 text-left font-medium">Owner</th>
                    <th className="px-4 py-2.5 text-right font-medium">Branches</th>
                    <th className="px-4 py-2.5 text-right font-medium">Records</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {overview?.businesses.map((b) => (
                    <tr key={b.id} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-3">
                        <div className="font-medium">{b.name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{b.code}</div>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{b.owner_name || "—"}</td>
                      <td className="px-4 py-3 text-right">{b.branches_count}</td>
                      <td className="px-4 py-3 text-right">{b.records_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODEL REGISTRY SECTION */}
      {section === "models" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-base font-semibold">Model Lifecycle</h2>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleMonthlyRetrain}
                disabled={busy}
                className="btn-ember flex items-center gap-2"
              >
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

          <div className="dtechel-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)]">
              <h3 className="text-sm font-semibold">Training &amp; Validation Runs (.joblib)</h3>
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
                  {overview?.recent_model_runs.map((r) => (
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
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ModelEvaluationModal run={selectedRun} onClose={() => setSelectedRun(null)} />
    </div>
  );
}
