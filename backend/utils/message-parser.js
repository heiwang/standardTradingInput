// Message parsing utility for SMS and voicemail transcriptions
const { db } = require('../database');

/**
 * Parse message text to extract order items
 * @param {string} messageText - Raw message text
 * @param {string} customerId - Optional customer ID for context
 * @returns {Object} { items: [{product_id, quantity, confidence}], confidence: overall, delivery_date: optional }
 */
async function parseMessage(messageText, customerId = null) {
    const result = {
        items: [],
        confidence: 0,
        delivery_date: null
    };

    try {
        // Normalize text
        const text = messageText.toLowerCase().trim();

        // Extract delivery date hints
        const tomorrowKeywords = ['明天', '聽日', '听日', 'tmr', 'tomorrow', '明日'];
        const todayKeywords = ['今天', '今日', 'today'];

        for (let keyword of tomorrowKeywords) {
            if (text.includes(keyword)) {
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                result.delivery_date = tomorrow.toISOString().split('T')[0];
                break;
            }
        }

        if (!result.delivery_date) {
            for (let keyword of todayKeywords) {
                if (text.includes(keyword)) {
                    result.delivery_date = new Date().toISOString().split('T')[0];
                    break;
                }
            }
        }

        // Get all products for matching
        const products = db.prepare('SELECT * FROM products WHERE is_active = 1').all();

        // Parse items using pattern matching
        const parsedItems = [];

        for (let product of products) {
            const productKeywords = [
                product.name_cantonese,
                product.name_english,
                ...getProductAliases(product)
            ].filter(k => k).map(k => k.toLowerCase());

            // Check if product is mentioned
            let productMentioned = false;
            for (let keyword of productKeywords) {
                if (text.includes(keyword)) {
                    productMentioned = true;
                    break;
                }
            }

            if (!productMentioned) continue;

            // Try to extract quantity near the product mention
            const quantity = extractQuantity(text, productKeywords, product.unit);

            if (quantity) {
                parsedItems.push({
                    product_id: product.product_id,
                    product_name: product.name_cantonese,
                    quantity: quantity.value,
                    confidence: quantity.confidence
                });
            }
        }

        result.items = parsedItems;

        // Calculate overall confidence
        if (parsedItems.length === 0) {
            result.confidence = 0;
        } else if (parsedItems.length === 1 && parsedItems[0].confidence < 0.7) {
            result.confidence = parsedItems[0].confidence * 0.8; // Single low-confidence item
        } else {
            const avgItemConfidence = parsedItems.reduce((sum, item) => sum + item.confidence, 0) / parsedItems.length;
            result.confidence = avgItemConfidence;

            // Boost confidence if delivery date was found
            if (result.delivery_date) {
                result.confidence = Math.min(1.0, result.confidence + 0.1);
            }
        }

        return result;
    } catch (error) {
        console.error('Error parsing message:', error);
        return { items: [], confidence: 0, delivery_date: null };
    }
}

/**
 * Get product aliases for better matching
 */
function getProductAliases(product) {
    const aliases = [];

    // Common aliases based on category and name
    if (product.category === 'eggs') {
        aliases.push('蛋', 'egg', 'eggs');
        if (product.name_cantonese && product.name_cantonese.includes('大')) {
            aliases.push('大蛋', 'large egg');
        }
        if (product.name_cantonese && product.name_cantonese.includes('細')) {
            aliases.push('細蛋', 'small egg');
        }
    }

    if (product.category === 'mushrooms') {
        aliases.push('菇', 'mushroom', 'mushrooms');
        if (product.name_cantonese && product.name_cantonese.includes('大')) {
            aliases.push('大菇');
        }
        if (product.name_cantonese && product.name_cantonese.includes('細')) {
            aliases.push('細菇');
        }
    }

    return aliases;
}

/**
 * Extract quantity from text near product keywords
 */
function extractQuantity(text, productKeywords, unit) {
    // Quantity patterns: numbers (Arabic or Chinese) + optional units
    const numberPatterns = {
        '1': ['1', '一', '壹'],
        '2': ['2', '二', '兩', '两', '貳'],
        '3': ['3', '三', '叁'],
        '4': ['4', '四', '肆'],
        '5': ['5', '五', '伍'],
        '6': ['6', '六', '陸'],
        '7': ['7', '七', '柒'],
        '8': ['8', '八', '捌'],
        '9': ['9', '九', '玖'],
        '10': ['10', '十', '拾']
    };

    const unitPatterns = {
        'dozen': ['打', 'dozen', 'doz'],
        'kg': ['公斤', 'kg', 'kilo', '斤'],
        'lb': ['磅', 'lb', 'pound'],
        'box': ['盒', 'box'],
        'head': ['個', '个', 'head', 'pc']
    };

    // Find product mention position
    let productPosition = -1;
    let foundKeyword = '';
    for (let keyword of productKeywords) {
        const pos = text.indexOf(keyword);
        if (pos !== -1) {
            productPosition = pos;
            foundKeyword = keyword;
            break;
        }
    }

    if (productPosition === -1) {
        return null;
    }

    // Look for numbers within 20 characters before or after product mention
    const searchStart = Math.max(0, productPosition - 20);
    const searchEnd = Math.min(text.length, productPosition + foundKeyword.length + 20);
    const searchText = text.substring(searchStart, searchEnd);

    // Try to find number
    let foundNumber = null;
    let confidence = 0.8;

    // Try Arabic numerals first
    const arabicMatch = searchText.match(/(\d+\.?\d*)/);
    if (arabicMatch) {
        foundNumber = parseFloat(arabicMatch[1]);
        confidence = 0.95;
    }

    // Try Chinese numerals
    if (!foundNumber) {
        for (let [num, patterns] of Object.entries(numberPatterns)) {
            for (let pattern of patterns) {
                if (searchText.includes(pattern)) {
                    foundNumber = parseInt(num);
                    confidence = 0.85;
                    break;
                }
            }
            if (foundNumber) break;
        }
    }

    // If no specific number found but product is mentioned, assume quantity = 1
    if (!foundNumber) {
        foundNumber = 1;
        confidence = 0.6; // Lower confidence
    }

    // Try to match unit
    let unitFound = false;
    for (let [unitType, patterns] of Object.entries(unitPatterns)) {
        for (let pattern of patterns) {
            if (searchText.includes(pattern)) {
                unitFound = true;
                break;
            }
        }
        if (unitFound) break;
    }

    // Boost confidence if unit is mentioned and matches product unit
    if (unitFound) {
        confidence = Math.min(1.0, confidence + 0.1);
    }

    return {
        value: foundNumber,
        confidence: confidence
    };
}

module.exports = {
    parseMessage
};
