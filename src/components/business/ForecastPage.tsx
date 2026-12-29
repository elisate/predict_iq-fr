import { useEffect, useMemo, useState } from "react";
import { BarChart3, Package, Search, Store, TrendingUp } from "lucide-react";
import {
  api,
  type Branch,
  type Business,
  type PredictionResponse,
} from "../../api";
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
  const [search, setSearch] = useState<string>("");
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
  }, [selectedBusinessId, branchFilter]);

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
  }, [prediction, categoryFilter, search]);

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

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="dtechel-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Profit ({prediction?.target_period ?? "—"})</p>
            <p className="text-2xl font-semibold text-[var(--accent-emerald)] mt-1">
              ${totalPredProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <TrendingUp className="w-5 h-5 text-[var(--accent-emerald)]" />
        </div>
        <div className="dtechel-card p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-[var(--text-muted)]">Top Product</p>
            <p className="text-base font-semibold mt-1 truncate">{topRec ? topRec.product_name : "—"}</p>
            <p className="text-xs text-[var(--text-muted)] truncate">{topRec ? topRec.branch_name : ""}</p>
          </div>
          <Package className="w-5 h-5 text-[var(--accent-ember)] shrink-0" />
        </div>
        <div className="dtechel-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Branches</p>
            <p className="text-2xl font-semibold mt-1">{branches.length}</p>
          </div>
          <Store className="w-5 h-5 text-[var(--text-muted)]" />
        </div>
        <div className="dtechel-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Model R&sup2;</p>
            <p className="text-2xl font-semibold mt-1">
              {prediction?.metrics?.r2_score?.toFixed(3) ?? "—"}
            </p>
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
          <div className="dtechel-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-sm font-semibold">By Branch ({prediction.target_period})</h2>
              <span className="text-xs text-[var(--text-muted)] font-mono">{prediction.model_version}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm tabular-nums">
                <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                    <th className="px-4 py-2.5 text-left font-medium">Location</th>
                    <th className="px-4 py-2.5 text-right font-medium">Profit</th>
                    <th className="px-4 py-2.5 text-right font-medium">Budget</th>
                    <th className="px-4 py-2.5 text-right font-medium">ROI</th>
                    <th className="px-4 py-2.5 text-left font-medium">Top Product</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {prediction.branch_summaries.map((b) => (
                    <tr key={b.branch_id} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-3 font-medium">{b.branch_name}</td>
                      <td className="px-4 py-3 text-[var(--text-muted)]">{b.branch_location}</td>
                      <td className="px-4 py-3 text-right font-medium text-[var(--accent-emerald)]">
                        ${b.total_predicted_profit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 text-right text-[var(--text-secondary)]">
                        ${b.total_recommended_investment.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 text-right text-[var(--text-muted)]">{b.branch_expected_roi_pct}%</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-[var(--accent-ember)]/15 text-[var(--accent-ember)]">
                          {b.top_product_name}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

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
                    <th className="px-4 py-2.5 text-left font-medium">Category</th>
                    <th className="px-4 py-2.5 text-right font-medium">Prior</th>
                    <th className="px-4 py-2.5 text-right font-medium">Forecast</th>
                    <th className="px-4 py-2.5 text-right font-medium">ROI</th>
                    <th className="px-4 py-2.5 text-right font-medium">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredProducts.slice(0, 40).map((p, idx) => (
                    <tr key={`${p.branch_id}-${p.product_id}-${idx}`} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{p.branch_name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{p.branch_location}</div>
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">{p.product_name}</td>
                      <td className="px-4 py-2.5 text-xs text-[var(--text-muted)]">{p.category}</td>
                      <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">${p.last_month_profit.toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-right font-medium text-[var(--accent-emerald)]">
                        ${p.predicted_profit.toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">{p.expected_roi_pct}%</td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs">{p.investment_score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="dtechel-card p-8 text-center text-sm text-[var(--text-muted)]">
          No forecast available. Add transactions and retrain.
        </div>
      )}
    </div>
  );
}
