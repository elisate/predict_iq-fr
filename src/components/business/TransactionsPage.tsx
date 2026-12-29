import { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import {
  api,
  type Branch,
  type Business,
  type BusinessRecord,
  type Product,
} from "../../api";
import { Modal } from "../Modal";
import { BusinessHeaderBar } from "./BusinessHeaderBar";

interface TransactionsPageProps {
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness: (id: number) => void;
  onRefreshBusinesses: () => void;
}

export function TransactionsPage({
  businesses,
  selectedBusinessId,
  onChangeBusiness,
  onRefreshBusinesses,
}: TransactionsPageProps) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [records, setRecords] = useState<BusinessRecord[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);

  const [branchFilter, setBranchFilter] = useState<string>("");
  const [productFilter, setProductFilter] = useState<string>("");
  const [search, setSearch] = useState<string>("");

  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    branch: "",
    product: "",
    record_date: new Date().toISOString().slice(0, 10),
    units_stocked: "60",
    units_sold: "50",
    marketing_spend: "200",
    notes: "",
  });

  async function loadData(bizId: number) {
    setError(null);
    try {
      const [bRes, pRes, rRes] = await Promise.all([
        api.getBranches(bizId),
        api.getProducts(bizId),
        api.getRecords({
          business_id: bizId,
          branch_id: branchFilter ? Number(branchFilter) : undefined,
          limit: 100,
        }),
      ]);
      setBranches(bRes.branches);
      setProducts(pRes.products);
      setRecords(rRes.records);
      setTotalRecords(rRes.total_count);
      if (bRes.branches.length > 0 && !form.branch) {
        setForm((f) => ({ ...f, branch: String(bRes.branches[0].id) }));
      }
      if (pRes.products.length > 0 && !form.product) {
        setForm((f) => ({ ...f, product: String(pRes.products[0].id) }));
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    if (selectedBusinessId) {
      loadData(selectedBusinessId);
    }
  }, [selectedBusinessId, branchFilter]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (productFilter && String(r.product) !== productFilter) return false;
      if (
        q &&
        !r.product_name.toLowerCase().includes(q) &&
        !r.branch_name.toLowerCase().includes(q) &&
        !r.record_date.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [records, productFilter, search]);

  async function handleAddRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.createRecord({
        business: selectedBusinessId,
        branch: Number(form.branch),
        product: Number(form.product),
        record_date: form.record_date,
        units_stocked: Number(form.units_stocked),
        units_sold: Number(form.units_sold),
        marketing_spend: Number(form.marketing_spend),
        notes: form.notes,
      });
      setMessage("Transaction saved to PostgreSQL.");
      setForm((f) => ({ ...f, notes: "" }));
      setModalOpen(false);
      await loadData(selectedBusinessId);
      onRefreshBusinesses();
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
          <button onClick={() => setModalOpen(true)} className="btn-ember flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            <span>Add Transaction</span>
          </button>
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

      {/* Filters */}
      <div className="dtechel-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            className="dtechel-input !pl-9"
            placeholder="Search by product, branch, or date..."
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
              {b.name}
            </option>
          ))}
        </select>
        <select
          className="dtechel-input !w-52"
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
        >
          <option value="">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="dtechel-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">Transaction History</h2>
          <span className="text-xs text-[var(--text-muted)]">
            Showing {filteredRecords.length} of {totalRecords}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm tabular-nums">
            <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Date</th>
                <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                <th className="px-4 py-2.5 text-left font-medium">Product</th>
                <th className="px-4 py-2.5 text-right font-medium">Stocked</th>
                <th className="px-4 py-2.5 text-right font-medium">Sold</th>
                <th className="px-4 py-2.5 text-right font-medium">Revenue</th>
                <th className="px-4 py-2.5 text-right font-medium">Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredRecords.map((r) => (
                <tr key={r.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-2.5 text-[var(--text-muted)] whitespace-nowrap">{r.record_date}</td>
                  <td className="px-4 py-2.5">{r.branch_name}</td>
                  <td className="px-4 py-2.5 text-[var(--text-secondary)]">{r.product_name}</td>
                  <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">{r.units_stocked}</td>
                  <td className="px-4 py-2.5 text-right">{r.units_sold}</td>
                  <td className="px-4 py-2.5 text-right">${Number(r.revenue).toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-right font-medium text-[var(--accent-emerald)]">
                    ${Number(r.profit).toFixed(2)}
                  </td>
                </tr>
              ))}
              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[var(--text-muted)]">
                    No matching transactions.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Transaction Modal */}
      <Modal open={modalOpen} title="Add Transaction" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddRecord} className="space-y-3">
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Branch</label>
            <select
              required
              className="dtechel-input"
              value={form.branch}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
            >
              <option value="">Select branch...</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.location})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Product</label>
            <select
              required
              className="dtechel-input"
              value={form.product}
              onChange={(e) => setForm({ ...form, product: e.target.value })}
            >
              <option value="">Select product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (${p.unit_price})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Date</label>
            <input
              type="date"
              required
              className="dtechel-input"
              value={form.record_date}
              onChange={(e) => setForm({ ...form, record_date: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Units Stocked</label>
              <input
                type="number"
                min="0"
                required
                className="dtechel-input"
                value={form.units_stocked}
                onChange={(e) => setForm({ ...form, units_stocked: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Units Sold</label>
              <input
                type="number"
                min="0"
                required
                className="dtechel-input"
                value={form.units_sold}
                onChange={(e) => setForm({ ...form, units_sold: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Marketing Spend ($)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              className="dtechel-input"
              value={form.marketing_spend}
              onChange={(e) => setForm({ ...form, marketing_spend: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Notes</label>
            <input
              className="dtechel-input"
              placeholder="Optional note"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember">
              {busy ? "Saving..." : "Save Transaction"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
