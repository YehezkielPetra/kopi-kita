-- Kopi Kita PostgreSQL Schema
-- Designed for PostgreSQL 16+

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(32) NOT NULL DEFAULT '',
    password_hash VARCHAR(255) NOT NULL,
    loyalty_points INTEGER NOT NULL DEFAULT 0,
    email_opt_in BOOLEAN NOT NULL DEFAULT TRUE,
    whatsapp_opt_in BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(80) NOT NULL,
    description VARCHAR(200) NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS menu_items (
    id SERIAL PRIMARY KEY,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    slug VARCHAR(80) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    roast_note VARCHAR(120) NOT NULL DEFAULT '',
    origin VARCHAR(80) NOT NULL DEFAULT '',
    base_price_idr INTEGER NOT NULL CHECK (base_price_idr >= 0),
    drink_type VARCHAR(32) NOT NULL DEFAULT 'espresso',
    accent_hex VARCHAR(16) NOT NULL DEFAULT '#6b4226',
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    is_signature BOOLEAN NOT NULL DEFAULT FALSE,
    supports_temp BOOLEAN NOT NULL DEFAULT TRUE,
    supports_ice BOOLEAN NOT NULL DEFAULT TRUE,
    supports_sugar BOOLEAN NOT NULL DEFAULT TRUE,
    supports_milk BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS modifier_groups (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(80) NOT NULL,
    selection_type VARCHAR(16) NOT NULL CHECK (selection_type IN ('single', 'multiple')),
    required BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS modifier_options (
    id SERIAL PRIMARY KEY,
    group_id INTEGER NOT NULL REFERENCES modifier_groups(id) ON DELETE CASCADE,
    slug VARCHAR(64) NOT NULL,
    label VARCHAR(80) NOT NULL,
    price_delta_idr INTEGER NOT NULL DEFAULT 0,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE (group_id, slug)
);

CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_code VARCHAR(24) NOT NULL UNIQUE,
    queue_number INTEGER NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_phone VARCHAR(32) NOT NULL DEFAULT '',
    is_guest BOOLEAN NOT NULL DEFAULT TRUE,
    fulfillment_type VARCHAR(16) NOT NULL CHECK (fulfillment_type IN ('dine_in', 'take_away')),
    table_number VARCHAR(16),
    pickup_slot VARCHAR(32),
    notes TEXT NOT NULL DEFAULT '',
    subtotal_idr INTEGER NOT NULL,
    tax_idr INTEGER NOT NULL,
    total_idr INTEGER NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'awaiting_payment',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id INTEGER REFERENCES menu_items(id) ON DELETE SET NULL,
    item_name VARCHAR(120) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price_idr INTEGER NOT NULL,
    customizations_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    line_total_idr INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    method VARCHAR(24) NOT NULL CHECK (method IN ('qris', 'gopay', 'ovo', 'dana', 'shopeepay', 'bca_va')),
    provider_ref VARCHAR(64) NOT NULL UNIQUE,
    amount_idr INTEGER NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'failed')),
    payment_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    expires_at TIMESTAMPTZ NOT NULL,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
