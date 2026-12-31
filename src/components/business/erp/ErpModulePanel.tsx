import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api, type Branch, type Product } from "../../../api";
import { Modal } from "../../Modal";

export interface ErpFieldSpec {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "branch" | "product";
  options?: string[];
  defaultValue?: string;
}

export interface ErpColumnSpec {
  key: string;
  label: string;
  align?: "left" | "right";
  prefix?: string;
  suffix?: string;
}

export interface ErpModuleConfig {
  id: string;
  title: string;
  addLabel: string;
  fields: ErpFieldSpec[];
  columns: ErpColumnSpec[];
}

interface ErpModulePanelProps {
  config: ErpModuleConfig;
  businessId: number;
  branches: Branch[];
  products: Product[];
}

export function ErpModulePanel({ config, businessId, branches, products }: ErpModulePanelProps) {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});

  async function load() {
    setError(null);
    try {
      const res = await api.getErpItems(config.id, businessId);
      setItems(res.items);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, [config.id, businessId]);

  function openModal() {
    const initial: Record<string, string> = {};
    const today = new Date().toISOString().slice(0, 10);
    for (const f of config.fields) {
      if (f.type === "branch") {
        initial[f.key] = branches[0] ? String(branches[0].id) : "";
      } else if (f.type === "product") {
        initial[f.key] = products[0] ? String(products[0].id) : "";
      } else if (f.type === "date") {
        initial[f.key] = today;
      } else if (f.type === "select") {
        initial[f.key] = f.defaultValue || f.options?.[0] || "";
      } else {
        initial[f.key] = f.defaultValue || "";
      }
    }
    setForm(initial);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = { business: businessId };
      for (const f of config.fields) {
        const val = form[f.key] ?? "";
        if (f.type === "branch" || f.type === "product" || f.type === "number") {
          payload[f.key] = Number(val || 0);
        } else {
          payload[f.key] = val;
        }
      }
      await api.createErpItem(config.id, payload);
      setModalOpen(false);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this record?")) return;
    try {
      await api.deleteErpItem(config.id, id);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">{config.title}</h3>
          <p className="text-xs text-[var(--text-muted)]">{items.length} records stored in PostgreSQL</p>
        </div>
        <button type="button" onClick={openModal} className="btn-ember text-xs inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          <span>{config.addLabel}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-md border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)] text-xs">
          {error}
        </div>
      )}

      <div className="dtechel-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm tabular-nums">
            <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
              <tr>
                {config.columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-2.5 font-medium ${col.align === "right" ? "text-right" : "text-left"}`}
                  >
                    {col.label}
                  </th>
                ))}
                <th className="px-4 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {items.map((row) => (
                <tr key={String(row.id)} className="hover:bg-[var(--bg-hover)]">
                  {config.columns.map((col) => (
                    <td key={col.key} className={`px-4 py-2.5 ${col.align === "right" ? "text-right" : "text-left"}`}>
                      {col.prefix || ""}
                      {String(row[col.key] ?? "—")}
                      {col.suffix || ""}
                    </td>
                  ))}
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(Number(row.id))}
                      className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={config.columns.length + 1} className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                    No records yet. Click {config.addLabel} to add your first entry.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title={config.addLabel} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-3 text-sm">
          {config.fields.map((f) => (
            <div key={f.key}>
              <label className="block text-xs text-[var(--text-muted)] mb-1">{f.label}</label>
              {f.type === "branch" ? (
                <select
                  className="dtechel-input"
                  value={form[f.key] || ""}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  required
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              ) : f.type === "product" ? (
                <select
                  className="dtechel-input"
                  value={form[f.key] || ""}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  required
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              ) : f.type === "select" ? (
                <select
                  className="dtechel-input"
                  value={form[f.key] || ""}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                >
                  {(f.options || []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type}
                  step={f.type === "number" ? "0.01" : undefined}
                  className="dtechel-input"
                  value={form[f.key] || ""}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  required
                />
              )}
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-xs"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember text-xs">
              {busy ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
