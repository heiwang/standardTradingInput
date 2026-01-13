// Product management routes
const express = require('express');
const router = express.Router();
const { db, uuidv4 } = require('../database');

// Get all products
router.get('/', (req, res) => {
    try {
        const { common_only } = req.query;
        let query = 'SELECT * FROM products WHERE is_active = 1';

        if (common_only === 'true') {
            query += ' AND is_common_item = 1';
        }

        query += ' ORDER BY category, name_cantonese';

        const products = db.prepare(query).all();
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get product by ID
router.get('/:id', (req, res) => {
    try {
        const product = db.prepare('SELECT * FROM products WHERE product_id = ?').get(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(product);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new product
router.post('/', (req, res) => {
    try {
        const {
            name_english,
            name_cantonese,
            category,
            is_common_item,
            current_base_cost,
            default_price,
            unit
        } = req.body;

        const product_id = uuidv4();

        const stmt = db.prepare(`
            INSERT INTO products (
                product_id, name_english, name_cantonese, category,
                is_common_item, current_base_cost, default_price, unit
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            product_id, name_english, name_cantonese, category,
            is_common_item ? 1 : 0, current_base_cost, default_price, unit
        );

        // Record initial cost and price in history
        const costHistoryId = uuidv4();
        const priceHistoryId = uuidv4();

        db.prepare(`
            INSERT INTO product_cost_history (history_id, product_id, cost, notes)
            VALUES (?, ?, ?, ?)
        `).run(costHistoryId, product_id, current_base_cost, 'Initial cost');

        db.prepare(`
            INSERT INTO product_price_history (history_id, product_id, price, notes)
            VALUES (?, ?, ?, ?)
        `).run(priceHistoryId, product_id, default_price, 'Initial price');

        const newProduct = db.prepare('SELECT * FROM products WHERE product_id = ?').get(product_id);
        res.status(201).json(newProduct);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update product
router.put('/:id', (req, res) => {
    try {
        const {
            name_english,
            name_cantonese,
            category,
            is_common_item,
            current_base_cost,
            default_price,
            unit
        } = req.body;

        const oldProduct = db.prepare('SELECT * FROM products WHERE product_id = ?').get(req.params.id);

        const stmt = db.prepare(`
            UPDATE products SET
                name_english = ?, name_cantonese = ?, category = ?,
                is_common_item = ?, current_base_cost = ?, default_price = ?,
                unit = ?, updated_at = datetime('now')
            WHERE product_id = ?
        `);

        stmt.run(
            name_english, name_cantonese, category,
            is_common_item ? 1 : 0, current_base_cost, default_price, unit,
            req.params.id
        );

        // Record cost change if different
        if (oldProduct.current_base_cost !== current_base_cost) {
            const costHistoryId = uuidv4();
            db.prepare(`
                INSERT INTO product_cost_history (history_id, product_id, cost, notes)
                VALUES (?, ?, ?, ?)
            `).run(costHistoryId, req.params.id, current_base_cost, 'Cost updated');
        }

        // Record price change if different
        if (oldProduct.default_price !== default_price) {
            const priceHistoryId = uuidv4();
            db.prepare(`
                INSERT INTO product_price_history (history_id, product_id, price, notes)
                VALUES (?, ?, ?, ?)
            `).run(priceHistoryId, req.params.id, default_price, 'Price updated');
        }

        const updatedProduct = db.prepare('SELECT * FROM products WHERE product_id = ?').get(req.params.id);
        res.json(updatedProduct);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Bulk update prices
router.post('/bulk-update-price', (req, res) => {
    try {
        const { product_ids, price_adjustment_type, price_adjustment_value } = req.body;
        // price_adjustment_type: 'fixed' (add/subtract), 'percentage' (increase by %)
        // price_adjustment_value: number

        const updatedProducts = [];

        for (const product_id of product_ids) {
            const product = db.prepare('SELECT * FROM products WHERE product_id = ?').get(product_id);

            let new_price;
            if (price_adjustment_type === 'fixed') {
                new_price = parseFloat(product.default_price) + parseFloat(price_adjustment_value);
            } else if (price_adjustment_type === 'percentage') {
                new_price = parseFloat(product.default_price) * (1 + parseFloat(price_adjustment_value) / 100);
            }

            new_price = Math.round(new_price * 100) / 100; // Round to 2 decimals

            db.prepare('UPDATE products SET default_price = ?, updated_at = datetime(\'now\') WHERE product_id = ?')
                .run(new_price, product_id);

            // Record in history
            const priceHistoryId = uuidv4();
            db.prepare(`
                INSERT INTO product_price_history (history_id, product_id, price, notes)
                VALUES (?, ?, ?, ?)
            `).run(priceHistoryId, product_id, new_price, 'Bulk price update');

            updatedProducts.push({ product_id, old_price: product.default_price, new_price });
        }

        res.json({ message: 'Prices updated successfully', updated: updatedProducts });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get price history for a product
router.get('/:id/price-history', (req, res) => {
    try {
        const history = db.prepare(`
            SELECT * FROM product_price_history
            WHERE product_id = ?
            ORDER BY effective_date DESC
        `).all(req.params.id);
        res.json(history);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get cost history for a product
router.get('/:id/cost-history', (req, res) => {
    try {
        const history = db.prepare(`
            SELECT * FROM product_cost_history
            WHERE product_id = ?
            ORDER BY effective_date DESC
        `).all(req.params.id);
        res.json(history);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
