import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Plus, Search, Trash2, Users } from "lucide-react";
import {
  api,
  type Branch,
  type Business,
  type ExpenseRecord,
  type IntelligenceResponse,
} from "../../api";
import { Modal } from "../Modal";
import { PAGE_SIZE, Pagination } from "../Pagination";
import { BusinessHeaderBar } from "./BusinessHeaderBar";

interface IntelligencePageProps {
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness: (id: number) => void;
}

type IntelTab = "branches" | "customers" | "expenses" | "anomalies";

export function IntelligencePage({
  businesses,
  selectedBusinessId,
  onChangeBusiness,
}: IntelligencePageProps) {
  const [tab, setTab] = useState<IntelTab>("branches");
  const [intel, setIntel] = useState<IntelligenceResponse | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [expSearch, setExpSearch] = useState("");
  const [expCatFilter, setExpCatFilter] = useState("");
  const [expPage, setExpPage] = useState(1);

  const [expModal, setExpModal] = useState(false);
  const [deletingExp, setDeletingExp] = useState<ExpenseRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [expForm, setExpForm] = useState({
    branch: "",
    expense_date: new Date().toISOString().slice(0, 10),
    category: "Rent",
    amount: "",
    notes: "",
  });

  async function loadAll(bizId: number) {
    setError(null);
    try {
      const [intelRes, brRes, expRes] = await Promise.all([
        api.getIntelligence(bizId),
        api.getBranches(bizId),
        api.getExpenses({ business_id: bizId }),
      ]);
      setIntel(intelRes);
      setBranches(brRes.branches);
      setExpenses(expRes.expenses);
      if (brRes.branches.length > 0 && !expForm.branch) {
        setExpForm((f) => ({ ...f, branch: String(brRes.branches[0].id) }));
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    if (selectedBusinessId) {
      setExpPage(1);
      loadAll(selectedBusinessId);
    }
  }, [selectedBusinessId]);

  const filteredExpenses = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return expenses.filter((e) => {
      if (expCatFilter && e.category !== expCatFilter) return false;
      if (q && !e.branch_name.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q) && !e.expense_date.includes(q)) {
        return false;
      }
      return true;
    });
  }, [expenses, expCatFilter, expSearch]);

  useEffect(() => {
    setExpPage(1);
  }, [expCatFilter, expSearch]);

  const pagedExpenses = filteredExpenses.slice((expPage - 1) * PAGE_SIZE, expPage * PAGE_SIZE);

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.createExpense({
        business: selectedBusinessId,
        branch: Number(expForm.branch),
        expense_date: expForm.expense_date,
        category: expForm.category,
        amount: Number(expForm.amount),
        notes: expForm.notes,
      });
      setMessage("Expense recorded.");
      setExpForm((f) => ({ ...f, amount: "", notes: "" }));
      setExpModal(false);
      await loadAll(selectedBusinessId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteExpense() {
    if (!deletingExp || !selectedBusinessId) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteExpense(deletingExp.id);
      setMessage("Expense deleted.");
      setDeletingExp(null);
      await loadAll(selectedBusinessId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <BusinessHeaderBar
        businesses={businesses}
        selectedBusinessId={selectedBusinessId}
        onChangeBusiness={onChangeBusiness}
        actions={
          tab === "expenses" ? (
            <button onClick={() => setExpModal(true)} className="btn-ember flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Add Expense</span>
            </button>
          ) : undefined
        }
      />

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)]">
        {(
          [
            ["branches", "Branch Ranking"],
            ["customers", "Customer Segments"],
            ["expenses", `Expenses (${expenses.length})`],
            ["anomalies", `Anomalies (${intel?.anomalies.length ?? 0})`],
          ] as [IntelTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
              tab === key
                ? "border-[var(--accent-ember)] text-[var(--text-primary)]"
                : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            {label}
          </button>
        ))}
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

      {/* TAB 1: BRANCH RANKING */}
      {tab === "branches" && (
        <div className="dtechel-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-semibold">Multi-Indicator Branch Performance</h2>
            <span className="text-xs text-[var(--text-muted)]">Ranked by Net Profit &amp; Margin</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm tabular-nums">
              <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                  <th className="px-4 py-2.5 text-right font-medium">Revenue</th>
                  <th className="px-4 py-2.5 text-right font-medium">Expenses</th>
                  <th className="px-4 py-2.5 text-right font-medium">Net Profit</th>
                  <th className="px-4 py-2.5 text-right font-medium">Margin</th>
                  <th className="px-4 py-2.5 text-right font-medium">Growth</th>
                  <th className="px-4 py-2.5 text-right font-medium">Retention</th>
                  <th className="px-4 py-2.5 text-right font-medium">Turnover</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {intel?.branch_rankings.map((b) => (
                  <tr key={b.branch_id} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-4 py-3">
                      <div className="font-medium">{b.branch_name}</div>
                      <div className="text-xs text-[var(--text-muted)]">{b.branch_location}</div>
                    </td>
                    <td className="px-4 py-3 text-right">${b.total_revenue.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right text-[var(--text-muted)]">${b.total_expenses.toLocaleString()}</td>
                    <td
                      className={`px-4 py-3 text-right font-medium ${
                        b.net_profit <= 0 ? "text-[var(--accent-rose)]" : "text-[var(--accent-emerald)]"
                      }`}
                    >
                      ${b.net_profit.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">{b.profit_margin_pct}%</td>
                    <td
                      className={`px-4 py-3 text-right ${
                        b.sales_growth_pct >= 0 ? "text-[var(--accent-emerald)]" : "text-[var(--accent-rose)]"
                      }`}
                    >
                      {b.sales_growth_pct >= 0 ? "+" : ""}
                      {b.sales_growth_pct}%
                    </td>
                    <td className="px-4 py-3 text-right">{b.customer_retention_pct}%</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">{b.inventory_turnover}x</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOMER SEGMENTS (K-MEANS) */}
      {tab === "customers" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 tabular-nums">
            {intel?.customer_segments.map((seg) => (
              <div key={seg.segment} className="dtechel-card p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{seg.segment}</span>
                  <Users className="w-4 h-4 text-[var(--accent-ember)]" />
                </div>
                <div className="text-2xl font-semibold text-[var(--accent-emerald)]">
                  ${seg.avg_spend.toLocaleString()} <span className="text-xs font-normal text-[var(--text-muted)]">/ avg</span>
                </div>
                <div className="text-xs text-[var(--text-muted)] flex justify-between pt-2 border-t border-[var(--border-subtle)]">
                  <span>{seg.transactions} entries</span>
                  <span>{seg.avg_units} units/avg</span>
                  <span>{seg.retention_pct}% returning</span>
                </div>
              </div>
            ))}
          </div>

          <div className="dtechel-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)]">
              <h2 className="text-sm font-semibold">Location Buying Patterns</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm tabular-nums">
                <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                    <th className="px-4 py-2.5 text-left font-medium">Preferred Category</th>
                    <th className="px-4 py-2.5 text-left font-medium">Primary Channel</th>
                    <th className="px-4 py-2.5 text-left font-medium">Primary Payment</th>
                    <th className="px-4 py-2.5 text-right font-medium">Returning %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {intel?.channel_preferences.map((cp) => (
                    <tr key={cp.branch_name} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-medium">{cp.branch_name}</td>
                      <td className="px-4 py-2.5 text-[var(--accent-ember)]">{cp.preferred_category}</td>
                      <td className="px-4 py-2.5">{cp.primary_channel}</td>
                      <td className="px-4 py-2.5 text-[var(--text-muted)]">{cp.primary_payment}</td>
                      <td className="px-4 py-2.5 text-right">{cp.returning_pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: OPERATIONAL EXPENSES */}
      {tab === "expenses" && (
        <div className="space-y-4">
          <div className="dtechel-card p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
              <input
                className="dtechel-input !pl-9"
                placeholder="Search branch, category, or date..."
                value={expSearch}
                onChange={(e) => setExpSearch(e.target.value)}
              />
            </div>
            <select
              className="dtechel-input !w-44"
              value={expCatFilter}
              onChange={(e) => setExpCatFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="Rent">Rent</option>
              <option value="Salaries">Salaries</option>
              <option value="Transport">Transport</option>
              <option value="Utilities">Utilities</option>
              <option value="Marketing">Marketing</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="dtechel-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-sm font-semibold">Operational Expenses</h2>
              <span className="text-xs text-[var(--text-muted)]">{filteredExpenses.length}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm tabular-nums">
                <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Date</th>
                    <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                    <th className="px-4 py-2.5 text-left font-medium">Category</th>
                    <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                    <th className="px-4 py-2.5 text-left font-medium">Notes</th>
                    <th className="px-4 py-2.5 text-right font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {pagedExpenses.map((e) => (
                    <tr key={e.id} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 text-[var(--text-muted)] whitespace-nowrap">{e.expense_date}</td>
                      <td className="px-4 py-2.5 font-medium">{e.branch_name}</td>
                      <td className="px-4 py-2.5">{e.category}</td>
                      <td className="px-4 py-2.5 text-right font-medium text-[var(--accent-amber)]">
                        ${Number(e.amount).toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--text-muted)]">{e.notes || "—"}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => setDeletingExp(e)}
                          className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination totalItems={filteredExpenses.length} currentPage={expPage} onPageChange={setExpPage} />
          </div>
        </div>
      )}

      {/* TAB 4: ANOMALIES (ISOLATION FOREST) */}
      {tab === "anomalies" && (
        <div className="dtechel-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--accent-amber)]" />
              <span>Detected Anomalies (Isolation Forest)</span>
            </h2>
            <span className="text-xs text-[var(--text-muted)]">{intel?.anomalies.length ?? 0}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm tabular-nums">
              <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Period</th>
                  <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                  <th className="px-4 py-2.5 text-left font-medium">Product</th>
                  <th className="px-4 py-2.5 text-right font-medium">Revenue</th>
                  <th className="px-4 py-2.5 text-right font-medium">Cost</th>
                  <th className="px-4 py-2.5 text-right font-medium">Profit</th>
                  <th className="px-4 py-2.5 text-left font-medium">Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {intel?.anomalies.map((a, idx) => (
                  <tr key={idx} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-4 py-2.5 font-mono text-xs">{a.period}</td>
                    <td className="px-4 py-2.5 font-medium">{a.branch_name}</td>
                    <td className="px-4 py-2.5">{a.product_name}</td>
                    <td className="px-4 py-2.5 text-right">${a.revenue.toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">${a.cost.toFixed(2)}</td>
                    <td
                      className={`px-4 py-2.5 text-right font-medium ${
                        a.profit < 0 ? "text-[var(--accent-rose)]" : "text-[var(--accent-emerald)]"
                      }`}
                    >
                      ${a.profit.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]">
                        {a.reason}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      <Modal open={expModal} title="Add Expense" onClose={() => setExpModal(false)}>
        <form onSubmit={handleAddExpense} className="space-y-3">
          <select
            required
            className="dtechel-input"
            value={expForm.branch}
            onChange={(e) => setExpForm({ ...expForm, branch: e.target.value })}
          >
            <option value="">Select branch...</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.location})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              required
              className="dtechel-input"
              value={expForm.expense_date}
              onChange={(e) => setExpForm({ ...expForm, expense_date: e.target.value })}
            />
            <select
              className="dtechel-input"
              value={expForm.category}
              onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
            >
              <option value="Rent">Rent</option>
              <option value="Salaries">Salaries</option>
              <option value="Transport">Transport</option>
              <option value="Utilities">Utilities</option>
              <option value="Marketing">Marketing</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            className="dtechel-input"
            placeholder="Amount ($)"
            value={expForm.amount}
            onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
          />
          <input
            className="dtechel-input"
            placeholder="Notes"
            value={expForm.notes}
            onChange={(e) => setExpForm({ ...expForm, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setExpModal(false)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember">
              {busy ? "Saving..." : "Save Expense"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Expense Modal */}
      <Modal
        open={Boolean(deletingExp)}
        title="Delete Expense"
        onClose={() => setDeletingExp(null)}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-secondary)]">
            Delete {deletingExp?.category} expense (${deletingExp?.amount}) on {deletingExp?.expense_date}?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeletingExp(null)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleDeleteExpense}
              className="px-4 py-2 rounded-md bg-[var(--accent-rose)] text-white text-sm font-medium cursor-pointer"
            >
              {busy ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
