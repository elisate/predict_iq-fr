import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Calendar,
  DollarSign,
  FileSpreadsheet,
  Package,
  Store,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  api,
  type Business,
  type IntelligenceResponse,
  type PredictionResponse,
} from "../../api";
import { CHART_PALETTE, MONTH_NAMES } from "../../constants/dates";
import { BIExportModal } from "../BIExportModal";
import { StatusAlert } from "../StatusAlert";
import { BusinessHeaderBar } from "./BusinessHeaderBar";

interface DashboardOverviewPageProps {
  businesses: Business[];
  selectedBusinessId: number | null;
}

const CHART_COLORS = CHART_PALETTE;

export function DashboardOverviewPage({
  businesses,
  selectedBusinessId,
}: DashboardOverviewPageProps) {
  const navigate = useNavigate();
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [intel, setIntel] = useState<IntelligenceResponse | null>(null);
  const [horizon, setHorizon] = useState<"monthly" | "weekly">("monthly");
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [activeBranchId, setActiveBranchId] = useState<number | null>(null);
  const [biModalOpen, setBiModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedBusinessId) return;
    setLoading(true);
    setError(null);
    const yVal = selectedYear ? Number(selectedYear) : undefined;
    const mVal = selectedMonth ? Number(selectedMonth) : undefined;
    Promise.all([
      api.getPredictions({ business_id: selectedBusinessId, horizon, year: yVal, month: mVal }),
      api.getIntelligence(selectedBusinessId, yVal, mVal),
    ])
      .then(([predRes, intelRes]) => {
        setPrediction(predRes);
        setIntel(intelRes);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [selectedBusinessId, horizon, selectedYear, selectedMonth]);

  const branchChartData = useMemo(() => {
    return (prediction?.branch_summaries ?? []).map((b) => ({
      branch_id: b.branch_id,
      name: b.branch_name.replace(" Branch", ""),
      revenue: b.total_predicted_revenue,
      expenses: b.total_predicted_expenses,
      profit: b.total_predicted_profit,
      margin: b.profit_margin_pct,
    }));
  }, [prediction]);

  const categoryMixData = useMemo(() => {
    const map = new Map<string, number>();
    (prediction?.predictions ?? []).forEach((p) => {
      if (activeBranchId && p.branch_id !== activeBranchId) return;
      map.set(p.category, (map.get(p.category) || 0) + Math.max(0, p.predicted_profit));
    });
    return Array.from(map.entries()).map(([name, value]) => ({
      name,
      value: Math.round(value),
    }));
  }, [prediction, activeBranchId]);

  const rankingChartData = useMemo(() => {
    return (intel?.branch_rankings ?? []).map((b) => ({
      branch_id: b.branch_id,
      name: b.branch_name.replace(" Branch", ""),
      netProfit: b.net_profit,
      margin: b.profit_margin_pct,
    }));
  }, [intel]);

  const totalProfit =
    prediction?.branch_summaries.reduce((acc, b) => acc + b.total_predicted_profit, 0) ?? 0;
  const totalRevenue =
    prediction?.branch_summaries.reduce((acc, b) => acc + b.total_predicted_revenue, 0) ?? 0;
  const topProduct = prediction?.predictions?.[0] ?? null;

  return (
    <div className="space-y-6">
      <BusinessHeaderBar
        businesses={businesses}
        selectedBusinessId={selectedBusinessId}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[var(--text-muted)]" />
              <select
                className="dtechel-input !w-28 !py-1.5 text-xs"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                aria-label="Filter year"
              >
                <option value="">All Years</option>
                {(intel?.available_years ?? []).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <select
                className="dtechel-input !w-28 !py-1.5 text-xs"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                aria-label="Filter month"
              >
                <option value="">All Months</option>
                {MONTH_NAMES.map((mName, idx) => (
                  <option key={mName} value={idx + 1}>
                    {mName}
                  </option>
                ))}
              </select>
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

            <button
              type="button"
              onClick={() => setBiModalOpen(true)}
              className="px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--accent-ember)]" />
              <span>Power BI / Looker</span>
            </button>
          </div>
        }
      />

      <StatusAlert error={error} />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="dtechel-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">
              Projected Profit ({prediction?.target_label || "—"})
            </p>
            <p
              className={`text-2xl font-semibold mt-1.5 ${
                totalProfit <= 0 ? "text-[var(--accent-rose)]" : "text-[var(--accent-emerald)]"
              }`}
            >
              ${totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              {totalProfit <= 0 ? "Loss warning" : "Positive margin projected"}
            </p>
          </div>
          <div className="p-2 rounded-md bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>

        <div className="dtechel-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Projected Revenue</p>
            <p className="text-2xl font-semibold mt-1.5">
              ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              Across {prediction?.branch_summaries.length ?? 0} active branches
            </p>
          </div>
          <div className="p-2 rounded-md bg-[#3b82f6]/15 text-[#3b82f6]">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>

        <div className="dtechel-card p-5 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-[var(--text-muted)]">Top Performing Branch</p>
            <p className="text-base font-semibold mt-1.5 truncate">
              {prediction?.best_location ? prediction.best_location.branch_name : "—"}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1 truncate">
              {prediction?.best_location
                ? `${prediction.best_location.branch_location} · ${prediction.best_location.profit_margin_pct}% margin`
                : ""}
            </p>
          </div>
          <div className="p-2 rounded-md bg-[var(--accent-ember)]/15 text-[var(--accent-ember)] shrink-0">
            <Store className="w-4 h-4" />
          </div>
        </div>

        <div className="dtechel-card p-5 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-[var(--text-muted)]">Best Product to Stock</p>
            <p className="text-base font-semibold mt-1.5 truncate">
              {topProduct ? topProduct.product_name : "—"}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-1 truncate">
              {topProduct ? `${topProduct.branch_name} · ${topProduct.sell_through_pct}% sell-through` : ""}
            </p>
          </div>
          <div className="p-2 rounded-md bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] shrink-0">
            <Package className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Smooth Multi-Series AreaChart + Category Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 dtechel-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold">Revenue vs. Expenses &amp; Net Profit Curve</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Financial projection across active branches
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                Loading chart...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={branchChartData}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c94d12" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#c94d12" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="name" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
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
                  <Area type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#3b82f6" strokeWidth={2} fill="url(#revGrad)" />
                  <Area type="monotone" dataKey="expenses" name="Expenses ($)" stroke="#c94d12" strokeWidth={2} fill="url(#expGrad)" />
                  <Area type="monotone" dataKey="profit" name="Net Profit ($)" stroke="#10b981" strokeWidth={2.5} fill="url(#profGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Mix Donut */}
        <div className="dtechel-card p-5 flex flex-col">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Profit Mix by Category</h2>
              <p className="text-xs text-[var(--text-muted)]">
                {activeBranchId ? "Filtered by branch" : "All branches"}
              </p>
            </div>
            {activeBranchId && (
              <button
                type="button"
                onClick={() => setActiveBranchId(null)}
                className="text-xs text-[var(--accent-ember)] hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
          <div className="h-56 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryMixData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {categoryMixData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)] text-xs">
            {categoryMixData.map((c, idx) => (
              <div key={c.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  <span className="text-[var(--text-secondary)]">{c.name}</span>
                </div>
                <span className="font-mono font-medium">${c.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Horizontal Branch Ranking + Quick Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 dtechel-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Branch Net Profit Ranking</h2>
              <p className="text-xs text-[var(--text-muted)]">Click a branch bar to filter Category Mix</p>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rankingChartData}
                layout="vertical"
                margin={{ left: 16, right: 16 }}
                onClick={(state) => {
                  const idx = state?.activeTooltipIndex;
                  if (typeof idx === "number" && rankingChartData[idx]) {
                    const clickedId = rankingChartData[idx].branch_id;
                    setActiveBranchId((prev) => (prev === clickedId ? null : clickedId));
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                <XAxis type="number" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={90} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="netProfit" name="Net Profit ($)" fill="#c94d12" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dtechel-card p-5 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-sm font-semibold mb-1">Workspace Shortcuts</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Open detailed forecasts, branch rankings, or transaction entry.
            </p>
          </div>
          <div className="space-y-2">
            {[
              { label: "Monthly & Weekly Forecast", to: "/forecast" },
              { label: "Branch & Customer Insights", to: "/intelligence" },
              { label: "Record Daily Transactions", to: "/transactions" },
              { label: "Model Validation Metrics", to: "/models" },
            ].map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className="w-full px-3.5 py-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-panel)] hover:border-[var(--accent-ember)] transition flex items-center justify-between text-xs font-medium cursor-pointer"
              >
                <span>{item.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--accent-ember)]" />
              </button>
            ))}
          </div>
        </div>
      </div>
      <BIExportModal
        open={biModalOpen}
        onClose={() => setBiModalOpen(false)}
        businessId={selectedBusinessId}
        year={selectedYear ? Number(selectedYear) : undefined}
        month={selectedMonth ? Number(selectedMonth) : undefined}
      />
    </div>
  );
}
