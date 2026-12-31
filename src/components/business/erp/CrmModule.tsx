import { useMemo, useState } from "react";
import { Phone, Search } from "lucide-react";
import { api, type CustomerSummary } from "../../../api";
import { Modal } from "../../Modal";

interface CrmModuleProps {
  customers: CustomerSummary[];
  onRefresh: () => Promise<void>;
}

export function CrmModule({ customers, onRefresh }: CrmModuleProps) {
  const [search, setSearch] = useState("");
  const [phoneCustomer, setPhoneCustomer] = useState<CustomerSummary | null>(null);
  const [newPhone, setNewPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.customer_ref.toLowerCase().includes(q) ||
        c.national_id.toLowerCase().includes(q) ||
        c.phones.some((p) => p.includes(q))
    );
  }, [customers, search]);

  async function handleAddPhone(e: React.FormEvent) {
    e.preventDefault();
    if (!phoneCustomer || !newPhone.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await api.addCustomerPhone(phoneCustomer.id, newPhone.trim());
      setPhoneCustomer(null);
      setNewPhone("");
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold">5. Customer Relationship Management (CRM)</h3>
        <p className="text-xs text-[var(--text-muted)]">
          Recognized customers by phone number or National ID ({customers.length} profiles)
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-md border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)] text-xs">
          {error}
        </div>
      )}

      <div className="dtechel-card p-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            className="dtechel-input !pl-9"
            placeholder="Search customer ID, phone number, or national ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="dtechel-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm tabular-nums">
            <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Customer Ref</th>
                <th className="px-4 py-2.5 text-left font-medium">Linked Phone Numbers</th>
                <th className="px-4 py-2.5 text-left font-medium">National ID</th>
                <th className="px-4 py-2.5 text-right font-medium">Orders</th>
                <th className="px-4 py-2.5 text-right font-medium">Total Spend</th>
                <th className="px-4 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold">{c.customer_ref}</td>
                  <td className="px-4 py-2.5">
                    {c.phones.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {c.phones.map((p) => (
                          <span
                            key={p}
                            className="px-2 py-0.5 rounded bg-[var(--bg-panel)] border border-[var(--border-subtle)] font-mono text-xs"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[var(--text-muted)]">{c.national_id || "—"}</td>
                  <td className="px-4 py-2.5 text-right">{c.orders_count}</td>
                  <td className="px-4 py-2.5 text-right font-medium text-[var(--accent-emerald)]">
                    ${c.total_spend.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneCustomer(c);
                        setNewPhone("");
                      }}
                      className="px-2.5 py-1 rounded border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Add Phone</span>
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                    No customers recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(phoneCustomer)}
        title={`Link Phone to ${phoneCustomer?.customer_ref || ""}`}
        onClose={() => setPhoneCustomer(null)}
      >
        <form onSubmit={handleAddPhone} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Additional Phone Number</label>
            <input
              className="dtechel-input"
              placeholder="0732123456"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPhoneCustomer(null)} className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-xs">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember text-xs">
              {busy ? "Saving..." : "Link Phone"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
