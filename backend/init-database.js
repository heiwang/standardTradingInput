// Initialize SQLite database with schema
const { initDatabase, db } = require('./database');
const path = require('path');

async function initDB() {
    console.log('Creating database schema...');

    await initDatabase();

    // Create tables
    db.exec(`
-- Customers Table
CREATE TABLE IF NOT EXISTS customers (
    customer_id TEXT PRIMARY KEY,
    name_english TEXT,
    name_cantonese TEXT,
    phone_primary TEXT NOT NULL UNIQUE,
    phone_secondary TEXT,
    email TEXT,
    address_street TEXT,
    address_city TEXT,
    address_postal_code TEXT,
    delivery_area TEXT,
    delivery_notes TEXT,
    billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('daily-cash', 'semi-monthly', 'monthly')),
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Products Table
CREATE TABLE IF NOT EXISTS products (
    product_id TEXT PRIMARY KEY,
    name_english TEXT,
    name_cantonese TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('eggs', 'mushrooms', 'vegetables', 'other')),
    is_common_item INTEGER DEFAULT 0,
    current_base_cost REAL NOT NULL,
    default_price REAL NOT NULL,
    unit TEXT NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Product Cost History
CREATE TABLE IF NOT EXISTS product_cost_history (
    history_id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    cost REAL NOT NULL,
    effective_date TEXT NOT NULL DEFAULT (datetime('now')),
    notes TEXT
);

-- Product Price History
CREATE TABLE IF NOT EXISTS product_price_history (
    history_id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    price REAL NOT NULL,
    effective_date TEXT NOT NULL DEFAULT (datetime('now')),
    notes TEXT
);

-- Customer Pricing Overrides
CREATE TABLE IF NOT EXISTS customer_pricing (
    pricing_id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    custom_price REAL NOT NULL,
    effective_date TEXT DEFAULT (datetime('now')),
    notes TEXT,
    UNIQUE(customer_id, product_id)
);

-- Delivery Workers
CREATE TABLE IF NOT EXISTS delivery_workers (
    worker_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    default_delivery_area TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
);

-- Orders
CREATE TABLE IF NOT EXISTS orders (
    order_id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customers(customer_id),
    order_date TEXT NOT NULL,
    delivery_date TEXT NOT NULL,
    order_source TEXT NOT NULL CHECK (order_source IN ('phone', 'sms', 'voicemail', 'manual-entry', 'system')),
    original_message TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in-delivery', 'delivered', 'adjusted', 'cancelled')),
    assigned_worker_id TEXT REFERENCES delivery_workers(worker_id),
    delivery_sequence INTEGER,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Order Line Items
CREATE TABLE IF NOT EXISTS order_line_items (
    line_item_id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES products(product_id),
    quantity_ordered REAL NOT NULL,
    quantity_delivered REAL,
    price_per_unit REAL NOT NULL,
    cost_per_unit REAL NOT NULL,
    substitution_notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Delivery Routes
CREATE TABLE IF NOT EXISTS delivery_routes (
    route_id TEXT PRIMARY KEY,
    delivery_date TEXT NOT NULL,
    worker_id TEXT NOT NULL REFERENCES delivery_workers(worker_id),
    delivery_area TEXT,
    route_sequence TEXT,
    total_distance_km REAL,
    estimated_time_minutes INTEGER,
    status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in-progress', 'completed')),
    started_at TEXT,
    completed_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

-- SMS/Voicemail Inbox
CREATE TABLE IF NOT EXISTS message_inbox (
    message_id TEXT PRIMARY KEY,
    customer_phone TEXT NOT NULL,
    customer_id TEXT REFERENCES customers(customer_id),
    message_type TEXT NOT NULL CHECK (message_type IN ('sms', 'voicemail-transcription')),
    raw_message_text TEXT NOT NULL,
    parsed_items TEXT,
    confidence_score REAL,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'converted-to-order', 'ignored')),
    order_id TEXT REFERENCES orders(order_id),
    received_at TEXT DEFAULT (datetime('now')),
    processed_at TEXT
);

-- Billing Statements
CREATE TABLE IF NOT EXISTS billing_statements (
    statement_id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customers(customer_id),
    period_start_date TEXT NOT NULL,
    period_end_date TEXT NOT NULL,
    total_amount REAL NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'partially-paid', 'overdue')),
    amount_paid REAL DEFAULT 0,
    generated_at TEXT DEFAULT (datetime('now')),
    sent_at TEXT,
    due_date TEXT
);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
    payment_id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customers(customer_id),
    statement_id TEXT REFERENCES billing_statements(statement_id),
    amount REAL NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'cheque', 'e-transfer', 'other')),
    payment_date TEXT NOT NULL,
    cheque_number TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone_primary);
CREATE INDEX IF NOT EXISTS idx_customers_billing_cycle ON customers(billing_cycle);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_date ON orders(delivery_date);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_line_items_order ON order_line_items(order_id);
CREATE INDEX IF NOT EXISTS idx_message_inbox_status ON message_inbox(status);
CREATE INDEX IF NOT EXISTS idx_message_inbox_customer_phone ON message_inbox(customer_phone);
CREATE INDEX IF NOT EXISTS idx_billing_statements_customer ON billing_statements(customer_id);
CREATE INDEX IF NOT EXISTS idx_billing_statements_status ON billing_statements(payment_status);
CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_id);
`);

    console.log('✅ Database schema created successfully!');
    console.log(`📁 Database location: ${path.join(__dirname, 'delivery_system.db')}`);
}

initDB().catch(console.error);
