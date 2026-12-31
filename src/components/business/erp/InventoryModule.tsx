import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { api, type Branch, type BranchStock, type Product } from "../../../api";
import { Modal } from "../../Modal";

interface InventoryModuleProps {
  businessId: number;
  branches: Branch[];
  products: Product[];
  stocks: BranchStock[];
  onRefresh: () => Promise<void>;
}

export function InventoryModule({
  businessId,
  branches,
  products,
  stocks,
  onRefresh,
}: InventoryModuleProps) {
  const [search, setSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    branch: branches[0] ? String(branches[0].id) : "",
    product: products[0] ? String(products[0].id) : "",
    stock_quantity: "100",
    reorder_level: "25",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stocks.filter((s) => {
      if (branchFilter && s.branch !== Number(branchFilter)) return false;
      if (!q) return true;
      return (
        s.branch_name.toLowerCase().includes(q) ||
        s.product_name.toLowerCase().includes(q) ||
        s.product_sku.toLowerCase().includes(q)
      );
    });
  }, [stocks, branchFilter, search]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.saveStock({
        business: businessId,
        branch: Number(form.branch || branches[0]?.id),
        product: Number(form.product || products[0]?.id),
        stock_quantity: Number(form.stock_quantity),
        reorder_level: Number(form.reorder_level),
      });
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">2. Inventory Management</h3>
          <p className="text-xs text-[var(--text-muted)]">{stocks.length} branch stock records</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-ember text-xs inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          <span>Update Stock</span>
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
            placeholder="Search branch, product, or SKU..."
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
                <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                <th className="px-4 py-2.5 text-left font-medium">Product</th>
                <th className="px-4 py-2.5 text-right font-medium">In Stock</th>
                <th className="px-4 py-2.5 text-right font-medium">Reorder Level</th>
                <th className="px-4 py-2.5 text-right font-medium">Unit Price</th>
                <th className="px-4 py-2.5 text-center font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{s.branch_name}</div>
                    <div className="text-xs text-[var(--text-muted)]">{s.branch_location}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{s.product_name}</div>
                    <div className="text-xs text-[var(--text-muted)] font-mono">{s.product_sku}</div>
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold">{s.stock_quantity}</td>
                  <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">{s.reorder_level}</td>
                  <td className="px-4 py-2.5 text-right">${Number(s.unit_price).toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-center">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        s.needs_reorder
                          ? "bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]"
                          : "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                      }`}
                    >
                      {s.needs_reorder ? "Reorder Needed" : "Healthy"}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                    No stock records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title="Update Branch Stock" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4 text-sm">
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
            <label className="block text-xs text-[var(--text-muted)] mb-1">Product</label>
            <select
              className="dtechel-input"
              value={form.product || (products[0]?.id ? String(products[0].id) : "")}
              onChange={(e) => setForm({ ...form, product: e.target.value })}
              required
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Stock Quantity</label>
              <input
                type="number"
                min={0}
                className="dtechel-input"
                value={form.stock_quantity}
                onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Reorder Level</label>
              <input
                type="number"
                min={0}
                className="dtechel-input"
                value={form.reorder_level}
                onChange={(e) => setForm({ ...form, reorder_level: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-xs">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember text-xs">
              {busy ? "Saving..." : "Save Stock"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
