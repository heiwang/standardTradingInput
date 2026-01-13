// Delivery route planning and optimization
const express = require('express');
const router = express.Router();
const { db, uuidv4 } = require('../database');

// Get routes for a specific date
router.get('/', (req, res) => {
    try {
        const { delivery_date } = req.query;

        let query = 'SELECT * FROM delivery_routes';
        const params = [];

        if (delivery_date) {
            query += ' WHERE delivery_date = ?';
            params.push(delivery_date);
        }

        query += ' ORDER BY delivery_date DESC, created_at DESC';

        const routes = db.prepare(query).all(...params);
        res.json(routes);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all workers
router.get('/workers', (req, res) => {
    try {
        const workers = db.prepare('SELECT * FROM delivery_workers WHERE is_active = 1').all();
        res.json(workers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create worker
router.post('/workers', (req, res) => {
    try {
        const { name, phone, default_delivery_area } = req.body;
        const worker_id = uuidv4();

        db.prepare(`
            INSERT INTO delivery_workers (worker_id, name, phone, default_delivery_area)
            VALUES (?, ?, ?, ?)
        `).run(worker_id, name, phone, default_delivery_area);

        const newWorker = db.prepare('SELECT * FROM delivery_workers WHERE worker_id = ?').get(worker_id);
        res.status(201).json(newWorker);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Auto-assign orders to workers and optimize routes
router.post('/optimize', (req, res) => {
    try {
        const { delivery_date, worker_assignments } = req.body;
        // worker_assignments: [{ worker_id, order_ids: [] }]

        const optimizedRoutes = [];

        for (let assignment of worker_assignments) {
            const route_id = uuidv4();

            // Get worker info
            const worker = db.prepare('SELECT * FROM delivery_workers WHERE worker_id = ?').get(assignment.worker_id);

            // Get orders with addresses
            const orders = db.prepare(`
                SELECT o.*, c.address_street, c.address_city, c.delivery_notes
                FROM orders o
                JOIN customers c ON o.customer_id = c.customer_id
                WHERE o.order_id IN (${assignment.order_ids.map(() => '?').join(',')})
            `).all(...assignment.order_ids);

            // Simple optimization: order by address (in real implementation, use Google Maps API)
            // For now, just assign sequence numbers
            const optimizedSequence = assignment.order_ids.map((order_id, index) => ({
                order_id,
                sequence: index + 1
            }));

            // Create route
            db.prepare(`
                INSERT INTO delivery_routes (
                    route_id, delivery_date, worker_id, delivery_area,
                    route_sequence, status
                ) VALUES (?, ?, ?, ?, ?, ?)
            `).run(
                route_id,
                delivery_date,
                assignment.worker_id,
                worker.default_delivery_area,
                JSON.stringify(optimizedSequence),
                'planned'
            );

            // Update orders with worker assignment and sequence
            for (let item of optimizedSequence) {
                db.prepare(`
                    UPDATE orders SET
                        assigned_worker_id = ?,
                        delivery_sequence = ?,
                        status = 'confirmed'
                    WHERE order_id = ?
                `).run(assignment.worker_id, item.sequence, item.order_id);
            }

            optimizedRoutes.push({
                route_id,
                worker_id: assignment.worker_id,
                worker_name: worker.name,
                order_count: assignment.order_ids.length,
                sequence: optimizedSequence
            });
        }

        res.json({ message: 'Routes optimized successfully', routes: optimizedRoutes });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get route details with orders
router.get('/:route_id', (req, res) => {
    try {
        const route = db.prepare('SELECT * FROM delivery_routes WHERE route_id = ?').get(req.params.route_id);

        if (!route) {
            return res.status(404).json({ error: 'Route not found' });
        }

        // Parse route sequence
        const sequence = JSON.parse(route.route_sequence || '[]');
        const orderIds = sequence.map(s => s.order_id);

        if (orderIds.length > 0) {
            // Get orders in sequence
            const orders = db.prepare(`
                SELECT o.*, c.name_cantonese, c.name_english, c.phone_primary,
                       c.address_street, c.address_city, c.delivery_notes
                FROM orders o
                JOIN customers c ON o.customer_id = c.customer_id
                WHERE o.order_id IN (${orderIds.map(() => '?').join(',')})
            `).all(...orderIds);

            // Add line items to each order
            for (let order of orders) {
                order.line_items = db.prepare(`
                    SELECT oli.*, p.name_cantonese, p.name_english, p.unit
                    FROM order_line_items oli
                    JOIN products p ON oli.product_id = p.product_id
                    WHERE oli.order_id = ?
                `).all(order.order_id);

                // Find sequence number
                const seqItem = sequence.find(s => s.order_id === order.order_id);
                order.sequence = seqItem ? seqItem.sequence : 0;
            }

            // Sort by sequence
            orders.sort((a, b) => a.sequence - b.sequence);

            route.orders = orders;
        } else {
            route.orders = [];
        }

        res.json(route);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update route status
router.put('/:route_id/status', (req, res) => {
    try {
        const { status } = req.body; // 'in-progress', 'completed'

        const updates = ['status = ?'];
        const params = [status];

        if (status === 'in-progress') {
            updates.push('started_at = datetime(\'now\')');
        } else if (status === 'completed') {
            updates.push('completed_at = datetime(\'now\')');
        }

        params.push(req.params.route_id);

        db.prepare(`
            UPDATE delivery_routes SET ${updates.join(', ')}
            WHERE route_id = ?
        `).run(...params);

        res.json({ message: 'Route status updated' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
