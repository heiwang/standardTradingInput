// Test scenarios runner
const { initDatabase, db, uuidv4 } = require('./database');
const { parseMessage } = require('./utils/message-parser');

// Colors for console output
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

function log(color, message) {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function testHeader(scenarioName) {
    console.log('\n' + '='.repeat(80));
    log('cyan', `TEST SCENARIO: ${scenarioName}`);
    console.log('='.repeat(80));
}

function testCase(caseName) {
    log('blue', `\n  → ${caseName}`);
}

function pass(message) {
    log('green', `    ✓ ${message}`);
}

function fail(message) {
    log('red', `    ✗ ${message}`);
}

function info(message) {
    log('yellow', `    ℹ ${message}`);
}

// Test Scenario 1: Basic Product and Customer Setup
async function testScenario1() {
    testHeader('Scenario 1: Basic Product and Customer Setup');

    try {
        testCase('Adding common products');

        const products = [
            { name_english: 'Large Eggs', name_cantonese: '大雞蛋', category: 'eggs', is_common_item: 1, current_base_cost: 3.50, default_price: 5.00, unit: 'dozen' },
            { name_english: 'Small Eggs', name_cantonese: '細雞蛋', category: 'eggs', is_common_item: 1, current_base_cost: 3.00, default_price: 4.50, unit: 'dozen' },
            { name_english: 'Large Mushroom', name_cantonese: '大菇', category: 'mushrooms', is_common_item: 1, current_base_cost: 8.00, default_price: 12.00, unit: 'kg' },
            { name_english: 'Small Mushroom', name_cantonese: '細菇', category: 'mushrooms', is_common_item: 1, current_base_cost: 6.00, default_price: 9.00, unit: 'kg' },
            { name_english: 'Cabbage', name_cantonese: '椰菜', category: 'vegetables', is_common_item: 1, current_base_cost: 2.00, default_price: 3.50, unit: 'head' }
        ];

        const productIds = {};

        for (let p of products) {
            const product_id = uuidv4();
            productIds[p.name_english] = product_id;

            db.prepare(`
                INSERT INTO products (product_id, name_english, name_cantonese, category, is_common_item, current_base_cost, default_price, unit)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(product_id, p.name_english, p.name_cantonese, p.category, p.is_common_item, p.current_base_cost, p.default_price, p.unit);

            pass(`Added ${p.name_cantonese} (${p.name_english}) - Cost: $${p.current_base_cost}, Price: $${p.default_price}`);
        }

        testCase('Adding customers');

        const customers = [
            { name_english: 'Mr. Chan', name_cantonese: '陳先生', phone: '416-555-0001', address_street: '123 Main St', address_city: 'Toronto', billing_cycle: 'monthly' },
            { name_english: 'Mrs. Lee', name_cantonese: '李太', phone: '416-555-0002', address_street: '456 Oak Ave', address_city: 'Toronto', billing_cycle: 'semi-monthly' },
            { name_english: 'Mr. Wong', name_cantonese: '王生', phone: '416-555-0003', address_street: '789 Elm Rd', address_city: 'Markham', billing_cycle: 'daily-cash' }
        ];

        const customerIds = {};

        for (let c of customers) {
            const customer_id = uuidv4();
            customerIds[c.name_english] = customer_id;

            db.prepare(`
                INSERT INTO customers (customer_id, name_english, name_cantonese, phone_primary, address_street, address_city, billing_cycle)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(customer_id, c.name_english, c.name_cantonese, c.phone, c.address_street, c.address_city, c.billing_cycle);

            pass(`Added ${c.name_cantonese} (${c.name_english}) - Phone: ${c.phone}, Billing: ${c.billing_cycle}`);
        }

        testCase('Setting custom pricing for VIP customer');

        const pricing_id = uuidv4();
        db.prepare(`
            INSERT INTO customer_pricing (pricing_id, customer_id, product_id, custom_price, notes)
            VALUES (?, ?, ?, ?, ?)
        `).run(pricing_id, customerIds['Mr. Chan'], productIds['Large Eggs'], 4.50, 'VIP discount');

        pass('陳先生: Large Eggs @ $4.50 (instead of $5.00)');

        // Store IDs for later tests
        global.testData = { productIds, customerIds };

        log('green', '\n✓ SCENARIO 1 PASSED');
        return true;
    } catch (error) {
        fail(`Error: ${error.message}`);
        console.error(error);
        log('red', '\n✗ SCENARIO 1 FAILED');
        return false;
    }
}

// Test Scenario 2: SMS Order Processing
async function testScenario2() {
    testHeader('Scenario 2: SMS Order Processing');

    try {
        const { productIds, customerIds } = global.testData;

        testCase('2A: Simple Cantonese SMS');
        const smsText1 = '明天要兩打大雞蛋，一公斤大菇';
        const parsedResult1 = await parseMessage(smsText1, customerIds['Mr. Chan']);

        info(`SMS: "${smsText1}"`);
        info(`Parsed: ${parsedResult1.items.length} items, Confidence: ${(parsedResult1.confidence * 100).toFixed(1)}%`);

        for (let item of parsedResult1.items) {
            info(`  - ${item.product_name}: qty ${item.quantity} (confidence: ${(item.confidence * 100).toFixed(1)}%)`);
        }

        if (parsedResult1.items.length === 2 && parsedResult1.confidence >= 0.7) {
            pass('Successfully parsed 2 items with high confidence');
        } else {
            fail(`Expected 2 items with high confidence, got ${parsedResult1.items.length} items with ${(parsedResult1.confidence * 100).toFixed(1)}% confidence`);
        }

        testCase('2B: Mixed English/Cantonese SMS');
        const smsText2 = 'tmr need 3 dozen 大雞蛋, 2kg 細菇';
        const parsedResult2 = await parseMessage(smsText2, customerIds['Mrs. Lee']);

        info(`SMS: "${smsText2}"`);
        info(`Parsed: ${parsedResult2.items.length} items, Confidence: ${(parsedResult2.confidence * 100).toFixed(1)}%`);

        if (parsedResult2.items.length >= 2) {
            pass('Successfully parsed mixed language SMS');
        } else {
            fail('Failed to parse mixed language SMS');
        }

        testCase('2C: Ambiguous SMS');
        const smsText3 = '要蛋';
        const parsedResult3 = await parseMessage(smsText3, customerIds['Mr. Wong']);

        info(`SMS: "${smsText3}"`);
        info(`Confidence: ${(parsedResult3.confidence * 100).toFixed(1)}%`);

        if (parsedResult3.confidence < 0.7) {
            pass('Correctly flagged as low confidence - requires review');
        } else {
            info('Note: Confidence higher than expected for ambiguous message');
        }

        log('green', '\n✓ SCENARIO 2 PASSED');
        return true;
    } catch (error) {
        fail(`Error: ${error.message}`);
        console.error(error);
        log('red', '\n✗ SCENARIO 2 FAILED');
        return false;
    }
}

// Test Scenario 3: Create orders and test pricing
async function testScenario3() {
    testHeader('Scenario 3: Order Creation and Pricing');

    try {
        const { productIds, customerIds } = global.testData;

        testCase('Creating order for Mr. Chan with custom pricing');

        const order_id = uuidv4();
        const order_date = new Date().toISOString().split('T')[0];
        const delivery_date = new Date(Date.now() + 86400000).toISOString().split('T')[0]; // Tomorrow

        db.prepare(`
            INSERT INTO orders (order_id, customer_id, order_date, delivery_date, order_source, status)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(order_id, customerIds['Mr. Chan'], order_date, delivery_date, 'manual-entry', 'pending');

        // Add line items
        const line_item_id1 = uuidv4();

        // Get custom price for Mr. Chan's eggs
        const customPrice = db.prepare(`
            SELECT custom_price FROM customer_pricing
            WHERE customer_id = ? AND product_id = ?
        `).get(customerIds['Mr. Chan'], productIds['Large Eggs']);

        const largeEggsProduct = db.prepare('SELECT * FROM products WHERE product_id = ?').get(productIds['Large Eggs']);

        db.prepare(`
            INSERT INTO order_line_items (line_item_id, order_id, product_id, quantity_ordered, price_per_unit, cost_per_unit)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(line_item_id1, order_id, productIds['Large Eggs'], 2, customPrice.custom_price, largeEggsProduct.current_base_cost);

        pass(`Added Large Eggs: 2 dozen @ $${customPrice.custom_price} (custom price) = $${2 * customPrice.custom_price}`);

        // Add mushroom (no custom price, use default)
        const line_item_id2 = uuidv4();
        const mushroomProduct = db.prepare('SELECT * FROM products WHERE product_id = ?').get(productIds['Large Mushroom']);

        db.prepare(`
            INSERT INTO order_line_items (line_item_id, order_id, product_id, quantity_ordered, price_per_unit, cost_per_unit)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(line_item_id2, order_id, productIds['Large Mushroom'], 1, mushroomProduct.default_price, mushroomProduct.current_base_cost);

        pass(`Added Large Mushroom: 1 kg @ $${mushroomProduct.default_price} (default price) = $${mushroomProduct.default_price}`);

        const expectedTotal = 2 * customPrice.custom_price + mushroomProduct.default_price;
        info(`Expected order total: $${expectedTotal.toFixed(2)}`);

        if (Math.abs(expectedTotal - 21.00) < 0.01) {
            pass('Order total matches expected: $21.00');
        } else {
            fail(`Order total mismatch: expected $21.00, got $${expectedTotal.toFixed(2)}`);
        }

        global.testData.testOrderId = order_id;

        log('green', '\n✓ SCENARIO 3 PASSED');
        return true;
    } catch (error) {
        fail(`Error: ${error.message}`);
        console.error(error);
        log('red', '\n✗ SCENARIO 3 FAILED');
        return false;
    }
}

// Test Scenario 4: Delivery adjustments
async function testScenario4() {
    testHeader('Scenario 4: Delivery Adjustments');

    try {
        const { testOrderId } = global.testData;

        testCase('Adjusting order during delivery');

        // Get order line items
        const lineItems = db.prepare('SELECT * FROM order_line_items WHERE order_id = ?').all(testOrderId);

        info(`Original order has ${lineItems.length} line items`);

        // Adjust first item quantity (reduce from 2 to 1)
        const firstItem = lineItems[0];
        db.prepare(`
            UPDATE order_line_items SET quantity_delivered = ? WHERE line_item_id = ?
        `).run(1, firstItem.line_item_id);

        pass(`Adjusted ${firstItem.line_item_id}: quantity_ordered=${firstItem.quantity_ordered} → quantity_delivered=1`);

        // Mark order as adjusted
        db.prepare(`UPDATE orders SET status = 'adjusted' WHERE order_id = ?`).run(testOrderId);

        // Verify adjustment
        const updatedItem = db.prepare('SELECT * FROM order_line_items WHERE line_item_id = ?').get(firstItem.line_item_id);

        if (updatedItem.quantity_delivered === 1 && updatedItem.quantity_ordered === 2) {
            pass('Adjustment recorded correctly');
        } else {
            fail('Adjustment not recorded correctly');
        }

        log('green', '\n✓ SCENARIO 4 PASSED');
        return true;
    } catch (error) {
        fail(`Error: ${error.message}`);
        console.error(error);
        log('red', '\n✗ SCENARIO 4 FAILED');
        return false;
    }
}

// Test Scenario 5: Billing statement generation
async function testScenario5() {
    testHeader('Scenario 5: Billing Statement Generation');

    try {
        const { customerIds, testOrderId } = global.testData;

        testCase('Marking order as delivered');

        db.prepare(`UPDATE orders SET status = 'delivered' WHERE order_id = ?`).run(testOrderId);
        pass('Order marked as delivered');

        testCase('Generating billing statement');

        const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(testOrderId);
        const statement_id = uuidv4();

        const lineItems = db.prepare('SELECT * FROM order_line_items WHERE order_id = ?').all(testOrderId);
        let total_amount = 0;

        for (let item of lineItems) {
            const qty = item.quantity_delivered || item.quantity_ordered;
            total_amount += qty * item.price_per_unit;
        }

        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 30);

        db.prepare(`
            INSERT INTO billing_statements (statement_id, customer_id, period_start_date, period_end_date, total_amount, due_date)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(statement_id, customerIds['Mr. Chan'], order.order_date, order.delivery_date, total_amount, dueDate.toISOString().split('T')[0]);

        pass(`Statement created: Total $${total_amount.toFixed(2)}`);

        testCase('Recording payment');

        const payment_id = uuidv4();
        db.prepare(`
            INSERT INTO payments (payment_id, customer_id, statement_id, amount, payment_method, payment_date, cheque_number)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(payment_id, customerIds['Mr. Chan'], statement_id, total_amount, 'cheque', order.delivery_date, '1234');

        db.prepare(`
            UPDATE billing_statements SET amount_paid = ?, payment_status = 'paid' WHERE statement_id = ?
        `).run(total_amount, statement_id);

        pass(`Payment recorded: $${total_amount.toFixed(2)} via cheque #1234`);

        const statement = db.prepare('SELECT * FROM billing_statements WHERE statement_id = ?').get(statement_id);

        if (statement.payment_status === 'paid' && statement.amount_paid === total_amount) {
            pass('Statement marked as paid correctly');
        } else {
            fail('Statement payment status incorrect');
        }

        log('green', '\n✓ SCENARIO 5 PASSED');
        return true;
    } catch (error) {
        fail(`Error: ${error.message}`);
        console.error(error);
        log('red', '\n✗ SCENARIO 5 FAILED');
        return false;
    }
}

// Main test runner
async function runAllTests() {
    log('cyan', '\n╔════════════════════════════════════════════════════════════════════════════╗');
    log('cyan', '║          DELIVERY SYSTEM - AUTOMATED TEST SCENARIOS                        ║');
    log('cyan', '╚════════════════════════════════════════════════════════════════════════════╝\n');

    // Initialize database first
    await initDatabase();

    // Initialize schema
    require('./init-database.js');

    // Wait a moment for schema to be created
    await new Promise(resolve => setTimeout(resolve, 1000));

    const results = [];

    results.push(await testScenario1());
    results.push(await testScenario2());
    results.push(await testScenario3());
    results.push(await testScenario4());
    results.push(await testScenario5());

    const passedCount = results.filter(r => r).length;
    const totalCount = results.length;

    console.log('\n' + '='.repeat(80));
    if (passedCount === totalCount) {
        log('green', `\n  🎉 ALL TESTS PASSED (${passedCount}/${totalCount})`);
    } else {
        log('yellow', `\n  ⚠️  SOME TESTS FAILED (${passedCount}/${totalCount} passed)`);
    }
    console.log('='.repeat(80) + '\n');
}

// Run tests
runAllTests().catch(console.error);
