import { useEffect, useMemo, useState } from "react";
import { Building2, Calendar, DollarSign, FileSpreadsheet, GitBranch, Search } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, type AdminOverview } from "../../api";
import { MONTH_NAMES } from "../../constants/dates";
import { BIExportModal } from "../BIExportModal";
import { StatusAlert } from "../StatusAlert";

export function AdminOverviewPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [search, setSearch] = useState("");
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [biModalOpen, setBiModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getAdminOverview({
        year: selectedYear ? Number(selectedYear) : undefined,
        month: selectedMonth ? Number(selectedMonth) : undefined,
      })
      .then(setOverview)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [selectedYear, selectedMonth]);

  const filteredBusinesses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (overview?.businesses ?? []).filter(
      (b) =>
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.industry.toLowerCase().includes(q)
    );
  }, [overview, search]);

  const businessVolumeData = useMemo(() => {
    return (overview?.businesses ?? []).map((b) => ({
      name: b.code,
      records: b.records_count,
      branches: b.branches_count,
      products: b.products_count,
    }));
  }, [overview]);

  const modelPerfData = useMemo(() => {
    return (overview?.recent_model_runs ?? [])
      .slice(0, 8)
      .reverse()
      .map((r) => ({
        label: `${r.business_name?.split(" ")[0] || "Biz"} ${r.model_version}`,
        r2Pct: Math.round(r.profit_r2 * 100),
        accPct: Math.round(r.invest_accuracy * 100),
        f1Pct: Math.round(r.invest_f1 * 100),
      }));
  }, [overview]);

  if (loading && !overview) {
    return <div className="text-sm text-[var(--text-muted)] py-12 text-center">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Calendar className="w-4 h-4 text-[var(--text-muted)]" />
          <select
            className="dtechel-input !w-28 !py-1.5 text-xs"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label="Filter year"
          >
            <option value="">All Years</option>
            {(overview?.available_years ?? []).map((y) => (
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

        <button
          type="button"
          onClick={() => setBiModalOpen(true)}
          className="px-3.5 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--accent-ember)]" />
          <span>Power BI / Looker</span>
        </button>
      </div>

      <StatusAlert error={error} />

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="dtechel-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Businesses</p>
            <p className="text-2xl font-semibold mt-1">{overview?.total_businesses ?? 0}</p>
          </div>
          <div className="p-2 rounded-md bg-[var(--accent-ember)]/15 text-[var(--accent-ember)]">
            <Building2 className="w-4 h-4" />
          </div>
        </div>
        <div className="dtechel-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Branches</p>
            <p className="text-2xl font-semibold mt-1">{overview?.total_branches ?? 0}</p>
          </div>
          <div className="p-2 rounded-md bg-[#3b82f6]/15 text-[#3b82f6]">
            <GitBranch className="w-4 h-4" />
          </div>
        </div>
        <div className="dtechel-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">PostgreSQL Records</p>
            <p className="text-2xl font-semibold mt-1">{overview?.total_records ?? 0}</p>
          </div>
          <div className="p-2 rounded-md bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
        </div>
        <div className="dtechel-card p-5 flex items-start justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Total Recorded Profit</p>
            <p className="text-2xl font-semibold text-[var(--accent-emerald)] mt-1">
              ${(overview?.total_profit ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
          </div>
          <div className="p-2 rounded-md bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Admin Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="dtechel-card p-5">
          <h2 className="text-sm font-semibold mb-1">Database Records by Business</h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">Historical volume stored per business</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={businessVolumeData} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                <XAxis type="number" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={85} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="records" name="Records" fill="#c94d12" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dtechel-card p-5">
          <h2 className="text-sm font-semibold mb-1">Model Accuracy &amp; R&sup2; Trend (%)</h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">Recent training runs across businesses</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={modelPerfData}>
                <defs>
                  <linearGradient id="admR2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="admAcc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c94d12" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#c94d12" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="label" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area type="monotone" dataKey="r2Pct" name="Profit R² (%)" stroke="#10b981" strokeWidth={2} fill="url(#admR2)" />
                <Area type="monotone" dataKey="accPct" name="Accuracy (%)" stroke="#c94d12" strokeWidth={2} fill="url(#admAcc)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filter & Table */}
      <div className="dtechel-card p-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            className="dtechel-input !pl-9"
            placeholder="Filter businesses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="dtechel-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">Registered Businesses</h2>
          <span className="text-xs text-[var(--text-muted)]">{filteredBusinesses.length}</span>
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
              {filteredBusinesses.map((b) => (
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
      <BIExportModal
        open={biModalOpen}
        onClose={() => setBiModalOpen(false)}
        year={selectedYear ? Number(selectedYear) : undefined}
        month={selectedMonth ? Number(selectedMonth) : undefined}
      />
    </div>
  );
}
