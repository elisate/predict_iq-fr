import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BarChart3, Info, Package, Search, Store, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  api,
  type Branch,
  type Business,
  type PredictionResponse,
} from "../../api";
import { PAGE_SIZE, Pagination } from "../Pagination";
import { BusinessHeaderBar } from "./BusinessHeaderBar";

interface ForecastPageProps {
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness: (id: number) => void;
}

export function ForecastPage({
  businesses,
  selectedBusinessId,
  onChangeBusiness,
}: ForecastPageProps) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [branchFilter, setBranchFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [outcomeFilter, setOutcomeFilter] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"branch" | "product">("branch");
  const [page, setPage] = useState(1);
  const [horizon, setHorizon] = useState<"monthly" | "weekly">("monthly");
  const [forecastMode, setForecastMode] = useState<"auto" | "ml" | "formula">("ml");
  const [targetYear, setTargetYear] = useState<string>("");
  const [targetMonth, setTargetMonth] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadForecast(bizId: number) {
    setError(null);
    try {
      const [bRes, pred] = await Promise.all([
        api.getBranches(bizId),
        api.getPredictions({
          business_id: bizId,
          branch_id: branchFilter ? Number(branchFilter) : undefined,
          year: targetYear ? Number(targetYear) : undefined,
          month: targetMonth ? Number(targetMonth) : undefined,
          horizon,
          mode: forecastMode,
        }),
      ]);
      setBranches(bRes.branches);
      setPrediction(pred);
    } catch (err) {
      setError((err as Error).message);
      setPrediction(null);
    }
  }

  useEffect(() => {
    if (selectedBusinessId) {
      loadForecast(selectedBusinessId);
    }
  }, [selectedBusinessId, branchFilter, horizon, forecastMode]);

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
          : `Kept production model (${res.training_run.fit_status}).`
      );
      await loadForecast(selectedBusinessId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const categories = useMemo(() => {
    const set = new Set<string>();
    prediction?.predictions.forEach((p) => set.add(p.category));
    return Array.from(set).sort();
  }, [prediction]);

  const filteredProducts = useMemo(() => {
    if (!prediction) return [];
    const q = search.trim().toLowerCase();
    return prediction.predictions.filter((p) => {
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (outcomeFilter && p.outcome_status !== outcomeFilter) return false;
      if (
        q &&
        !p.product_name.toLowerCase().includes(q) &&
        !p.branch_name.toLowerCase().includes(q) &&
        !p.branch_location.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [prediction, categoryFilter, outcomeFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [categoryFilter, outcomeFilter, search, branchFilter, horizon]);

  const pagedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const totalPredProfit =
    prediction?.branch_summaries.reduce((acc, b) => acc + b.total_predicted_profit, 0) ?? 0;
  const topRec = filteredProducts[0] ?? prediction?.predictions?.[0] ?? null;

  return (
    <div className="space-y-6">
      <BusinessHeaderBar
        businesses={businesses}
        selectedBusinessId={selectedBusinessId}
        onChangeBusiness={onChangeBusiness}
        onRetrain={handleRetrain}
        busy={busy}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setForecastMode("ml")}
                className={`px-3 py-1.5 rounded transition cursor-pointer ${
                  forecastMode === "ml"
                    ? "bg-[var(--accent-ember)] text-[#faf8f4]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                ML Prediction
              </button>
              <button
                type="button"
                onClick={() => setForecastMode("formula")}
                className={`px-3 py-1.5 rounded transition cursor-pointer ${
                  forecastMode === "formula"
                    ? "bg-[var(--accent-ember)] text-[#faf8f4]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Formula Report
              </button>
            </div>
            <div className="flex rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setHorizon("monthly")}
                className={`px-3 py-1.5 rounded transition cursor-pointer ${
                  horizon === "monthly"
                    ? "bg-[var(--accent-ember)] text-[#faf8f4]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Next Month
              </button>
              <button
                type="button"
                onClick={() => setHorizon("weekly")}
                className={`px-3 py-1.5 rounded transition cursor-pointer ${
                  horizon === "weekly"
                    ? "bg-[var(--accent-ember)] text-[#faf8f4]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                Weekly
              </button>
            </div>
          </div>
        }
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

      {prediction && (
        <div className="dtechel-card p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium border ${
                prediction.prediction_mode === "mathematical_analytics"
                  ? "bg-[var(--accent-amber)]/10 text-[var(--accent-amber)] border-[var(--accent-amber)]/30"
                  : "bg-[var(--accent-emerald)]/10 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/30"
              }`}
            >
              {prediction.prediction_mode === "mathematical_analytics"
                ? `Formula Analytics (WMA · ${prediction.months_recorded ?? 0}/${prediction.months_needed_for_ml ?? 6} months)`
                : `ML Forecast (${prediction.model_version}) · ${prediction.months_recorded ?? 0} months`}
            </span>
            <span className="text-[var(--text-muted)]">
              {(prediction.months_recorded ?? 0) >= (prediction.months_needed_for_ml ?? 6)
                ? "Dataset ready for Best Fit retraining."
                : "Keep recording transactions to grow your dataset for higher ML accuracy (6+ months recommended)."}
            </span>
          </div>
          <div className="flex items-center gap-2 min-w-[160px]">
            <div className="flex-1 h-2 rounded-full bg-[var(--bg-panel)] border border-[var(--border-subtle)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-emerald)] transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(((prediction.months_recorded ?? 0) / (prediction.months_needed_for_ml ?? 6)) * 100)
                  )}%`,
                }}
              />
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {prediction.months_recorded ?? 0}/{prediction.months_needed_for_ml ?? 6}m
            </span>
          </div>
        </div>
      )}

      {prediction?.data_sufficiency_warning && (
        <div className="p-3 rounded-md border border-[var(--accent-amber)]/30 bg-[var(--accent-amber)]/10 text-[var(--accent-amber)] text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{prediction.data_sufficiency_warning}</span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="dtechel-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">
              {prediction?.target_label || prediction?.target_period || "—"}
            </p>
            <p
              className={`text-2xl font-semibold mt-1 ${
                totalPredProfit <= 0 ? "text-[var(--accent-rose)]" : "text-[var(--accent-emerald)]"
              }`}
            >
              {totalPredProfit <= 0 ? "-" : ""}$
              {Math.abs(totalPredProfit).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              {totalPredProfit <= 0 ? "Loss Projected" : "Profit Projected"}
            </p>
          </div>
          <TrendingUp
            className={`w-5 h-5 ${
              totalPredProfit <= 0 ? "text-[var(--accent-rose)]" : "text-[var(--accent-emerald)]"
            }`}
          />
        </div>
        <div className="dtechel-card p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-[var(--text-muted)]">Best Location</p>
            <p className="text-base font-semibold mt-1 truncate">
              {prediction?.best_location ? prediction.best_location.branch_name : "—"}
            </p>
            <p className="text-xs text-[var(--text-muted)] truncate">
              {prediction?.best_location
                ? `${prediction.best_location.branch_location} · ${prediction.best_location.avg_sell_through_pct}% demand`
                : ""}
            </p>
          </div>
          <Store className="w-5 h-5 text-[var(--accent-emerald)] shrink-0" />
        </div>
        <div className="dtechel-card p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-[var(--text-muted)]">Top Product for Location</p>
            <p className="text-base font-semibold mt-1 truncate">{topRec ? topRec.product_name : "—"}</p>
            <p className="text-xs text-[var(--text-muted)] truncate">
              {topRec ? `${topRec.branch_name} · ${topRec.location_fit}` : ""}
            </p>
          </div>
          <Package className="w-5 h-5 text-[var(--accent-ember)] shrink-0" />
        </div>
        <div className="dtechel-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Model R&sup2;</p>
            <p className="text-2xl font-semibold mt-1">
              {prediction?.metrics?.r2_score?.toFixed(3) ?? "—"}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">{branches.length} branches</p>
          </div>
          <BarChart3 className="w-5 h-5 text-[var(--text-muted)]" />
        </div>
      </div>

      {/* Filters */}
      <div className="dtechel-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            className="dtechel-input !pl-9"
            placeholder="Search branch, location, or product..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="dtechel-input !w-52"
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
        >
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} — {b.location}
            </option>
          ))}
        </select>
        <select
          className="dtechel-input !w-44"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          className="dtechel-input !w-36"
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value)}
        >
          <option value="">All Outcomes</option>
          <option value="PROFIT">PROFIT</option>
          <option value="LOSS">LOSS</option>
        </select>
        <input
          type="number"
          className="dtechel-input !w-24"
          placeholder="Year"
          value={targetYear}
          onChange={(e) => setTargetYear(e.target.value)}
        />
        <input
          type="number"
          min="1"
          max="12"
          className="dtechel-input !w-24"
          placeholder="Month"
          value={targetMonth}
          onChange={(e) => setTargetMonth(e.target.value)}
        />
        <button
          type="button"
          onClick={() => selectedBusinessId && loadForecast(selectedBusinessId)}
          className="px-3.5 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] text-sm font-medium cursor-pointer"
        >
          Apply
        </button>
      </div>

      {prediction && prediction.branch_summaries.length > 0 ? (
        <>
          {/* Narrative Insights */}
          {prediction.narrative_insights && prediction.narrative_insights.length > 0 && (
            <div className="dtechel-card p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Info className="w-4 h-4 text-[var(--accent-ember)]" />
                <span>Actionable Recommendations</span>
              </div>
              <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
                {prediction.narrative_insights.map((note, idx) => (
                  <li key={idx} className="leading-relaxed">
                    &bull; {note}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Recharts Revenue vs Expenses vs Profit */}
          <div className="dtechel-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">
                Projected Revenue, Expenses &amp; Profit by Branch ({prediction.target_label || prediction.target_period})
              </h2>
              <span className="text-xs text-[var(--text-muted)] font-mono">Profit = Revenue - Expenses</span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={prediction.branch_summaries}>
                  <defs>
                    <linearGradient id="fRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="fProf" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="branch_name" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                  <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-card)",
                      borderColor: "var(--border-strong)",
                      color: "var(--text-primary)",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Area type="monotone" dataKey="total_predicted_revenue" name="Revenue ($)" stroke="#3b82f6" strokeWidth={2} fill="url(#fRev)" />
                  <Area type="monotone" dataKey="total_predicted_expenses" name="Expenses ($)" stroke="#c94d12" strokeWidth={2} fillOpacity={0} />
                  <Area type="monotone" dataKey="total_predicted_profit" name="Net Profit ($)" stroke="#10b981" strokeWidth={2.5} fill="url(#fProf)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Switch Tabs: By Branch | By Product */}
          <div className="flex gap-1 border-b border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setActiveTab("branch")}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
                activeTab === "branch"
                  ? "border-[var(--accent-ember)] text-[var(--text-primary)]"
                  : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              By Branch ({prediction.branch_summaries.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("product")}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
                activeTab === "product"
                  ? "border-[var(--accent-ember)] text-[var(--text-primary)]"
                  : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              By Product ({filteredProducts.length})
            </button>
          </div>

          {activeTab === "branch" ? (
            <div className="dtechel-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-sm font-semibold">By Branch ({prediction.target_label || prediction.target_period})</h2>
              <span className="text-xs text-[var(--text-muted)] font-mono">{prediction.model_version}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm tabular-nums">
                <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Branch &amp; Location</th>
                    <th className="px-4 py-2.5 text-left font-medium">Outcome</th>
                    <th className="px-4 py-2.5 text-right font-medium">Forecast</th>
                    <th className="px-4 py-2.5 text-right font-medium">Sell-Through</th>
                    <th className="px-4 py-2.5 text-left font-medium">Best Product for Location</th>
                    <th className="px-4 py-2.5 text-left font-medium">Customer Behavior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {prediction.branch_summaries.map((b) => (
                    <tr key={b.branch_id} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-3">
                        <div className="font-medium">{b.branch_name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{b.branch_location}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                            b.branch_status === "LOSS"
                              ? "bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]"
                              : "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                          }`}
                        >
                          {b.branch_status}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-medium ${
                          b.branch_status === "LOSS"
                            ? "text-[var(--accent-rose)]"
                            : "text-[var(--accent-emerald)]"
                        }`}
                      >
                        ${b.total_predicted_profit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 text-right text-[var(--text-muted)]">
                        {b.avg_sell_through_pct}%
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-[var(--accent-ember)]/15 text-[var(--accent-ember)]">
                          {b.top_product_name}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                        {b.customer_behavior_note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          ) : (
            <div className="dtechel-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
                <h2 className="text-sm font-semibold">By Product</h2>
                <span className="text-xs text-[var(--text-muted)]">{filteredProducts.length}</span>
              </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm tabular-nums">
                <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                    <th className="px-4 py-2.5 text-left font-medium">Product</th>
                    <th className="px-4 py-2.5 text-left font-medium">Outcome</th>
                    <th className="px-4 py-2.5 text-right font-medium">Forecast</th>
                    <th className="px-4 py-2.5 text-right font-medium">Sell-Through</th>
                    <th className="px-4 py-2.5 text-left font-medium">Recommendation</th>
                    <th className="px-4 py-2.5 text-right font-medium">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {pagedProducts.map((p, idx) => (
                    <tr key={`${p.branch_id}-${p.product_id}-${idx}`} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{p.branch_name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{p.branch_location}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="text-[var(--text-secondary)]">{p.product_name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{p.category}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                            p.outcome_status === "LOSS"
                              ? "bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]"
                              : "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                          }`}
                        >
                          {p.outcome_status}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-medium ${
                          p.outcome_status === "LOSS"
                            ? "text-[var(--accent-rose)]"
                            : "text-[var(--accent-emerald)]"
                        }`}
                      >
                        ${p.predicted_profit.toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">{p.sell_through_pct}%</td>
                      <td className="px-4 py-2.5">
                        <div className="text-xs font-medium">{p.action_recommendation}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{p.location_fit}</div>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs">{p.investment_score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination totalItems={filteredProducts.length} currentPage={page} onPageChange={setPage} />
            </div>
          )}
        </>
      ) : (
        <div className="dtechel-card p-8 text-center text-sm text-[var(--text-muted)]">
          No forecast available. Add transactions and retrain.
        </div>
      )}
    </div>
  );
}
