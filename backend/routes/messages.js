// SMS/Voicemail message handling routes
const express = require('express');
const router = express.Router();
const { db, uuidv4 } = require('../database');
const { parseMessage } = require('../utils/message-parser');

// Get all messages in inbox
router.get('/', (req, res) => {
    try {
        const { status } = req.query;
        let query = `
            SELECT m.*, c.name_cantonese, c.name_english
            FROM message_inbox m
            LEFT JOIN customers c ON m.customer_id = c.customer_id
            WHERE 1=1
        `;
        const params = [];

        if (status) {
            query += ' AND m.status = ?';
            params.push(status);
        }

        query += ' ORDER BY m.received_at DESC';

        const messages = db.prepare(query).all(...params);
        res.json(messages);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Receive SMS webhook (simulated for now)
router.post('/receive-sms', async (req, res) => {
    try {
        const { from, body } = req.body; // from = phone number, body = message text

        const message_id = uuidv4();

        // Try to match customer by phone
        const customer = db.prepare('SELECT customer_id FROM customers WHERE phone_primary = ?').get(from);

        // Parse message
        const parsedResult = await parseMessage(body, customer ? customer.customer_id : null);

        // Save to inbox
        const stmt = db.prepare(`
            INSERT INTO message_inbox (
                message_id, customer_phone, customer_id, message_type,
                raw_message_text, parsed_items, confidence_score
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            message_id,
            from,
            customer ? customer.customer_id : null,
            'sms',
            body,
            JSON.stringify(parsedResult.items),
            parsedResult.confidence
        );

        // If high confidence and customer found, auto-create draft order
        if (parsedResult.confidence >= 0.85 && customer) {
            const order_id = uuidv4();
            const order_date = new Date().toISOString().split('T')[0];
            const delivery_date = parsedResult.delivery_date || getNextBusinessDay();

            db.prepare(`
                INSERT INTO orders (
                    order_id, customer_id, order_date, delivery_date,
                    order_source, original_message, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(order_id, customer.customer_id, order_date, delivery_date, 'sms', body, 'pending');

            // Add line items
            for (let item of parsedResult.items) {
                const line_item_id = uuidv4();

                // Get price and cost
                const customPrice = db.prepare(`
                    SELECT custom_price FROM customer_pricing
                    WHERE customer_id = ? AND product_id = ?
                `).get(customer.customer_id, item.product_id);

                const product = db.prepare(`
                    SELECT default_price, current_base_cost FROM products WHERE product_id = ?
                `).get(item.product_id);

                const price = customPrice ? customPrice.custom_price : product.default_price;

                db.prepare(`
                    INSERT INTO order_line_items (
                        line_item_id, order_id, product_id, quantity_ordered,
                        price_per_unit, cost_per_unit
                    ) VALUES (?, ?, ?, ?, ?, ?)
                `).run(line_item_id, order_id, item.product_id, item.quantity, price, product.current_base_cost);
            }

            // Update message with order_id
            db.prepare('UPDATE message_inbox SET order_id = ?, status = ? WHERE message_id = ?')
                .run(order_id, 'converted-to-order', message_id);

            res.json({ message: 'SMS received and order created', message_id, order_id });
        } else {
            res.json({ message: 'SMS received, requires review', message_id, confidence: parsedResult.confidence });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Manually review and convert message to order
router.post('/:message_id/convert-to-order', (req, res) => {
    try {
        const { customer_id, delivery_date, line_items } = req.body;

        const message = db.prepare('SELECT * FROM message_inbox WHERE message_id = ?').get(req.params.message_id);

        if (!message) {
            return res.status(404).json({ error: 'Message not found' });
        }

        // Create order
        const order_id = uuidv4();
        const order_date = new Date().toISOString().split('T')[0];

        db.prepare(`
            INSERT INTO orders (
                order_id, customer_id, order_date, delivery_date,
                order_source, original_message, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(order_id, customer_id, order_date, delivery_date, message.message_type, message.raw_message_text, 'pending');

        // Add line items
        for (let item of line_items) {
            const line_item_id = uuidv4();

            // Get price and cost
            const customPrice = db.prepare(`
                SELECT custom_price FROM customer_pricing
                WHERE customer_id = ? AND product_id = ?
            `).get(customer_id, item.product_id);

            const product = db.prepare(`
                SELECT default_price, current_base_cost FROM products WHERE product_id = ?
            `).get(item.product_id);

            const price = customPrice ? customPrice.custom_price : product.default_price;

            db.prepare(`
                INSERT INTO order_line_items (
                    line_item_id, order_id, product_id, quantity_ordered,
                    price_per_unit, cost_per_unit
                ) VALUES (?, ?, ?, ?, ?, ?)
            `).run(line_item_id, order_id, item.product_id, item.quantity, price, product.current_base_cost);
        }

        // Update message status
        db.prepare(`
            UPDATE message_inbox SET
                customer_id = ?,
                order_id = ?,
                status = 'converted-to-order',
                processed_at = datetime('now')
            WHERE message_id = ?
        `).run(customer_id, order_id, req.params.message_id);

        res.json({ message: 'Order created from message', order_id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Mark message as reviewed/ignored
router.put('/:message_id/status', (req, res) => {
    try {
        const { status } = req.body; // 'reviewed' or 'ignored'

        db.prepare(`
            UPDATE message_inbox SET
                status = ?,
                processed_at = datetime('now')
            WHERE message_id = ?
        `).run(status, req.params.message_id);

        res.json({ message: 'Message status updated' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Helper function to get next business day
function getNextBusinessDay() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
}

module.exports = router;
