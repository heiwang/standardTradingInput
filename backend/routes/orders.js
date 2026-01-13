// Order management routes
const express = require('express');
const router = express.Router();
const { db, uuidv4, calculateLineTotal } = require('../database');

// Helper function to get price for customer and product
function getPrice(customer_id, product_id) {
    // Check for custom pricing first
    const customPrice = db.prepare(`
        SELECT custom_price FROM customer_pricing
        WHERE customer_id = ? AND product_id = ?
    `).get(customer_id, product_id);

    if (customPrice) {
        return customPrice.custom_price;
    }

    // Otherwise use default price
    const product = db.prepare('SELECT default_price FROM products WHERE product_id = ?').get(product_id);
    return product ? product.default_price : null;
}

// Get all orders
router.get('/', (req, res) => {
    try {
        const { delivery_date, customer_id, status } = req.query;
        let query = `
            SELECT o.*, c.name_cantonese, c.name_english, c.address_street
            FROM orders o
            JOIN customers c ON o.customer_id = c.customer_id
            WHERE 1=1
        `;
        const params = [];

        if (delivery_date) {
            query += ' AND o.delivery_date = ?';
            params.push(delivery_date);
        }

        if (customer_id) {
            query += ' AND o.customer_id = ?';
            params.push(customer_id);
        }

        if (status) {
            query += ' AND o.status = ?';
            params.push(status);
        }

        query += ' ORDER BY o.delivery_date DESC, o.created_at DESC';

        const orders = db.prepare(query).all(...params);

        // Get line items for each order
        for (let order of orders) {
            order.line_items = db.prepare(`
                SELECT oli.*, p.name_cantonese, p.name_english, p.unit
                FROM order_line_items oli
                JOIN products p ON oli.product_id = p.product_id
                WHERE oli.order_id = ?
            `).all(order.order_id);

            // Calculate totals
            let total_revenue = 0;
            let total_cost = 0;
            for (let item of order.line_items) {
                const qty = item.quantity_delivered !== null ? item.quantity_delivered : item.quantity_ordered;
                total_revenue += qty * item.price_per_unit;
                total_cost += qty * item.cost_per_unit;
            }
            order.total_revenue = total_revenue;
            order.total_cost = total_cost;
            order.profit = total_revenue - total_cost;
        }

        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get order by ID
router.get('/:id', (req, res) => {
    try {
        const order = db.prepare(`
            SELECT o.*, c.name_cantonese, c.name_english, c.phone_primary, c.address_street, c.address_city
            FROM orders o
            JOIN customers c ON o.customer_id = c.customer_id
            WHERE o.order_id = ?
        `).get(req.params.id);

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        // Get line items
        order.line_items = db.prepare(`
            SELECT oli.*, p.name_cantonese, p.name_english, p.unit
            FROM order_line_items oli
            JOIN products p ON oli.product_id = p.product_id
            WHERE oli.order_id = ?
        `).all(req.params.id);

        // Calculate totals
        let total_revenue = 0;
        let total_cost = 0;
        for (let item of order.line_items) {
            const qty = item.quantity_delivered !== null ? item.quantity_delivered : item.quantity_ordered;
            total_revenue += qty * item.price_per_unit;
            total_cost += qty * item.cost_per_unit;
        }
        order.total_revenue = total_revenue;
        order.total_cost = total_cost;
        order.profit = total_revenue - total_cost;

        res.json(order);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new order
router.post('/', (req, res) => {
    try {
        const {
            customer_id,
            delivery_date,
            order_source,
            original_message,
            line_items,
            notes
        } = req.body;

        const order_id = uuidv4();
        const order_date = new Date().toISOString().split('T')[0];

        // Create order
        const orderStmt = db.prepare(`
            INSERT INTO orders (
                order_id, customer_id, order_date, delivery_date,
                order_source, original_message, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        orderStmt.run(order_id, customer_id, order_date, delivery_date, order_source, original_message, notes);

        // Create line items
        for (let item of line_items) {
            const line_item_id = uuidv4();

            // Get price and cost for this customer-product combination
            const price = getPrice(customer_id, item.product_id);
            const product = db.prepare('SELECT current_base_cost FROM products WHERE product_id = ?').get(item.product_id);

            const lineItemStmt = db.prepare(`
                INSERT INTO order_line_items (
                    line_item_id, order_id, product_id, quantity_ordered,
                    price_per_unit, cost_per_unit
                ) VALUES (?, ?, ?, ?, ?, ?)
            `);

            lineItemStmt.run(
                line_item_id, order_id, item.product_id, item.quantity,
                price, product.current_base_cost
            );
        }

        // Return created order
        const newOrder = db.prepare(`
            SELECT o.*, c.name_cantonese, c.name_english
            FROM orders o
            JOIN customers c ON o.customer_id = c.customer_id
            WHERE o.order_id = ?
        `).get(order_id);

        newOrder.line_items = db.prepare(`
            SELECT oli.*, p.name_cantonese, p.name_english, p.unit
            FROM order_line_items oli
            JOIN products p ON oli.product_id = p.product_id
            WHERE oli.order_id = ?
        `).all(order_id);

        res.status(201).json(newOrder);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update order line item (for delivery adjustments)
router.put('/line-items/:line_item_id', (req, res) => {
    try {
        const { quantity_delivered, substitution_notes } = req.body;

        const stmt = db.prepare(`
            UPDATE order_line_items SET
                quantity_delivered = ?,
                substitution_notes = ?,
                updated_at = datetime('now')
            WHERE line_item_id = ?
        `);

        stmt.run(quantity_delivered, substitution_notes, req.params.line_item_id);

        // Update parent order status to 'adjusted'
        const lineItem = db.prepare('SELECT order_id FROM order_line_items WHERE line_item_id = ?')
            .get(req.params.line_item_id);

        db.prepare(`UPDATE orders SET status = 'adjusted', updated_at = datetime('now') WHERE order_id = ?`)
            .run(lineItem.order_id);

        res.json({ message: 'Line item updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Mark order as delivered
router.post('/:id/deliver', (req, res) => {
    try {
        const { signature_data } = req.body; // Base64 signature image

        const stmt = db.prepare(`
            UPDATE orders SET
                status = 'delivered',
                updated_at = datetime('now')
            WHERE order_id = ?
        `);

        stmt.run(req.params.id);

        // TODO: Save signature data if needed

        res.json({ message: 'Order marked as delivered' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete order
router.delete('/:id', (req, res) => {
    try {
        // Delete line items (cascade should handle this, but being explicit)
        db.prepare('DELETE FROM order_line_items WHERE order_id = ?').run(req.params.id);

        // Delete order
        db.prepare('DELETE FROM orders WHERE order_id = ?').run(req.params.id);

        res.json({ message: 'Order deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
