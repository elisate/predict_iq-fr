const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export interface Business {
  id: number;
  name: string;
  code: string;
  industry: string;
  owner_name: string;
  email: string;
  is_active: boolean;
  branches_count: number;
  products_count: number;
  records_count: number;
  created_at: string;
}

export interface Branch {
  id: number;
  business: number;
  business_name: string;
  name: string;
  code: string;
  location: string;
  region: string;
  tier: string;
}

export interface Product {
  id: number;
  business: number;
  business_name: string;
  name: string;
  sku: string;
  category: string;
  unit_cost: string;
  unit_price: string;
  unit_margin: string;
  stock_quantity: number;
  reorder_level: number;
}

export interface BusinessRecord {
  id: number;
  business: number;
  branch: number;
  branch_name: string;
  branch_code: string;
  branch_location: string;
  product: number;
  product_name: string;
  product_sku: string;
  product_category: string;
  record_date: string;
  year: number;
  month: number;
  units_stocked: number;
  units_sold: number;
  marketing_spend: string;
  investment_amount: string;
  revenue: string;
  cost: string;
  profit: string;
  roi_percent: number;
  customer_ref: string;
  customer_phones?: string[];
  customer_national_id?: string;
  is_returning_customer: boolean;
  payment_method: string;
  purchase_channel: string;
  discount: string;
  notes: string;
}

export interface BranchSummary {
  branch_id: number;
  branch_code: string;
  branch_name: string;
  branch_location: string;
  region: string;
  branch_tier: string;
  total_predicted_revenue: number;
  total_predicted_expenses: number;
  total_predicted_profit: number;
  profit_margin_pct: number;
  branch_status: "PROFIT" | "LOSS";
  avg_sell_through_pct: number;
  retention_pct: number;
  customer_behavior_note: string;
  total_recommended_investment: number;
  branch_expected_roi_pct: number;
  top_product_name: string;
  top_product_category: string;
  top_product_predicted_profit: number;
  top_product_score: number;
}

export interface ProductPrediction {
  branch_id: number;
  branch_code: string;
  branch_name: string;
  branch_location: string;
  region: string;
  product_id: number;
  product_sku: string;
  product_name: string;
  category: string;
  last_month_profit: number;
  predicted_profit: number;
  outcome_status: "PROFIT" | "LOSS";
  action_recommendation: string;
  location_fit: string;
  sell_through_pct: number;
  profit_momentum: number;
  recommended_investment: number;
  expected_roi_pct: number;
  invest_probability: number;
  investment_score: number;
}

export interface PredictionResponse {
  business_id: number | null;
  horizon: "monthly" | "weekly";
  prediction_mode?: "ml_model" | "mathematical_analytics";
  months_recorded?: number;
  months_needed_for_ml?: number;
  target_period: string | null;
  target_label: string;
  data_sufficiency_warning: string | null;
  model_version: string;
  artifact_path: string;
  metrics: {
    r2_score?: number;
    mae?: number;
    invest_accuracy?: number;
    invest_precision?: number;
    invest_recall?: number;
    invest_f1?: number;
    num_samples?: number;
  };
  best_location: BranchSummary | null;
  branch_summaries: BranchSummary[];
  predictions: ProductPrediction[];
  narrative_insights: string[];
}

export interface ExpenseRecord {
  id: number;
  business: number;
  branch: number;
  branch_name: string;
  branch_location: string;
  expense_date: string;
  year: number;
  month: number;
  category: string;
  amount: string;
  other_income: string;
  notes: string;
}

export interface BranchStock {
  id: number;
  business: number;
  branch: number;
  branch_name: string;
  branch_location: string;
  product: number;
  product_name: string;
  product_sku: string;
  unit_cost: string;
  unit_price: string;
  stock_quantity: number;
  reorder_level: number;
  expiry_date: string | null;
  needs_reorder: boolean;
  updated_at: string;
}

export interface CustomerSummary {
  id: number;
  business: number;
  customer_ref: string;
  national_id: string;
  full_name: string;
  phones: string[];
  orders_count: number;
  total_spend: number;
  created_at: string;
}

export interface ExternalFactor {
  id: number;
  business: number | null;
  record_date: string;
  year: number;
  month: number;
  is_holiday_season: boolean;
  seasonal_index: number;
  inflation_rate: number;
  weather_condition: string;
  local_event: string;
  notes: string;
}

export interface IntelligenceResponse {
  available_years: number[];
  branch_rankings: Array<{
    branch_id: number;
    branch_code: string;
    branch_name: string;
    branch_location: string;
    total_revenue: number;
    total_expenses: number;
    net_profit: number;
    profit_margin_pct: number;
    sales_growth_pct: number;
    customer_retention_pct: number;
    inventory_turnover: number;
  }>;
  customer_segments: Array<{
    segment: string;
    transactions: number;
    avg_spend: number;
    avg_units: number;
    retention_pct: number;
  }>;
  channel_preferences: Array<{
    branch_name: string;
    preferred_category: string;
    primary_channel: string;
    primary_payment: string;
    returning_pct: number;
  }>;
  anomalies: Array<{
    period: string;
    branch_name: string;
    product_name: string;
    revenue: number;
    cost: number;
    profit: number;
    reason: string;
  }>;
  expense_breakdown: Array<{
    category: string;
    total_amount: number;
  }>;
  buying_speed: Array<{
    branch_name: string;
    units_per_day: number;
    orders_per_month: number;
    avg_basket_units: number;
    velocity: "Fast" | "Moderate" | "Slow";
  }>;
  top_customers: Array<{
    customer_ref: string;
    branch_name: string;
    orders_count: number;
    total_spend: number;
    avg_days_between_buys: number | null;
    preferred_category: string;
  }>;
}

