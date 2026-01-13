-- Delivery System Database Schema
-- PostgreSQL Database

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Customers Table
CREATE TABLE customers (
    customer_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_english VARCHAR(255),
    name_cantonese VARCHAR(255),
    phone_primary VARCHAR(20) NOT NULL UNIQUE,
    phone_secondary VARCHAR(20),
    email VARCHAR(255),
    address_street VARCHAR(255),
    address_city VARCHAR(100),
    address_postal_code VARCHAR(20),
    delivery_area VARCHAR(100),
    delivery_notes TEXT,
    billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('daily-cash', 'semi-monthly', 'monthly')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products Table
CREATE TABLE products (
    product_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_english VARCHAR(255),
    name_cantonese VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('eggs', 'mushrooms', 'vegetables', 'other')),
    is_common_item BOOLEAN DEFAULT false,
    current_base_cost DECIMAL(10, 2) NOT NULL,
    default_price DECIMAL(10, 2) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Product Cost History
CREATE TABLE product_cost_history (
    history_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    cost DECIMAL(10, 2) NOT NULL,
    effective_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

-- Product Price History
CREATE TABLE product_price_history (
    history_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    price DECIMAL(10, 2) NOT NULL,
    effective_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

-- Customer Pricing Overrides
CREATE TABLE customer_pricing (
    pricing_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    custom_price DECIMAL(10, 2) NOT NULL,
    effective_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    UNIQUE(customer_id, product_id)
);

-- Delivery Workers
CREATE TABLE delivery_workers (
    worker_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    default_delivery_area VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders
CREATE TABLE orders (
    order_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(customer_id),
    order_date DATE NOT NULL,
    delivery_date DATE NOT NULL,
    order_source VARCHAR(50) NOT NULL CHECK (order_source IN ('phone', 'sms', 'voicemail', 'manual-entry', 'system')),
    original_message TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in-delivery', 'delivered', 'adjusted', 'cancelled')),
    assigned_worker_id UUID REFERENCES delivery_workers(worker_id),
    delivery_sequence INTEGER,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Order Line Items
CREATE TABLE order_line_items (
    line_item_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(product_id),
    quantity_ordered DECIMAL(10, 2) NOT NULL,
    quantity_delivered DECIMAL(10, 2),
    price_per_unit DECIMAL(10, 2) NOT NULL,
    cost_per_unit DECIMAL(10, 2) NOT NULL,
    substitution_notes TEXT,
    line_total_revenue DECIMAL(10, 2) GENERATED ALWAYS AS (COALESCE(quantity_delivered, quantity_ordered) * price_per_unit) STORED,
    line_total_cost DECIMAL(10, 2) GENERATED ALWAYS AS (COALESCE(quantity_delivered, quantity_ordered) * cost_per_unit) STORED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Delivery Routes
CREATE TABLE delivery_routes (
    route_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    delivery_date DATE NOT NULL,
    worker_id UUID NOT NULL REFERENCES delivery_workers(worker_id),
    delivery_area VARCHAR(100),
    route_sequence JSONB,
    total_distance_km DECIMAL(10, 2),
    estimated_time_minutes INTEGER,
    status VARCHAR(50) NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in-progress', 'completed')),
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SMS/Voicemail Inbox
CREATE TABLE message_inbox (
    message_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_phone VARCHAR(20) NOT NULL,
    customer_id UUID REFERENCES customers(customer_id),
    message_type VARCHAR(50) NOT NULL CHECK (message_type IN ('sms', 'voicemail-transcription')),
    raw_message_text TEXT NOT NULL,
    parsed_items JSONB,
    confidence_score DECIMAL(3, 2),
    status VARCHAR(50) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'converted-to-order', 'ignored')),
    order_id UUID REFERENCES orders(order_id),
    received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP
);

-- Billing Statements
CREATE TABLE billing_statements (
    statement_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(customer_id),
    period_start_date DATE NOT NULL,
    period_end_date DATE NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'partially-paid', 'overdue')),
    amount_paid DECIMAL(10, 2) DEFAULT 0,
    amount_outstanding DECIMAL(10, 2) GENERATED ALWAYS AS (total_amount - COALESCE(amount_paid, 0)) STORED,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMP,
    due_date DATE
);

-- Payments
CREATE TABLE payments (
    payment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(customer_id),
    statement_id UUID REFERENCES billing_statements(statement_id),
    amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL CHECK (payment_method IN ('cash', 'cheque', 'e-transfer', 'other')),
    payment_date DATE NOT NULL,
    cheque_number VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_customers_phone ON customers(phone_primary);
CREATE INDEX idx_customers_billing_cycle ON customers(billing_cycle);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_delivery_date ON orders(delivery_date);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_order_line_items_order ON order_line_items(order_id);
CREATE INDEX idx_message_inbox_status ON message_inbox(status);
CREATE INDEX idx_message_inbox_customer_phone ON message_inbox(customer_phone);
CREATE INDEX idx_billing_statements_customer ON billing_statements(customer_id);
CREATE INDEX idx_billing_statements_status ON billing_statements(payment_status);
CREATE INDEX idx_payments_customer ON payments(customer_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_order_line_items_updated_at BEFORE UPDATE ON order_line_items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
