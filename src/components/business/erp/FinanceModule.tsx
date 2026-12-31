import { useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { api, type Branch, type ExpenseRecord } from "../../../api";
import { Modal } from "../../Modal";

interface FinanceModuleProps {
  businessId: number;
  branches: Branch[];
  expenses: ExpenseRecord[];
  onRefresh: () => Promise<void>;
}

export function FinanceModule({ businessId, branches, expenses, onRefresh }: FinanceModuleProps) {
  const [search, setSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    branch: branches[0] ? String(branches[0].id) : "",
    expense_date: new Date().toISOString().slice(0, 10),
    category: "Rent",
    amount: "500",
    other_income: "0",
    notes: "",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (branchFilter && e.branch !== Number(branchFilter)) return false;
      if (!q) return true;
      return (
        e.branch_name.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.notes.toLowerCase().includes(q)
      );
    });
  }, [expenses, branchFilter, search]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.createExpense({
        business: businessId,
        branch: Number(form.branch || branches[0]?.id),
        expense_date: form.expense_date,
        category: form.category,
        amount: Number(form.amount),
        other_income: Number(form.other_income || 0),
        notes: form.notes,
      });
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this expense record?")) return;
    try {
      await api.deleteExpense(id);
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">1. Finance &amp; Accounting (Expenses &amp; Other Income)</h3>
          <p className="text-xs text-[var(--text-muted)]">{expenses.length} financial ledger entries</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-ember text-xs inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          <span>Add Expense</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-md border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)] text-xs">
          {error}
        </div>
      )}

      <div className="dtechel-card p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            className="dtechel-input !pl-9"
            placeholder="Search branch or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="dtechel-input !w-44" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div className="dtechel-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm tabular-nums">
            <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Date</th>
                <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                <th className="px-4 py-2.5 text-left font-medium">Category</th>
                <th className="px-4 py-2.5 text-right font-medium">Expense</th>
                <th className="px-4 py-2.5 text-right font-medium">Other Income</th>
                <th className="px-4 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.slice(0, 100).map((ex) => (
                <tr key={ex.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-2.5 font-mono text-xs">{ex.expense_date}</td>
                  <td className="px-4 py-2.5">{ex.branch_name}</td>
                  <td className="px-4 py-2.5">{ex.category}</td>
                  <td className="px-4 py-2.5 text-right text-[var(--accent-rose)] font-medium">
                    ${Number(ex.amount).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[var(--accent-emerald)]">
                    ${Number(ex.other_income).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(ex.id)}
                      className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                    No operational expenses recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title="Record Operational Expense" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Branch</label>
              <select
                className="dtechel-input"
                value={form.branch || (branches[0]?.id ? String(branches[0].id) : "")}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                required
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Date</label>
              <input
                type="date"
                className="dtechel-input"
                value={form.expense_date}
                onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Category</label>
              <select
                className="dtechel-input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="Rent">Rent</option>
                <option value="Salaries">Salaries</option>
                <option value="Transport">Transport</option>
                <option value="Utilities">Utilities</option>
                <option value="Marketing">Marketing</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Amount ($)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                className="dtechel-input"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Other Income ($)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                className="dtechel-input"
                value={form.other_income}
                onChange={(e) => setForm({ ...form, other_income: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-xs">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember text-xs">
              {busy ? "Saving..." : "Save Expense"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
