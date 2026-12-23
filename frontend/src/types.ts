export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  loyalty_points: number;
  email_opt_in: boolean;
  whatsapp_opt_in: boolean;
}

export interface ModifierOption {
  id: number;
  slug: string;
  label: string;
  price_delta_idr: number;
  is_default: boolean;
}

export interface ModifierGroup {
  id: number;
  slug: "size" | "temperature" | "ice_level" | "sugar_level" | "milk" | "addons" | string;
  name: string;
  selection_type: "single" | "multiple";
  required: boolean;
  options: ModifierOption[];
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  item_count: number;
}

export interface MenuItem {
  id: number;
  category_id: number;
  category_slug: string;
  category_name: string;
  slug: string;
  name: string;
  description: string;
  roast_note: string;
  origin: string;
  base_price_idr: number;
  drink_type: "aren" | "pandan" | "latte" | "americano" | "filter" | "matcha" | "chocolate" | "pastry" | string;
  accent_hex: string;
  is_available: boolean;
  is_signature: boolean;
  supports_temp: boolean;
  supports_ice: boolean;
  supports_sugar: boolean;
  supports_milk: boolean;
}

export interface DynamicMenuResponse {
  categories: Category[];
  items: MenuItem[];
  modifier_groups: ModifierGroup[];
}

export interface Customizations {
  size: string;
  temperature: string | null;
  ice_level: string | null;
  sugar_level: string | null;
  milk: string | null;
  addons: string[];
  note: string;
}

export interface CartEntry {
  key: string;
  item: MenuItem;
  quantity: number;
  unit_price_idr: number;
  customizations: Customizations;
  summary_labels: string[];
}

export type FulfillmentType = "dine_in" | "take_away";

export type PaymentMethodCode = "qris" | "gopay" | "ovo" | "dana" | "shopeepay" | "bca_va";

export interface PaymentMethodInfo {
  code: PaymentMethodCode;
  name: string;
  category: string;
  fee_idr: number;
  eta_label: string;
  description: string;
}

export interface PaymentSession {
  id: string;
  order_id: string;
  method: PaymentMethodCode;
  provider_ref: string;
  amount_idr: number;
  status: "pending" | "paid" | "expired" | "failed";
  payment_payload: Record<string, string>;
  expires_at: string;
  paid_at: string | null;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  queue_number: number;
  customer_name: string;
  customer_phone: string;
  is_guest: boolean;
  fulfillment_type: FulfillmentType;
  table_number: string | null;
  pickup_slot: string | null;
  notes: string;
  subtotal_idr: number;
  tax_idr: number;
  total_idr: number;
  status: string;
  created_at: string;
  items: {
    id: number;
    menu_item_id: number | null;
    item_name: string;
    quantity: number;
    unit_price_idr: number;
    customizations: Customizations;
    line_total_idr: number;
  }[];
  payment: PaymentSession | null;
}
