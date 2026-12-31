import { useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  api,
  type Branch,
  type Business,
  type BusinessRecord,
  type Product,
} from "../../api";
import { Modal } from "../Modal";
import { PAGE_SIZE, Pagination } from "../Pagination";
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
  const [yearFilter, setYearFilter] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState(1);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<BusinessRecord | null>(null);
  const [viewingRecord, setViewingRecord] = useState<BusinessRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<BusinessRecord | null>(null);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [availableStock, setAvailableStock] = useState<number | null>(null);
  const [reorderLevel, setReorderLevel] = useState<number | null>(null);
  const [matchedCustomer, setMatchedCustomer] = useState<{
    customer_ref: string;
    phones: string[];
    national_id: string;
    orders_count: number;
  } | null>(null);
  const [showAltPhone, setShowAltPhone] = useState(false);

  const [form, setForm] = useState({
    branch: "",
    product: "",
    record_date: new Date().toISOString().slice(0, 10),
    units_stocked: "60",
    units_sold: "50",
    discount: "0",
    marketing_spend: "200",
    customer_phone: "",
    customer_alt_phone: "",
    customer_national_id: "",
    customer_ref: "CUST-ANON",
    is_returning_customer: false,
    payment_method: "Mobile Money",
    purchase_channel: "Physical",
    notes: "",
  });

  useEffect(() => {
    if (!formModalOpen || !selectedBusinessId) return;
    const query = (form.customer_phone || form.customer_national_id).trim();
    if (!query || query.length < 4) {
      setMatchedCustomer(null);
      return;
    }
    const timer = setTimeout(() => {
      api
        .lookupCustomer(selectedBusinessId, query)
        .then((res) => {
          if (res.found && res.customer) {
            setMatchedCustomer(res.customer);
            setForm((f) => ({
              ...f,
              customer_ref: res.customer!.customer_ref,
              is_returning_customer: true,
            }));
          } else {
            setMatchedCustomer(null);
          }
        })
        .catch(() => setMatchedCustomer(null));
    }, 280);
    return () => clearTimeout(timer);
  }, [form.customer_phone, form.customer_national_id, formModalOpen, selectedBusinessId]);

  useEffect(() => {
    if (!form.branch || !form.product) {
      setAvailableStock(null);
      setReorderLevel(null);
      return;
    }
    api
      .getStocks({
        business_id: selectedBusinessId ?? undefined,
        branch_id: Number(form.branch),
        product_id: Number(form.product),
      })
      .then((res) => {
        if (res.stocks.length > 0) {
          const st = res.stocks[0];
          setAvailableStock(st.stock_quantity);
          setReorderLevel(st.reorder_level);
          if (!editingRecord) {
            setForm((f) => ({ ...f, units_stocked: String(st.stock_quantity) }));
          }
        } else {
          setAvailableStock(null);
          setReorderLevel(null);
        }
      })
      .catch(() => {
        setAvailableStock(null);
        setReorderLevel(null);
      });
  }, [form.branch, form.product, selectedBusinessId, editingRecord]);

  async function loadData(bizId: number) {
    setError(null);
    try {
      const [bRes, pRes, rRes] = await Promise.all([
        api.getBranches(bizId),
        api.getProducts(bizId),
        api.getRecords({
          business_id: bizId,
          branch_id: branchFilter ? Number(branchFilter) : undefined,
          limit: 2500,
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
      setPage(1);
      loadData(selectedBusinessId);
    }
  }, [selectedBusinessId, branchFilter]);

  const years = useMemo(() => {
    const s = new Set<number>();
    records.forEach((r) => s.add(r.year));
    return Array.from(s).sort((a, b) => b - a);
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (productFilter && String(r.product) !== productFilter) return false;
      if (yearFilter && String(r.year) !== yearFilter) return false;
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
  }, [records, productFilter, yearFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [productFilter, yearFilter, search]);

  const paginatedRecords = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, page]);

  function openAddModal() {
    setEditingRecord(null);
    setMatchedCustomer(null);
    setShowAltPhone(false);
    setForm({
      branch: branches[0] ? String(branches[0].id) : "",
      product: products[0] ? String(products[0].id) : "",
      record_date: new Date().toISOString().slice(0, 10),
      units_stocked: "60",
      units_sold: "50",
      discount: "0",
      marketing_spend: "200",
      customer_phone: "",
      customer_alt_phone: "",
      customer_national_id: "",
      customer_ref: "CUST-ANON",
      is_returning_customer: false,
      payment_method: "Mobile Money",
      purchase_channel: "Physical",
      notes: "",
    });
    setFormModalOpen(true);
  }

  function openEditModal(r: BusinessRecord) {
    setEditingRecord(r);
    setMatchedCustomer(null);
    setShowAltPhone(false);
    setForm({
      branch: String(r.branch),
      product: String(r.product),
      record_date: r.record_date,
      units_stocked: String(r.units_stocked),
      units_sold: String(r.units_sold),
      discount: String(r.discount || "0"),
      marketing_spend: String(r.marketing_spend),
      customer_phone: r.customer_phones?.[0] || "",
      customer_alt_phone: r.customer_phones?.[1] || "",
      customer_national_id: r.customer_national_id || "",
      customer_ref: r.customer_ref || "CUST-ANON",
      is_returning_customer: Boolean(r.is_returning_customer),
      payment_method: r.payment_method || "Mobile Money",
      purchase_channel: r.purchase_channel || "Physical",
      notes: r.notes || "",
    });
    setFormModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const payload = {
        business: selectedBusinessId,
        branch: Number(form.branch),
        product: Number(form.product),
        record_date: form.record_date,
        units_stocked: Number(form.units_stocked),
        units_sold: Number(form.units_sold),
        discount: Number(form.discount || 0),
        marketing_spend: Number(form.marketing_spend),
        customer_phone: form.customer_phone.trim(),
        customer_alt_phone: form.customer_alt_phone.trim(),
        customer_national_id: form.customer_national_id.trim(),
        customer_ref: form.customer_ref || "CUST-ANON",
        is_returning_customer: form.is_returning_customer,
        payment_method: form.payment_method,
        purchase_channel: form.purchase_channel,
        notes: form.notes,
      };
      if (editingRecord) {
        await api.updateRecord(editingRecord.id, payload);
        setMessage("Transaction updated.");
      } else {
        await api.createRecord(payload);
        setMessage("Transaction saved to PostgreSQL.");
      }
      setFormModalOpen(false);
      await loadData(selectedBusinessId);
      onRefreshBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!deletingRecord || !selectedBusinessId) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteRecord(deletingRecord.id);
      setMessage("Transaction deleted.");
      setDeletingRecord(null);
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
          <button onClick={openAddModal} className="btn-ember flex items-center gap-1.5">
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
            placeholder="Search product, branch, or date..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="dtechel-input !w-48" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
          <option value="">All Branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select className="dtechel-input !w-48" value={productFilter} onChange={(e) => setProductFilter(e.target.value)}>
          <option value="">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select className="dtechel-input !w-32" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
          <option value="">All Years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="dtechel-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">Transaction History</h2>
          <span className="text-xs text-[var(--text-muted)]">
            {filteredRecords.length} of {totalRecords}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm tabular-nums">
            <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Date</th>
                <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                <th className="px-4 py-2.5 text-left font-medium">Product</th>
                <th className="px-4 py-2.5 text-right font-medium">Sold</th>
                <th className="px-4 py-2.5 text-right font-medium">Revenue</th>
                <th className="px-4 py-2.5 text-right font-medium">Profit</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {paginatedRecords.map((r) => (
                <tr key={r.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-2.5 text-[var(--text-muted)] whitespace-nowrap">{r.record_date}</td>
                  <td className="px-4 py-2.5">{r.branch_name}</td>
                  <td className="px-4 py-2.5 text-[var(--text-secondary)]">{r.product_name}</td>
                  <td className="px-4 py-2.5 text-right">{r.units_sold}</td>
                  <td className="px-4 py-2.5 text-right">${Number(r.revenue).toFixed(2)}</td>
                  <td
                    className={`px-4 py-2.5 text-right font-medium ${
                      Number(r.profit) <= 0 ? "text-[var(--accent-rose)]" : "text-[var(--accent-emerald)]"
                    }`}
                  >
                    ${Number(r.profit).toFixed(2)}
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setViewingRecord(r)}
                        className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="View"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openEditModal(r)}
                        className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-ember)] cursor-pointer"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeletingRecord(r)}
                        className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginatedRecords.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[var(--text-muted)]">
                    No matching transactions.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination totalItems={filteredRecords.length} currentPage={page} onPageChange={setPage} />
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={formModalOpen}
        title={editingRecord ? "Edit Transaction" : "Add Transaction"}
        onClose={() => setFormModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-3">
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
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                Units Stocked{" "}
                {availableStock !== null && (
                  <span
                    className={`ml-1 font-mono ${
                      reorderLevel !== null && availableStock <= reorderLevel
                        ? "text-[var(--accent-rose)]"
                        : "text-[var(--accent-emerald)]"
                    }`}
                  >
                    (In Stock: {availableStock})
                  </span>
                )}
              </label>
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
          <div className="grid grid-cols-2 gap-3">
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
              <label className="block text-xs text-[var(--text-muted)] mb-1">Discount ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="dtechel-input"
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Customer Identification (No Account Needed)
              </span>
              {!showAltPhone && (
                <button
                  type="button"
                  onClick={() => setShowAltPhone(true)}
                  className="text-[11px] font-medium text-[var(--accent-ember)] hover:underline"
                >
                  + Add another phone
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Phone Number</label>
                <input
                  className="dtechel-input"
                  placeholder="0788123456"
                  value={form.customer_phone}
                  onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">National ID (if no phone)</label>
                <input
                  className="dtechel-input"
                  placeholder="1199..."
                  value={form.customer_national_id}
                  onChange={(e) => setForm({ ...form, customer_national_id: e.target.value })}
                />
              </div>
            </div>

            {showAltPhone && (
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  Additional Phone Number (Second SIM)
                </label>
                <input
                  className="dtechel-input"
                  placeholder="0732123456"
                  value={form.customer_alt_phone}
                  onChange={(e) => setForm({ ...form, customer_alt_phone: e.target.value })}
                />
              </div>
            )}

            {matchedCustomer ? (
              <div className="px-3 py-2 rounded-lg bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/30 text-xs text-[var(--accent-emerald)]">
                Existing customer matched: <strong>{matchedCustomer.customer_ref}</strong> ({matchedCustomer.orders_count} prior orders
                {matchedCustomer.phones.length > 0 ? ` · Phones: ${matchedCustomer.phones.join(", ")}` : ""}). Auto-assigned.
              </div>
            ) : (form.customer_phone.trim() || form.customer_national_id.trim()) ? (
              <div className="px-3 py-2 rounded-lg bg-[var(--bg-panel)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                New customer — will auto-assign an anonymized ID on save.
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Assigned Anon ID</label>
                <input
                  className="dtechel-input"
                  placeholder="CUST-ANON"
                  value={form.customer_ref}
                  onChange={(e) => setForm({ ...form, customer_ref: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Payment Method</label>
                <select
                  className="dtechel-input"
                  value={form.payment_method}
                  onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                >
                  <option value="Mobile Money">Mobile Money</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Purchase Channel</label>
                <select
                  className="dtechel-input"
                  value={form.purchase_channel}
                  onChange={(e) => setForm({ ...form, purchase_channel: e.target.value })}
                >
                  <option value="Physical">Physical Shop</option>
                  <option value="Online">Online</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_returning_customer}
                  onChange={(e) => setForm({ ...form, is_returning_customer: e.target.checked })}
                />
                <span>Returning Customer</span>
              </label>
            </div>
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
              onClick={() => setFormModalOpen(false)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember">
              {busy ? "Saving..." : editingRecord ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        open={Boolean(viewingRecord)}
        title="Transaction Details"
        onClose={() => setViewingRecord(null)}
      >
        {viewingRecord && (
          <div className="space-y-3 text-sm tabular-nums">
            <div className="grid grid-cols-2 gap-3 p-3 rounded bg-[var(--bg-panel)] border border-[var(--border-subtle)]">
              <div>
                <div className="text-xs text-[var(--text-muted)]">Date</div>
                <div className="font-medium">{viewingRecord.record_date}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Branch</div>
                <div className="font-medium">{viewingRecord.branch_name}</div>
                <div className="text-xs text-[var(--text-muted)]">{viewingRecord.branch_location}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Product</div>
                <div className="font-medium">{viewingRecord.product_name}</div>
                <div className="text-xs text-[var(--text-muted)]">{viewingRecord.product_category}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Stocked / Sold</div>
                <div className="font-medium">
                  {viewingRecord.units_stocked} / {viewingRecord.units_sold}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Revenue</div>
                <div className="font-medium">${Number(viewingRecord.revenue).toFixed(2)}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Cost</div>
                <div className="font-medium">${Number(viewingRecord.cost).toFixed(2)}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Profit</div>
                <div className="font-semibold text-[var(--accent-emerald)]">
                  ${Number(viewingRecord.profit).toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">ROI</div>
                <div className="font-medium">{viewingRecord.roi_percent}%</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Customer ID</div>
                <div className="font-mono text-xs">{viewingRecord.customer_ref || "CUST-ANON"}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Returning / Channel</div>
                <div className="text-xs">
                  {viewingRecord.is_returning_customer ? "Returning" : "New"} &middot; {viewingRecord.purchase_channel}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Payment Method</div>
                <div className="text-xs">{viewingRecord.payment_method}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Discount</div>
                <div className="text-xs">${Number(viewingRecord.discount || 0).toFixed(2)}</div>
              </div>
            </div>
            {viewingRecord.notes && (
              <div className="text-xs text-[var(--text-muted)]">
                <strong>Notes:</strong> {viewingRecord.notes}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingRecord)}
        title="Delete Transaction"
        onClose={() => setDeletingRecord(null)}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-secondary)]">
            Delete record for <strong>{deletingRecord?.product_name}</strong> on{" "}
            <strong>{deletingRecord?.record_date}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeletingRecord(null)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleDelete}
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
