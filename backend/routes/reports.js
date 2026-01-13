// Reporting routes
const express = require('express');
const router = express.Router();
const { db } = require('../database');

// Daily summary report
router.get('/daily-summary', (req, res) => {
    try {
        const { date } = req.query;

        if (!date) {
            return res.status(400).json({ error: 'Date parameter is required' });
        }

        // Get all delivered orders for the date
        const orders = db.prepare(`
            SELECT o.*, c.name_cantonese
            FROM orders o
            JOIN customers c ON o.customer_id = c.customer_id
            WHERE o.delivery_date = ?
              AND o.status IN ('delivered', 'adjusted')
        `).all(date);

        if (orders.length === 0) {
            return res.json({
                date,
                total_orders: 0,
                total_revenue: 0,
                total_cost: 0,
                profit: 0,
                profit_margin: 0,
                by_category: {},
                adjustments_count: 0
            });
        }

        let total_revenue = 0;
        let total_cost = 0;
        const by_category = {};
        let adjustments_count = 0;

        // Process each order
        for (let order of orders) {
            const lineItems = db.prepare(`
                SELECT oli.*, p.category
                FROM order_line_items oli
                JOIN products p ON oli.product_id = p.product_id
                WHERE oli.order_id = ?
            `).all(order.order_id);

            if (order.status === 'adjusted') {
                adjustments_count++;
            }

            for (let item of lineItems) {
                const qty = item.quantity_delivered !== null ? item.quantity_delivered : item.quantity_ordered;
                const revenue = qty * item.price_per_unit;
                const cost = qty * item.cost_per_unit;

                total_revenue += revenue;
                total_cost += cost;

                // Group by category
                if (!by_category[item.category]) {
                    by_category[item.category] = {
                        revenue: 0,
                        cost: 0,
                        profit: 0
                    };
                }

                by_category[item.category].revenue += revenue;
                by_category[item.category].cost += cost;
                by_category[item.category].profit += (revenue - cost);
            }
        }

        const profit = total_revenue - total_cost;
        const profit_margin = total_revenue > 0 ? (profit / total_revenue * 100) : 0;

        res.json({
            date,
            total_orders: orders.length,
            total_revenue: Math.round(total_revenue * 100) / 100,
            total_cost: Math.round(total_cost * 100) / 100,
            profit: Math.round(profit * 100) / 100,
            profit_margin: Math.round(profit_margin * 10) / 10,
            by_category,
            adjustments_count
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Weekly/Monthly summary
router.get('/period-summary', (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        if (!start_date || !end_date) {
            return res.status(400).json({ error: 'start_date and end_date parameters are required' });
        }

        const orders = db.prepare(`
            SELECT o.*, c.name_cantonese
            FROM orders o
            JOIN customers c ON o.customer_id = c.customer_id
            WHERE o.delivery_date >= ?
              AND o.delivery_date <= ?
              AND o.status IN ('delivered', 'adjusted')
        `).all(start_date, end_date);

        let total_revenue = 0;
        let total_cost = 0;
        const daily_breakdown = {};
        const by_category = {};

        for (let order of orders) {
            const lineItems = db.prepare(`
                SELECT oli.*, p.category
                FROM order_line_items oli
                JOIN products p ON oli.product_id = p.product_id
                WHERE oli.order_id = ?
            `).all(order.order_id);

            // Initialize daily breakdown
            if (!daily_breakdown[order.delivery_date]) {
                daily_breakdown[order.delivery_date] = {
                    revenue: 0,
                    cost: 0,
                    profit: 0,
                    orders: 0
                };
            }

            daily_breakdown[order.delivery_date].orders++;

            for (let item of lineItems) {
                const qty = item.quantity_delivered !== null ? item.quantity_delivered : item.quantity_ordered;
                const revenue = qty * item.price_per_unit;
                const cost = qty * item.cost_per_unit;

                total_revenue += revenue;
                total_cost += cost;

                daily_breakdown[order.delivery_date].revenue += revenue;
                daily_breakdown[order.delivery_date].cost += cost;
                daily_breakdown[order.delivery_date].profit += (revenue - cost);

                if (!by_category[item.category]) {
                    by_category[item.category] = { revenue: 0, cost: 0, profit: 0 };
                }
                by_category[item.category].revenue += revenue;
                by_category[item.category].cost += cost;
                by_category[item.category].profit += (revenue - cost);
            }
        }

        const profit = total_revenue - total_cost;

        res.json({
            period: { start_date, end_date },
            total_orders: orders.length,
            total_revenue: Math.round(total_revenue * 100) / 100,
            total_cost: Math.round(total_cost * 100) / 100,
            profit: Math.round(profit * 100) / 100,
            profit_margin: total_revenue > 0 ? Math.round((profit / total_revenue * 100) * 10) / 10 : 0,
            daily_breakdown,
            by_category
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Top customers report
router.get('/top-customers', (req, res) => {
    try {
        const { start_date, end_date, limit = 10 } = req.query;

        if (!start_date || !end_date) {
            return res.status(400).json({ error: 'start_date and end_date parameters are required' });
        }

        const topCustomers = db.prepare(`
            SELECT
                c.customer_id,
                c.name_cantonese,
                c.name_english,
                COUNT(DISTINCT o.order_id) as order_count,
                SUM(
                    CASE
                        WHEN oli.quantity_delivered IS NOT NULL
                        THEN oli.quantity_delivered * oli.price_per_unit
                        ELSE oli.quantity_ordered * oli.price_per_unit
                    END
                ) as total_revenue
            FROM customers c
            JOIN orders o ON c.customer_id = o.customer_id
            JOIN order_line_items oli ON o.order_id = oli.order_id
            WHERE o.delivery_date >= ?
              AND o.delivery_date <= ?
              AND o.status IN ('delivered', 'adjusted')
            GROUP BY c.customer_id
            ORDER BY total_revenue DESC
            LIMIT ?
        `).all(start_date, end_date, parseInt(limit));

        res.json(topCustomers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Product performance report
router.get('/product-performance', (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        if (!start_date || !end_date) {
            return res.status(400).json({ error: 'start_date and end_date parameters are required' });
        }

        const productStats = db.prepare(`
            SELECT
                p.product_id,
                p.name_cantonese,
                p.name_english,
                p.category,
                p.unit,
                COUNT(DISTINCT o.order_id) as times_ordered,
                SUM(
                    CASE
                        WHEN oli.quantity_delivered IS NOT NULL
                        THEN oli.quantity_delivered
                        ELSE oli.quantity_ordered
                    END
                ) as total_quantity,
                SUM(
                    CASE
                        WHEN oli.quantity_delivered IS NOT NULL
                        THEN oli.quantity_delivered * oli.price_per_unit
                        ELSE oli.quantity_ordered * oli.price_per_unit
                    END
                ) as total_revenue,
                SUM(
                    CASE
                        WHEN oli.quantity_delivered IS NOT NULL
                        THEN oli.quantity_delivered * oli.cost_per_unit
                        ELSE oli.quantity_ordered * oli.cost_per_unit
                    END
                ) as total_cost
            FROM products p
            JOIN order_line_items oli ON p.product_id = oli.product_id
            JOIN orders o ON oli.order_id = o.order_id
            WHERE o.delivery_date >= ?
              AND o.delivery_date <= ?
              AND o.status IN ('delivered', 'adjusted')
            GROUP BY p.product_id
            ORDER BY total_revenue DESC
        `).all(start_date, end_date);

        // Calculate profit and margin for each product
        for (let product of productStats) {
            product.profit = product.total_revenue - product.total_cost;
            product.profit_margin = product.total_revenue > 0
                ? Math.round((product.profit / product.total_revenue * 100) * 10) / 10
                : 0;
        }

        res.json(productStats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