export interface ModelTrainingRun {
  id: number;
  business: number | null;
  business_name: string | null;
  trained_at: string;
  num_records: number;
  num_training_samples: number;
  profit_r2: number;
  profit_mae: number;
  train_r2: number;
  invest_accuracy: number;
  train_accuracy: number;
  invest_precision: number;
  invest_recall: number;
  invest_f1: number;
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  fit_status: string;
  model_version: string;
  artifact_path: string;
  promoted: boolean;
  is_production: boolean;
  previous_r2: number | null;
  previous_mae: number | null;
  evaluation_summary: string;
  notes: string;
}

export interface AdminOverview {
  available_years: number[];
  total_businesses: number;
  total_branches: number;
  total_products: number;
  total_records: number;
  total_revenue: number;
  total_profit: number;
  businesses: Business[];
  recent_model_runs: ModelTrainingRun[];
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
    ...options,
  });
  if (res.status === 204) {
    return undefined as T;
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || JSON.stringify(data) || "Request failed");
  }
  return data as T;
}

export interface ApiRootInfo {
  service: string;
  database: string;
  database_connected: boolean;
  model_format: string;
  endpoints: Record<string, string>;
}

export const api = {
  getRoot: () => request<ApiRootInfo>("/"),
  getAdminOverview: (params?: { year?: number; month?: number }) => {
    const q = new URLSearchParams();
    if (params?.year) q.set("year", String(params.year));
    if (params?.month) q.set("month", String(params.month));
    const qs = q.toString();
    return request<AdminOverview>(qs ? `/admin/overview/?${qs}` : "/admin/overview/");
  },
  getBusinesses: () => request<{ count: number; businesses: Business[] }>("/businesses/"),
  createBusiness: (payload: Partial<Business>) =>
    request<Business>("/businesses/", { method: "POST", body: JSON.stringify(payload) }),
  updateBusiness: (id: number, payload: Partial<Business>) =>
    request<Business>(`/businesses/${id}/`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteBusiness: (id: number) =>
    request<void>(`/businesses/${id}/`, { method: "DELETE" }),

  getBranches: (businessId?: number) =>
    request<{ count: number; branches: Branch[] }>(
      businessId ? `/branches/?business_id=${businessId}` : "/branches/"
    ),
  createBranch: (payload: Partial<Branch>) =>
    request<Branch>("/branches/", { method: "POST", body: JSON.stringify(payload) }),
  updateBranch: (id: number, payload: Partial<Branch>) =>
    request<Branch>(`/branches/${id}/`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteBranch: (id: number) =>
    request<void>(`/branches/${id}/`, { method: "DELETE" }),

  getProducts: (businessId?: number) =>
    request<{ count: number; products: Product[] }>(
      businessId ? `/products/?business_id=${businessId}` : "/products/"
    ),
  createProduct: (payload: Partial<Product>) =>
    request<Product>("/products/", { method: "POST", body: JSON.stringify(payload) }),
  updateProduct: (id: number, payload: Partial<Product>) =>
    request<Product>(`/products/${id}/`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteProduct: (id: number) =>
    request<void>(`/products/${id}/`, { method: "DELETE" }),

  getStocks: (params: { business_id?: number; branch_id?: number; product_id?: number }) => {
    const q = new URLSearchParams();
    if (params.business_id) q.set("business_id", String(params.business_id));
    if (params.branch_id) q.set("branch_id", String(params.branch_id));
    if (params.product_id) q.set("product_id", String(params.product_id));
    return request<{ count: number; stocks: BranchStock[] }>(`/stocks/?${q.toString()}`);
  },
  getCustomers: (businessId?: number) =>
    request<{ customers: CustomerSummary[] }>(
      businessId ? `/customers/?business_id=${businessId}` : "/customers/"
    ),
  addCustomerPhone: (customerId: number, phoneNumber: string) =>
    request<CustomerSummary>(`/customers/${customerId}/add-phone/`, {
      method: "POST",
      body: JSON.stringify({ phone_number: phoneNumber }),
    }),
  lookupCustomer: (businessId: number, query: string) =>
    request<{
      found: boolean;
      customer: {
        id: number;
        customer_ref: string;
        national_id: string;
        full_name: string;
        phones: string[];
        orders_count: number;
        total_spend: number;
      } | null;
    }>(`/customers/lookup/?business_id=${businessId}&query=${encodeURIComponent(query)}`),
  saveStock: (payload: Record<string, unknown>) =>
    request<BranchStock>("/stocks/", { method: "POST", body: JSON.stringify(payload) }),
  deleteStock: (id: number) =>
    request<void>(`/stocks/${id}/`, { method: "DELETE" }),

  getExternalFactors: (businessId?: number) =>
    request<{ count: number; factors: ExternalFactor[] }>(
      businessId ? `/external-factors/?business_id=${businessId}` : "/external-factors/"
    ),
  createExternalFactor: (payload: Record<string, unknown>) =>
    request<ExternalFactor>("/external-factors/", { method: "POST", body: JSON.stringify(payload) }),
  deleteExternalFactor: (id: number) =>
    request<void>(`/external-factors/${id}/`, { method: "DELETE" }),

  getRecords: (params: { business_id?: number; branch_id?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params.business_id) q.set("business_id", String(params.business_id));
    if (params.branch_id) q.set("branch_id", String(params.branch_id));
    q.set("limit", String(params.limit ?? 2000));
    return request<{ total_count: number; records: BusinessRecord[] }>(`/records/?${q.toString()}`);
  },
  createRecord: (payload: Record<string, unknown>) =>
    request<{ status: string; record: BusinessRecord; message: string }>("/records/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateRecord: (id: number, payload: Record<string, unknown>) =>
    request<BusinessRecord>(`/records/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteRecord: (id: number) =>
    request<void>(`/records/${id}/`, { method: "DELETE" }),

  getPredictions: (params: {
    business_id?: number;
    branch_id?: number;
    year?: number;
    month?: number;
    horizon?: "monthly" | "weekly";
    mode?: "auto" | "ml" | "formula";
  }) => {
    const q = new URLSearchParams();
    if (params.business_id) q.set("business_id", String(params.business_id));
    if (params.branch_id) q.set("branch_id", String(params.branch_id));
    if (params.year) q.set("year", String(params.year));
    if (params.month) q.set("month", String(params.month));
    if (params.horizon) q.set("horizon", params.horizon);
    if (params.mode) q.set("mode", params.mode);
    return request<PredictionResponse>(`/predict/?${q.toString()}`);
  },

  retrainModel: (businessId?: number) =>
    request<{ status: string; training_run: ModelTrainingRun }>("/retrain/", {
      method: "POST",
      body: JSON.stringify({ business_id: businessId ?? null }),
    }),

  runMonthlyRetrain: () =>
    request<{
      status: string;
      results: Array<{
        business_id: number;
        business_code: string;
        status: string;
        promoted?: boolean;
        evaluation_summary?: string;
        reason?: string;
      }>;
    }>("/monthly-retrain/", { method: "POST", body: JSON.stringify({}) }),

  generateDataset: () =>
    request<{ status: string }>("/generate-dataset/", {
      method: "POST",
      body: JSON.stringify({ num_months: 24, reset_existing: true }),
    }),

  getModelRuns: (businessId?: number) =>
    request<{ runs: ModelTrainingRun[] }>(
      businessId ? `/model-runs/?business_id=${businessId}` : "/model-runs/"
    ),

  getExpenses: (params: { business_id?: number; branch_id?: number; category?: string }) => {
    const q = new URLSearchParams();
    if (params.business_id) q.set("business_id", String(params.business_id));
    if (params.branch_id) q.set("branch_id", String(params.branch_id));
    if (params.category) q.set("category", params.category);
    return request<{ total_count: number; expenses: ExpenseRecord[] }>(`/expenses/?${q.toString()}`);
  },
  createExpense: (payload: Record<string, unknown>) =>
    request<ExpenseRecord>("/expenses/", { method: "POST", body: JSON.stringify(payload) }),
  deleteExpense: (id: number) =>
    request<void>(`/expenses/${id}/`, { method: "DELETE" }),

  getIntelligence: (businessId?: number, year?: number, month?: number) => {
    const q = new URLSearchParams();
    if (businessId) q.set("business_id", String(businessId));
    if (year) q.set("year", String(year));
    if (month) q.set("month", String(month));
    const qs = q.toString();
    return request<IntelligenceResponse>(qs ? `/intelligence/?${qs}` : "/intelligence/");
  },

  getBiExportUrl: (params: {
    business_id?: number;
    year?: number;
    month?: number;
    format: "csv" | "json" | "powerbi_bundle" | "looker_bundle" | "pdf";
  }) => {
    const q = new URLSearchParams();
    q.set("export_format", params.format);
    if (params.business_id) q.set("business_id", String(params.business_id));
    if (params.year) q.set("year", String(params.year));
    if (params.month) q.set("month", String(params.month));
    return `${API_BASE}/bi/export/?${q.toString()}`;
  },

  getErpItems: (module: string, businessId?: number) =>
    request<{ count: number; items: Record<string, unknown>[] }>(
      businessId ? `/erp/${module}/?business_id=${businessId}` : `/erp/${module}/`
    ),
  createErpItem: (module: string, payload: Record<string, unknown>) =>
    request<Record<string, unknown>>(`/erp/${module}/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteErpItem: (module: string, id: number) =>
    request<void>(`/erp/${module}/${id}/`, { method: "DELETE" }),
};
