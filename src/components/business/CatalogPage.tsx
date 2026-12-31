import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { api, type Branch, type BranchStock, type Business, type Product } from "../../api";
import { Modal } from "../Modal";
import { PAGE_SIZE, Pagination } from "../Pagination";
import { BusinessHeaderBar } from "./BusinessHeaderBar";

interface CatalogPageProps {
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness: (id: number) => void;
  onRefreshBusinesses: () => void;
}

type CatalogTab = "branches" | "products" | "stock";

export function CatalogPage({
  businesses,
  selectedBusinessId,
  onChangeBusiness,
  onRefreshBusinesses,
}: CatalogPageProps) {
  const [activeTab, setActiveTab] = useState<CatalogTab>("branches");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stocks, setStocks] = useState<BranchStock[]>([]);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [stockBranchFilter, setStockBranchFilter] = useState("");
  const [page, setPage] = useState(1);

  const [branchModal, setBranchModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [deletingBranch, setDeletingBranch] = useState<Branch | null>(null);

  const [productModal, setProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  const [stockModal, setStockModal] = useState(false);
  const [deletingStock, setDeletingStock] = useState<BranchStock | null>(null);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [branchForm, setBranchForm] = useState({
    name: "",
    code: "",
    location: "",
    region: "",
    tier: "Standard",
  });

  const [productForm, setProductForm] = useState({
    name: "",
    sku: "",
    category: "Electronics",
    unit_cost: "",
    unit_price: "",
  });

  const [stockForm, setStockForm] = useState({
    branch: "",
    product: "",
    stock_quantity: "50",
    reorder_level: "20",
    expiry_date: "",
  });

  async function loadCatalog(bizId: number) {
    setError(null);
    try {
      const [bRes, pRes, sRes] = await Promise.all([
        api.getBranches(bizId),
        api.getProducts(bizId),
        api.getStocks({ business_id: bizId }),
      ]);
      setBranches(bRes.branches);
      setProducts(pRes.products);
      setStocks(sRes.stocks);
      if (bRes.branches.length > 0 && !stockForm.branch) {
        setStockForm((f) => ({ ...f, branch: String(bRes.branches[0].id) }));
      }
      if (pRes.products.length > 0 && !stockForm.product) {
        setStockForm((f) => ({ ...f, product: String(pRes.products[0].id) }));
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    if (selectedBusinessId) {
      setPage(1);
      loadCatalog(selectedBusinessId);
    }
  }, [selectedBusinessId]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, search, tierFilter, categoryFilter, stockBranchFilter]);

  const categories = useMemo(() => {
    const s = new Set<string>();
    products.forEach((p) => s.add(p.category));
    return Array.from(s).sort();
  }, [products]);

  const filteredBranches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return branches.filter((b) => {
      if (tierFilter && b.tier !== tierFilter) return false;
      if (
        q &&
        !b.name.toLowerCase().includes(q) &&
        !b.location.toLowerCase().includes(q) &&
        !b.code.toLowerCase().includes(q) &&
        !b.region.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [branches, tierFilter, search]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, categoryFilter, search]);

  const filteredStocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stocks.filter((s) => {
      if (stockBranchFilter && String(s.branch) !== stockBranchFilter) return false;
      if (
        q &&
        !s.branch_name.toLowerCase().includes(q) &&
        !s.product_name.toLowerCase().includes(q) &&
        !s.product_sku.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [stocks, stockBranchFilter, search]);

  const pagedBranches = filteredBranches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pagedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pagedStocks = filteredStocks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function openAddBranch() {
    setEditingBranch(null);
    setBranchForm({ name: "", code: "", location: "", region: "", tier: "Standard" });
    setBranchModal(true);
  }

  function openEditBranch(b: Branch) {
    setEditingBranch(b);
    setBranchForm({ name: b.name, code: b.code, location: b.location, region: b.region, tier: b.tier });
    setBranchModal(true);
  }

  function openAddProduct() {
    setEditingProduct(null);
    setProductForm({ name: "", sku: "", category: "Electronics", unit_cost: "", unit_price: "" });
    setProductModal(true);
  }

  function openEditProduct(p: Product) {
    setEditingProduct(p);
    setProductForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      unit_cost: p.unit_cost,
      unit_price: p.unit_price,
    });
    setProductModal(true);
  }

  function openAddStock(existing?: BranchStock) {
    if (existing) {
      setStockForm({
        branch: String(existing.branch),
        product: String(existing.product),
        stock_quantity: String(existing.stock_quantity),
        reorder_level: String(existing.reorder_level),
        expiry_date: existing.expiry_date || "",
      });
    } else {
      setStockForm({
        branch: branches[0] ? String(branches[0].id) : "",
        product: products[0] ? String(products[0].id) : "",
        stock_quantity: "50",
        reorder_level: "20",
        expiry_date: "",
      });
    }
    setStockModal(true);
  }

  async function handleSaveBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (editingBranch) {
        await api.updateBranch(editingBranch.id, branchForm);
        setMessage(`Branch "${branchForm.name}" updated.`);
      } else {
        await api.createBranch({ ...branchForm, business: selectedBusinessId });
        setMessage(`Branch "${branchForm.name}" added.`);
      }
      setBranchModal(false);
      await loadCatalog(selectedBusinessId);
      onRefreshBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteBranch() {
    if (!deletingBranch || !selectedBusinessId) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteBranch(deletingBranch.id);
      setMessage(`Branch "${deletingBranch.name}" deleted.`);
      setDeletingBranch(null);
      await loadCatalog(selectedBusinessId);
      onRefreshBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (editingProduct) {
        await api.updateProduct(editingProduct.id, productForm);
        setMessage(`Product "${productForm.name}" updated.`);
      } else {
        await api.createProduct({ ...productForm, business: selectedBusinessId });
        setMessage(`Product "${productForm.name}" added.`);
      }
      setProductModal(false);
      await loadCatalog(selectedBusinessId);
      onRefreshBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteProduct() {
    if (!deletingProduct || !selectedBusinessId) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteProduct(deletingProduct.id);
      setMessage(`Product "${deletingProduct.name}" deleted.`);
      setDeletingProduct(null);
      await loadCatalog(selectedBusinessId);
      onRefreshBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveStock(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.saveStock({
        business: selectedBusinessId,
        branch: Number(stockForm.branch),
        product: Number(stockForm.product),
        stock_quantity: Number(stockForm.stock_quantity),
        reorder_level: Number(stockForm.reorder_level),
        expiry_date: stockForm.expiry_date || null,
      });
      setMessage("Branch stock saved.");
      setStockModal(false);
      await loadCatalog(selectedBusinessId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteStock() {
    if (!deletingStock || !selectedBusinessId) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteStock(deletingStock.id);
      setMessage("Stock record deleted.");
      setDeletingStock(null);
      await loadCatalog(selectedBusinessId);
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
          activeTab === "branches" ? (
            <button onClick={openAddBranch} className="btn-ember flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Add Branch</span>
            </button>
          ) : activeTab === "products" ? (
            <button onClick={openAddProduct} className="btn-ember flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          ) : (
            <button onClick={() => openAddStock()} className="btn-ember flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Record Stock</span>
            </button>
          )
        }
      />

      {/* Switch Tabs */}
      <div className="flex gap-1 border-b border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => {
            setActiveTab("branches");
            setSearch("");
          }}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
            activeTab === "branches"
              ? "border-[var(--accent-ember)] text-[var(--text-primary)]"
              : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          Branches ({branches.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("products");
            setSearch("");
          }}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
            activeTab === "products"
              ? "border-[var(--accent-ember)] text-[var(--text-primary)]"
              : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          Products ({products.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("stock");
            setSearch("");
          }}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
            activeTab === "stock"
              ? "border-[var(--accent-ember)] text-[var(--text-primary)]"
              : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          Stock ({stocks.length})
        </button>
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

      {/* Search & Filters */}
      <div className="dtechel-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            className="dtechel-input !pl-9"
            placeholder={
              activeTab === "branches"
                ? "Search branches, location, or code..."
                : activeTab === "products"
                ? "Search products, SKU, or category..."
                : "Search stock by branch or product..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {activeTab === "branches" ? (
          <select className="dtechel-input !w-44" value={tierFilter} onChange={(e) => setTierFilter(e.target.value)}>
            <option value="">All Tiers</option>
            <option value="Flagship">Flagship</option>
            <option value="Standard">Standard</option>
            <option value="Express">Express</option>
          </select>
        ) : activeTab === "products" ? (
          <select
            className="dtechel-input !w-48"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        ) : (
          <select
            className="dtechel-input !w-52"
            value={stockBranchFilter}
            onChange={(e) => setStockBranchFilter(e.target.value)}
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {activeTab === "branches" ? (
        <div className="dtechel-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-semibold">Branches</h2>
            <span className="text-xs text-[var(--text-muted)]">{filteredBranches.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm tabular-nums">
              <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Code</th>
                  <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                  <th className="px-4 py-2.5 text-left font-medium">Location</th>
                  <th className="px-4 py-2.5 text-left font-medium">Region</th>
                  <th className="px-4 py-2.5 text-left font-medium">Tier</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {pagedBranches.map((b) => (
                  <tr key={b.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-4 py-2.5 font-mono text-xs text-[var(--text-muted)]">{b.code}</td>
                    <td className="px-4 py-2.5 font-medium">{b.name}</td>
                    <td className="px-4 py-2.5 text-[var(--text-muted)]">{b.location}</td>
                    <td className="px-4 py-2.5 text-[var(--text-muted)]">{b.region}</td>
                    <td className="px-4 py-2.5 text-xs">{b.tier}</td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEditBranch(b)}
                          className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-ember)] cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingBranch(b)}
                          className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination totalItems={filteredBranches.length} currentPage={page} onPageChange={setPage} />
        </div>
      ) : activeTab === "products" ? (
        <div className="dtechel-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-semibold">Products</h2>
            <span className="text-xs text-[var(--text-muted)]">{filteredProducts.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm tabular-nums">
              <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">SKU</th>
                  <th className="px-4 py-2.5 text-left font-medium">Product</th>
                  <th className="px-4 py-2.5 text-left font-medium">Category</th>
                  <th className="px-4 py-2.5 text-right font-medium">Unit Cost</th>
                  <th className="px-4 py-2.5 text-right font-medium">Unit Price</th>
                  <th className="px-4 py-2.5 text-right font-medium">Margin</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {pagedProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-4 py-2.5 font-mono text-xs text-[var(--text-muted)]">{p.sku}</td>
                    <td className="px-4 py-2.5 font-medium">{p.name}</td>
                    <td className="px-4 py-2.5 text-xs text-[var(--text-muted)]">{p.category}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs">${p.unit_cost}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs">${p.unit_price}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-[var(--accent-emerald)]">
                      ${p.unit_margin}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEditProduct(p)}
                          className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-ember)] cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingProduct(p)}
                          className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination totalItems={filteredProducts.length} currentPage={page} onPageChange={setPage} />
        </div>
      ) : (
        <div className="dtechel-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-semibold">Branch Inventory Stock</h2>
            <span className="text-xs text-[var(--text-muted)]">{filteredStocks.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm tabular-nums">
              <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                  <th className="px-4 py-2.5 text-left font-medium">Product</th>
                  <th className="px-4 py-2.5 text-right font-medium">In Stock</th>
                  <th className="px-4 py-2.5 text-right font-medium">Reorder Level</th>
                  <th className="px-4 py-2.5 text-left font-medium">Status</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {pagedStocks.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{s.branch_name}</div>
                      <div className="text-xs text-[var(--text-muted)]">{s.branch_location}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <div>{s.product_name}</div>
                      <div className="text-xs font-mono text-[var(--text-muted)]">{s.product_sku}</div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">{s.stock_quantity}</td>
                    <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">{s.reorder_level}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                          s.needs_reorder
                            ? "bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]"
                            : "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                        }`}
                      >
                        {s.needs_reorder ? "Low Stock" : "Healthy"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openAddStock(s)}
                          className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-ember)] cursor-pointer"
                          title="Update Stock"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingStock(s)}
                          className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination totalItems={filteredStocks.length} currentPage={page} onPageChange={setPage} />
        </div>
      )}

      {/* Branch Modals */}
      <Modal open={branchModal} title={editingBranch ? "Edit Branch" : "Add Branch"} onClose={() => setBranchModal(false)}>
        <form onSubmit={handleSaveBranch} className="space-y-3">
          <input required className="dtechel-input" placeholder="Branch Name" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input required className="dtechel-input" placeholder="Code (e.g. BR-KGL)" value={branchForm.code} onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value.toUpperCase() })} />
            <select className="dtechel-input" value={branchForm.tier} onChange={(e) => setBranchForm({ ...branchForm, tier: e.target.value })}>
              <option value="Flagship">Flagship</option>
              <option value="Standard">Standard</option>
              <option value="Express">Express</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required className="dtechel-input" placeholder="Location" value={branchForm.location} onChange={(e) => setBranchForm({ ...branchForm, location: e.target.value })} />
            <input className="dtechel-input" placeholder="Region" value={branchForm.region} onChange={(e) => setBranchForm({ ...branchForm, region: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setBranchModal(false)} className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer">Cancel</button>
            <button type="submit" disabled={busy} className="btn-ember">{busy ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(deletingBranch)} title="Delete Branch" onClose={() => setDeletingBranch(null)} maxWidth="max-w-sm">
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-secondary)]">Delete branch <strong>{deletingBranch?.name}</strong>?</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeletingBranch(null)} className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer">Cancel</button>
            <button type="button" disabled={busy} onClick={handleDeleteBranch} className="px-4 py-2 rounded-md bg-[var(--accent-rose)] text-white text-sm font-medium cursor-pointer">Delete</button>
          </div>
        </div>
      </Modal>

      {/* Product Modals */}
      <Modal open={productModal} title={editingProduct ? "Edit Product" : "Add Product"} onClose={() => setProductModal(false)}>
        <form onSubmit={handleSaveProduct} className="space-y-3">
          <input required className="dtechel-input" placeholder="Product Name" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input required className="dtechel-input" placeholder="SKU" value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value.toUpperCase() })} />
            <input required className="dtechel-input" placeholder="Category" value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" step="0.01" required className="dtechel-input" placeholder="Cost ($)" value={productForm.unit_cost} onChange={(e) => setProductForm({ ...productForm, unit_cost: e.target.value })} />
            <input type="number" step="0.01" required className="dtechel-input" placeholder="Price ($)" value={productForm.unit_price} onChange={(e) => setProductForm({ ...productForm, unit_price: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setProductModal(false)} className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer">Cancel</button>
            <button type="submit" disabled={busy} className="btn-ember">{busy ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(deletingProduct)} title="Delete Product" onClose={() => setDeletingProduct(null)} maxWidth="max-w-sm">
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-secondary)]">Delete product <strong>{deletingProduct?.name}</strong>?</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeletingProduct(null)} className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer">Cancel</button>
            <button type="button" disabled={busy} onClick={handleDeleteProduct} className="px-4 py-2 rounded-md bg-[var(--accent-rose)] text-white text-sm font-medium cursor-pointer">Delete</button>
          </div>
        </div>
      </Modal>

      {/* Stock Modals */}
      <Modal open={stockModal} title="Record / Update Branch Stock" onClose={() => setStockModal(false)}>
        <form onSubmit={handleSaveStock} className="space-y-3">
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Branch</label>
            <select required className="dtechel-input" value={stockForm.branch} onChange={(e) => setStockForm({ ...stockForm, branch: e.target.value })}>
              <option value="">Select branch...</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name} ({b.location})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Product</label>
            <select required className="dtechel-input" value={stockForm.product} onChange={(e) => setStockForm({ ...stockForm, product: e.target.value })}>
              <option value="">Select product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Stock Quantity</label>
              <input type="number" min="0" required className="dtechel-input" value={stockForm.stock_quantity} onChange={(e) => setStockForm({ ...stockForm, stock_quantity: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Reorder Level</label>
              <input type="number" min="0" required className="dtechel-input" value={stockForm.reorder_level} onChange={(e) => setStockForm({ ...stockForm, reorder_level: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">Expiry Date (Optional)</label>
            <input type="date" className="dtechel-input" value={stockForm.expiry_date} onChange={(e) => setStockForm({ ...stockForm, expiry_date: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setStockModal(false)} className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer">Cancel</button>
            <button type="submit" disabled={busy} className="btn-ember">{busy ? "Saving..." : "Save Stock"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(deletingStock)} title="Delete Stock Record" onClose={() => setDeletingStock(null)} maxWidth="max-w-sm">
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-secondary)]">Delete stock for <strong>{deletingStock?.product_name}</strong> at <strong>{deletingStock?.branch_name}</strong>?</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeletingStock(null)} className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer">Cancel</button>
            <button type="button" disabled={busy} onClick={handleDeleteStock} className="px-4 py-2 rounded-md bg-[var(--accent-rose)] text-white text-sm font-medium cursor-pointer">Delete</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
