import { useEffect, useMemo, useState } from "react";
import { Download, FileSpreadsheet, Filter } from "lucide-react";
import {
  api,
  type Branch,
  type Business,
  type BusinessRecord,
  type ExpenseRecord,
} from "../../api";
import { BIExportModal } from "../BIExportModal";
import { BusinessHeaderBar } from "./BusinessHeaderBar";

interface ReportsPageProps {
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness: (id: number) => void;
}

export function ReportsPage({
  businesses,
  selectedBusinessId,
  onChangeBusiness,
}: ReportsPageProps) {
  const [records, setRecords] = useState<BusinessRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [yearFilter, setYearFilter] = useState<string>("");
  const [monthFilter, setMonthFilter] = useState<string>("");
  const [branchFilter, setBranchFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [exportOpen, setExportOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedBusinessId) return;
    setError(null);
    Promise.all([
      api.getRecords({ business_id: selectedBusinessId, limit: 2500 }),
      api.getExpenses({ business_id: selectedBusinessId }),
      api.getBranches(selectedBusinessId),
    ])
      .then(([rRes, eRes, bRes]) => {
        setRecords(rRes.records);
        setExpenses(eRes.expenses);
        setBranches(bRes.branches);
      })
      .catch((err) => setError((err as Error).message));
  }, [selectedBusinessId]);

  const years = useMemo(
    () => Array.from(new Set(records.map((r) => r.year))).sort((a, b) => b - a),
    [records]
  );
  const categories = useMemo(
    () => Array.from(new Set(records.map((r) => r.product_category))).sort(),
    [records]
  );

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (yearFilter && r.year !== Number(yearFilter)) return false;
      if (monthFilter && r.month !== Number(monthFilter)) return false;
      if (branchFilter && r.branch !== Number(branchFilter)) return false;
      if (categoryFilter && r.product_category !== categoryFilter) return false;
      return true;
    });
  }, [records, yearFilter, monthFilter, branchFilter, categoryFilter]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      if (yearFilter && e.year !== Number(yearFilter)) return false;
      if (monthFilter && e.month !== Number(monthFilter)) return false;
      if (branchFilter && e.branch !== Number(branchFilter)) return false;
      return true;
    });
  }, [expenses, yearFilter, monthFilter, branchFilter]);

  const totals = useMemo(() => {
    const revenue = filteredRecords.reduce((s, r) => s + Number(r.revenue || 0), 0);
    const cogsAndDirect = filteredRecords.reduce((s, r) => s + Number(r.cost || 0), 0);
    const overhead = filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const otherIncome = filteredExpenses.reduce((s, e) => s + Number(e.other_income || 0), 0);
    const netProfit = revenue + otherIncome - (cogsAndDirect + overhead);
    const unitsSold = filteredRecords.reduce((s, r) => s + Number(r.units_sold || 0), 0);
    const returning = filteredRecords.filter((r) => r.is_returning_customer).length;
    const marginPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;
    const returningPct = filteredRecords.length > 0 ? (returning / filteredRecords.length) * 100 : 0;
    return { revenue, cogsAndDirect, overhead, otherIncome, netProfit, unitsSold, marginPct, returningPct };
  }, [filteredRecords, filteredExpenses]);

  const branchReport = useMemo(() => {
    const map = new Map<
      number,
      { branch_name: string; location: string; units: number; revenue: number; cost: number; profit: number }
    >();
    for (const r of filteredRecords) {
      const cur = map.get(r.branch) || {
        branch_name: r.branch_name,
        location: r.branch_location,
        units: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
      };
      cur.units += r.units_sold;
      cur.revenue += Number(r.revenue || 0);
      cur.cost += Number(r.cost || 0);
      cur.profit += Number(r.profit || 0);
      map.set(r.branch, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.profit - a.profit);
  }, [filteredRecords]);

  const productReport = useMemo(() => {
    const map = new Map<
      number,
      { product_name: string; category: string; units: number; revenue: number; cost: number; profit: number }
    >();
    for (const r of filteredRecords) {
      const cur = map.get(r.product) || {
        product_name: r.product_name,
        category: r.product_category,
        units: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
      };
      cur.units += r.units_sold;
      cur.revenue += Number(r.revenue || 0);
      cur.cost += Number(r.cost || 0);
      cur.profit += Number(r.profit || 0);
      map.set(r.product, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.profit - a.profit);
  }, [filteredRecords]);

  return (
    <div className="space-y-6">
      <BusinessHeaderBar
        businesses={businesses}
        selectedBusinessId={selectedBusinessId}
        onChangeBusiness={onChangeBusiness}
        actions={
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="btn-ember text-xs inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report (PDF / BI)</span>
          </button>
        }
      />

      {error && (
        <div className="p-3 rounded-md border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)] text-sm">
          {error}
        </div>
      )}

      {/* Historical Filters */}
      <div className="dtechel-card p-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
          <Filter className="w-3.5 h-3.5" />
          <span>Historical Filters:</span>
        </div>
        <select className="dtechel-input !w-32" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
          <option value="">All Years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select className="dtechel-input !w-36" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
          <option value="">All Months</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>
              Month {m}
            </option>
          ))}
        </select>
        <select className="dtechel-input !w-44" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select className="dtechel-input !w-44" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Normal Mathematical Analytics KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="dtechel-card p-4">
          <p className="text-xs text-[var(--text-muted)]">Gross Revenue (Actual)</p>
          <p className="text-2xl font-semibold mt-1">${totals.revenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">{totals.unitsSold.toLocaleString()} units sold</p>
        </div>
        <div className="dtechel-card p-4">
          <p className="text-xs text-[var(--text-muted)]">Total Cost &amp; Overhead</p>
          <p className="text-2xl font-semibold mt-1">
            ${(totals.cogsAndDirect + totals.overhead).toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            OpEx Ledger: ${totals.overhead.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </p>
        </div>
        <div className="dtechel-card p-4">
          <p className="text-xs text-[var(--text-muted)]">Net Profit (Revenue − Costs)</p>
          <p
            className={`text-2xl font-semibold mt-1 ${
              totals.netProfit >= 0 ? "text-[var(--accent-emerald)]" : "text-[var(--accent-rose)]"
            }`}
          >
            ${totals.netProfit.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">Margin: {totals.marginPct.toFixed(1)}%</p>
        </div>
        <div className="dtechel-card p-4">
          <p className="text-xs text-[var(--text-muted)]">Returning Customers</p>
          <p className="text-2xl font-semibold mt-1 text-[var(--accent-ember)]">{totals.returningPct.toFixed(1)}%</p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1">{filteredRecords.length} transactions</p>
        </div>
      </div>

      {/* Historical Branch & Product Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="dtechel-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[var(--accent-ember)]" />
              <h2 className="text-sm font-semibold">Branch Financial Report</h2>
            </div>
            <span className="text-xs text-[var(--text-muted)]">{branchReport.length} branches</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm tabular-nums">
              <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                  <th className="px-4 py-2.5 text-right font-medium">Units</th>
                  <th className="px-4 py-2.5 text-right font-medium">Revenue</th>
                  <th className="px-4 py-2.5 text-right font-medium">Net Profit</th>
                  <th className="px-4 py-2.5 text-right font-medium">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {branchReport.map((b) => {
                  const margin = b.revenue > 0 ? (b.profit / b.revenue) * 100 : 0;
                  return (
                    <tr key={b.branch_name} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{b.branch_name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{b.location}</div>
                      </td>
                      <td className="px-4 py-2.5 text-right">{b.units.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right">${b.revenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                      <td className={`px-4 py-2.5 text-right font-medium ${b.profit >= 0 ? "text-[var(--accent-emerald)]" : "text-[var(--accent-rose)]"}`}>
                        ${b.profit.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-2.5 text-right">{margin.toFixed(1)}%</td>
                    </tr>
                  );
                })}
                {branchReport.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                      No records match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dtechel-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[var(--accent-emerald)]" />
              <h2 className="text-sm font-semibold">Product Profitability Report</h2>
            </div>
            <span className="text-xs text-[var(--text-muted)]">{productReport.length} products</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm tabular-nums">
              <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Product</th>
                  <th className="px-4 py-2.5 text-right font-medium">Units</th>
                  <th className="px-4 py-2.5 text-right font-medium">Revenue</th>
                  <th className="px-4 py-2.5 text-right font-medium">Net Profit</th>
                  <th className="px-4 py-2.5 text-right font-medium">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {productReport.slice(0, 20).map((p) => {
                  const margin = p.revenue > 0 ? (p.profit / p.revenue) * 100 : 0;
                  return (
                    <tr key={p.product_name} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{p.product_name}</div>
                        <div className="text-xs text-[var(--text-muted)]">{p.category}</div>
                      </td>
                      <td className="px-4 py-2.5 text-right">{p.units.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right">${p.revenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                      <td className={`px-4 py-2.5 text-right font-medium ${p.profit >= 0 ? "text-[var(--accent-emerald)]" : "text-[var(--accent-rose)]"}`}>
                        ${p.profit.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-2.5 text-right">{margin.toFixed(1)}%</td>
                    </tr>
                  );
                })}
                {productReport.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                      No records match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <BIExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        businessId={selectedBusinessId}
        year={yearFilter ? Number(yearFilter) : undefined}
        month={monthFilter ? Number(monthFilter) : undefined}
      />
    </div>
  );
}
