// Customer management routes
const express = require('express');
const router = express.Router();
const { db, uuidv4 } = require('../database');

// Get all customers
router.get('/', (req, res) => {
    try {
        const customers = db.prepare('SELECT * FROM customers WHERE is_active = 1 ORDER BY name_cantonese').all();
        res.json(customers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get customer by ID
router.get('/:id', (req, res) => {
    try {
        const customer = db.prepare('SELECT * FROM customers WHERE customer_id = ?').get(req.params.id);
        if (!customer) {
            return res.status(404).json({ error: 'Customer not found' });
        }
        res.json(customer);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get customer by phone
router.get('/phone/:phone', (req, res) => {
    try {
        const customer = db.prepare('SELECT * FROM customers WHERE phone_primary = ?').get(req.params.phone);
        if (!customer) {
            return res.status(404).json({ error: 'Customer not found' });
        }
        res.json(customer);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new customer
router.post('/', (req, res) => {
    try {
        const {
            name_english,
            name_cantonese,
            phone_primary,
            phone_secondary,
            email,
            address_street,
            address_city,
            address_postal_code,
            delivery_area,
            delivery_notes,
            billing_cycle
        } = req.body;

        const customer_id = uuidv4();

        const stmt = db.prepare(`
            INSERT INTO customers (
                customer_id, name_english, name_cantonese, phone_primary,
                phone_secondary, email, address_street, address_city,
                address_postal_code, delivery_area, delivery_notes, billing_cycle
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            customer_id, name_english, name_cantonese, phone_primary,
            phone_secondary, email, address_street, address_city,
            address_postal_code, delivery_area, delivery_notes, billing_cycle
        );

        const newCustomer = db.prepare('SELECT * FROM customers WHERE customer_id = ?').get(customer_id);
        res.status(201).json(newCustomer);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update customer
router.put('/:id', (req, res) => {
    try {
        const {
            name_english,
            name_cantonese,
            phone_primary,
            phone_secondary,
            email,
            address_street,
            address_city,
            address_postal_code,
            delivery_area,
            delivery_notes,
            billing_cycle
        } = req.body;

        const stmt = db.prepare(`
            UPDATE customers SET
                name_english = ?, name_cantonese = ?, phone_primary = ?,
                phone_secondary = ?, email = ?, address_street = ?,
                address_city = ?, address_postal_code = ?, delivery_area = ?,
                delivery_notes = ?, billing_cycle = ?, updated_at = datetime('now')
            WHERE customer_id = ?
        `);

        stmt.run(
            name_english, name_cantonese, phone_primary,
            phone_secondary, email, address_street, address_city,
            address_postal_code, delivery_area, delivery_notes, billing_cycle,
            req.params.id
        );

        const updatedCustomer = db.prepare('SELECT * FROM customers WHERE customer_id = ?').get(req.params.id);
        res.json(updatedCustomer);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete customer (soft delete)
router.delete('/:id', (req, res) => {
    try {
        const stmt = db.prepare('UPDATE customers SET is_active = 0 WHERE customer_id = ?');
        stmt.run(req.params.id);
        res.json({ message: 'Customer deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get customer pricing overrides
router.get('/:id/pricing', (req, res) => {
    try {
        const pricing = db.prepare(`
            SELECT cp.*, p.name_cantonese, p.name_english, p.default_price
            FROM customer_pricing cp
            JOIN products p ON cp.product_id = p.product_id
            WHERE cp.customer_id = ?
        `).all(req.params.id);
        res.json(pricing);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Set customer pricing override
router.post('/:id/pricing', (req, res) => {
    try {
        const { product_id, custom_price, notes } = req.body;
        const pricing_id = uuidv4();

        const stmt = db.prepare(`
            INSERT OR REPLACE INTO customer_pricing (pricing_id, customer_id, product_id, custom_price, notes)
            VALUES (?, ?, ?, ?, ?)
        `);

        stmt.run(pricing_id, req.params.id, product_id, custom_price, notes);
        res.status(201).json({ message: 'Pricing override set successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
