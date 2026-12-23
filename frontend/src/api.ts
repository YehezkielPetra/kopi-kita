import type {
  DynamicMenuResponse,
  FulfillmentType,
  OrderRecord,
  PaymentMethodCode,
  PaymentMethodInfo,
  User,
} from "./types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export function formatIdr(amount: number): string {
  const formatted = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `Rp ${formatted}`;
}

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) {
        message = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
      }
    } catch {
      // ignore non-json body
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export async function fetchMenu(params?: { category?: string; search?: string }): Promise<DynamicMenuResponse> {
  const qs = new URLSearchParams();
  if (params?.category && params.category !== "all") qs.set("category", params.category);
  if (params?.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return request<DynamicMenuResponse>(`/api/menu${suffix}`);
}

export async function fetchPaymentMethods(): Promise<PaymentMethodInfo[]> {
  return request<PaymentMethodInfo[]>("/api/payments/methods");
}

export async function loginUser(email: string, password: string): Promise<{ access_token: string; user: User }> {
  return request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function registerUser(payload: {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  email_opt_in: boolean;
  whatsapp_opt_in: boolean;
}): Promise<{ access_token: string; user: User }> {
  return request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updatePromoPreferences(
  payload: { phone?: string; email_opt_in?: boolean; whatsapp_opt_in?: boolean },
  token: string
): Promise<User> {
  return request(
    "/api/auth/preferences",
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    token
  );
}

export async function fetchMe(token: string): Promise<User> {
  return request("/api/auth/me", {}, token);
}

export async function createOrder(
  payload: {
    customer_name: string;
    customer_phone: string;
    is_guest: boolean;
    fulfillment_type: FulfillmentType;
    table_number: string | null;
    pickup_slot: string | null;
    notes: string;
    payment_method: PaymentMethodCode;
    items: {
      menu_item_id: number;
      quantity: number;
      customizations: {
        size: string;
        temperature: string | null;
        ice_level: string | null;
        sugar_level: string | null;
        milk: string | null;
        addons: string[];
        note: string;
      };
    }[];
  },
  token?: string | null
): Promise<OrderRecord> {
  return request<OrderRecord>(
    "/api/orders",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token
  );
}

export async function confirmPayment(paymentId: string): Promise<OrderRecord> {
  return request<OrderRecord>(`/api/payments/${paymentId}/confirm`, {
    method: "POST",
  });
}

export async function fetchMyOrders(token: string): Promise<OrderRecord[]> {
  return request<OrderRecord[]>("/api/orders/me", {}, token);
}
