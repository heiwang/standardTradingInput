// Billing and payment routes
const express = require('express');
const router = express.Router();
const { db, uuidv4 } = require('../database');

// Get all billing statements
router.get('/statements', (req, res) => {
    try {
        const { customer_id, payment_status } = req.query;

        let query = `
            SELECT s.*, c.name_cantonese, c.name_english, c.address_street, c.billing_cycle
            FROM billing_statements s
            JOIN customers c ON s.customer_id = c.customer_id
            WHERE 1=1
        `;
        const params = [];

        if (customer_id) {
            query += ' AND s.customer_id = ?';
            params.push(customer_id);
        }

        if (payment_status) {
            query += ' AND s.payment_status = ?';
            params.push(payment_status);
        }

        query += ' ORDER BY s.generated_at DESC';

        const statements = db.prepare(query).all(...params);
        res.json(statements);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Generate billing statement for a customer and period
router.post('/statements/generate', (req, res) => {
    try {
        const { customer_id, period_start_date, period_end_date } = req.body;

        // Get all delivered orders in this period
        const orders = db.prepare(`
            SELECT o.*, c.billing_cycle
            FROM orders o
            JOIN customers c ON o.customer_id = c.customer_id
            WHERE o.customer_id = ?
              AND o.delivery_date >= ?
              AND o.delivery_date <= ?
              AND o.status IN ('delivered', 'adjusted')
        `).all(customer_id, period_start_date, period_end_date);

        if (orders.length === 0) {
            return res.status(400).json({ error: 'No delivered orders found for this period' });
        }

        // Calculate total
        let total_amount = 0;

        for (let order of orders) {
            const lineItems = db.prepare(`
                SELECT * FROM order_line_items WHERE order_id = ?
            `).all(order.order_id);

            for (let item of lineItems) {
                const qty = item.quantity_delivered !== null ? item.quantity_delivered : item.quantity_ordered;
                total_amount += qty * item.price_per_unit;
            }
        }

        // Create statement
        const statement_id = uuidv4();

        // Calculate due date (30 days from generation)
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 30);

        db.prepare(`
            INSERT INTO billing_statements (
                statement_id, customer_id, period_start_date, period_end_date,
                total_amount, due_date
            ) VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            statement_id,
            customer_id,
            period_start_date,
            period_end_date,
            total_amount,
            dueDate.toISOString().split('T')[0]
        );

        const newStatement = db.prepare(`
            SELECT s.*, c.name_cantonese, c.name_english, c.address_street
            FROM billing_statements s
            JOIN customers c ON s.customer_id = c.customer_id
            WHERE s.statement_id = ?
        `).get(statement_id);

        res.status(201).json(newStatement);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get statement details with orders
router.get('/statements/:statement_id', (req, res) => {
    try {
        const statement = db.prepare(`
            SELECT s.*, c.name_cantonese, c.name_english, c.phone_primary,
                   c.address_street, c.address_city, c.address_postal_code, c.billing_cycle
            FROM billing_statements s
            JOIN customers c ON s.customer_id = c.customer_id
            WHERE s.statement_id = ?
        `).get(req.params.statement_id);

        if (!statement) {
            return res.status(404).json({ error: 'Statement not found' });
        }

        // Get orders in this period
        const orders = db.prepare(`
            SELECT o.*, o.delivery_date
            FROM orders o
            WHERE o.customer_id = ?
              AND o.delivery_date >= ?
              AND o.delivery_date <= ?
              AND o.status IN ('delivered', 'adjusted')
            ORDER BY o.delivery_date ASC
        `).all(statement.customer_id, statement.period_start_date, statement.period_end_date);

        // Get line items for each order
        for (let order of orders) {
            order.line_items = db.prepare(`
                SELECT oli.*, p.name_cantonese, p.name_english, p.unit
                FROM order_line_items oli
                JOIN products p ON oli.product_id = p.product_id
                WHERE oli.order_id = ?
            `).all(order.order_id);

            let order_total = 0;
            for (let item of order.line_items) {
                const qty = item.quantity_delivered !== null ? item.quantity_delivered : item.quantity_ordered;
                order_total += qty * item.price_per_unit;
            }
            order.total = order_total;
        }

        statement.orders = orders;

        // Get payments for this statement
        statement.payments = db.prepare(`
            SELECT * FROM payments WHERE statement_id = ? ORDER BY payment_date DESC
        `).all(statement.statement_id);

        res.json(statement);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Mark statement as sent
router.put('/statements/:statement_id/send', (req, res) => {
    try {
        db.prepare(`
            UPDATE billing_statements SET
                sent_at = datetime('now')
            WHERE statement_id = ?
        `).run(req.params.statement_id);

        res.json({ message: 'Statement marked as sent' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Record payment
router.post('/payments', (req, res) => {
    try {
        const {
            customer_id,
            statement_id,
            amount,
            payment_method,
            payment_date,
            cheque_number,
            notes
        } = req.body;

        const payment_id = uuidv4();

        db.prepare(`
            INSERT INTO payments (
                payment_id, customer_id, statement_id, amount,
                payment_method, payment_date, cheque_number, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            payment_id,
            customer_id,
            statement_id,
            amount,
            payment_method,
            payment_date,
            cheque_number,
            notes
        );

        // Update statement payment status if statement_id provided
        if (statement_id) {
            const statement = db.prepare('SELECT * FROM billing_statements WHERE statement_id = ?').get(statement_id);

            const totalPaid = db.prepare(`
                SELECT SUM(amount) as total FROM payments WHERE statement_id = ?
            `).get(statement_id);

            const amountPaid = totalPaid.total || 0;

            let paymentStatus = 'pending';
            if (amountPaid >= statement.total_amount) {
                paymentStatus = 'paid';
            } else if (amountPaid > 0) {
                paymentStatus = 'partially-paid';
            }

            db.prepare(`
                UPDATE billing_statements SET
                    amount_paid = ?,
                    payment_status = ?
                WHERE statement_id = ?
            `).run(amountPaid, paymentStatus, statement_id);
        }

        const newPayment = db.prepare('SELECT * FROM payments WHERE payment_id = ?').get(payment_id);
        res.status(201).json(newPayment);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get customer payment history
router.get('/payments/customer/:customer_id', (req, res) => {
    try {
        const payments = db.prepare(`
            SELECT p.*, s.period_start_date, s.period_end_date, s.total_amount as statement_total
            FROM payments p
            LEFT JOIN billing_statements s ON p.statement_id = s.statement_id
            WHERE p.customer_id = ?
            ORDER BY p.payment_date DESC
        `).all(req.params.customer_id);

        res.json(payments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get outstanding balances report
router.get('/outstanding', (req, res) => {
    try {
        const outstanding = db.prepare(`
            SELECT
                c.customer_id,
                c.name_cantonese,
                c.name_english,
                c.phone_primary,
                c.billing_cycle,
                SUM(s.total_amount - COALESCE(s.amount_paid, 0)) as outstanding_balance,
                COUNT(s.statement_id) as unpaid_statements
            FROM customers c
            JOIN billing_statements s ON c.customer_id = s.customer_id
            WHERE s.payment_status IN ('pending', 'partially-paid', 'overdue')
            GROUP BY c.customer_id
            HAVING outstanding_balance > 0
            ORDER BY outstanding_balance DESC
        `).all();

        res.json(outstanding);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
