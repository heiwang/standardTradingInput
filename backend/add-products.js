const { db, initDatabase } = require('./database');
const { v4: uuidv4 } = require('uuid');

const products = [
  // Bean Sprouts - 豆芽
  { nameEn: 'Bean Sprouts', nameCn: '豆芽', category: 'vegetables', unit: 'lb', cost: 1.50, price: 2.00, common: 1 },
  { nameEn: 'Silver Sprouts', nameCn: '銀芽', category: 'vegetables', unit: 'lb', cost: 1.50, price: 2.00, common: 1 },

  // Loose Eggs - 散裝蛋
  { nameEn: 'Loose Eggs - Medium', nameCn: '散裝蛋 - 中', category: 'eggs', unit: 'dozen', cost: 3.00, price: 4.50, common: 1 },
  { nameEn: 'Loose Eggs - Large', nameCn: '散裝蛋 - 大', category: 'eggs', unit: 'dozen', cost: 3.50, price: 5.00, common: 1 },
  { nameEn: 'Loose Eggs - Extra Large', nameCn: '散裝蛋 - 特大', category: 'eggs', unit: 'dozen', cost: 4.00, price: 5.50, common: 1 },
  { nameEn: 'Jumbo Brown Eggs', nameCn: '巨型啡蛋', category: 'eggs', unit: 'dozen', cost: 4.50, price: 6.00, common: 1 },
  { nameEn: 'Jumbo White Eggs', nameCn: '巨型白蛋', category: 'eggs', unit: 'dozen', cost: 4.50, price: 6.00, common: 1 },
  { nameEn: 'Small Eggs', nameCn: '小蛋', category: 'eggs', unit: 'dozen', cost: 2.50, price: 3.50, common: 0 },
  { nameEn: 'Peewee Eggs', nameCn: '超小蛋', category: 'eggs', unit: 'dozen', cost: 2.00, price: 3.00, common: 0 },

  // Carton Eggs - 打装蛋
  { nameEn: 'Extra Large White Eggs (Carton)', nameCn: '特大白蛋(打装)', category: 'eggs', unit: 'dozen', cost: 4.00, price: 5.50, common: 1 },
  { nameEn: 'Extra Large Brown Eggs (Carton)', nameCn: '特大啡蛋(打装)', category: 'eggs', unit: 'dozen', cost: 4.00, price: 5.50, common: 1 },
  { nameEn: 'Large White Eggs (Carton)', nameCn: '大白蛋(打装)', category: 'eggs', unit: 'dozen', cost: 3.50, price: 5.00, common: 1 },
  { nameEn: 'Large Brown Eggs (Carton)', nameCn: '大啡蛋(打装)', category: 'eggs', unit: 'dozen', cost: 3.50, price: 5.00, common: 1 },

  // Cello Eggs - 膠袋装蛋
  { nameEn: 'Large Brown Eggs (Cello)', nameCn: '大啡蛋(膠袋装)', category: 'eggs', unit: 'dozen', cost: 3.50, price: 5.00, common: 1 },
  { nameEn: 'Large White Eggs (Cello)', nameCn: '大白蛋(膠袋装)', category: 'eggs', unit: 'dozen', cost: 3.50, price: 5.00, common: 1 },
  { nameEn: 'Jumbo Brown Eggs (Cello)', nameCn: '巨型啡蛋(膠袋装)', category: 'eggs', unit: 'dozen', cost: 4.50, price: 6.00, common: 0 },
  { nameEn: 'Extra Large Brown Eggs (Cello)', nameCn: '特大啡蛋(膠袋装)', category: 'eggs', unit: 'dozen', cost: 4.00, price: 5.50, common: 0 },
  { nameEn: 'Jumbo White Eggs (Cello)', nameCn: '巨型白蛋(膠袋装)', category: 'eggs', unit: 'dozen', cost: 4.50, price: 6.00, common: 0 },

  // Special Eggs - 特種蛋
  { nameEn: 'Free Range Eggs', nameCn: '走地雞蛋', category: 'eggs', unit: 'dozen', cost: 5.00, price: 7.00, common: 0 },
  { nameEn: 'Born 3 Eggs', nameCn: 'Born 3 雞蛋', category: 'eggs', unit: 'dozen', cost: 4.50, price: 6.50, common: 0 },
  { nameEn: 'Organic Eggs', nameCn: '有機雞蛋', category: 'eggs', unit: 'dozen', cost: 6.00, price: 8.50, common: 0 },
  { nameEn: 'MFR Eggs', nameCn: 'MFR雞蛋', category: 'eggs', unit: 'dozen', cost: 4.00, price: 6.00, common: 0 },
  { nameEn: 'Quail Eggs', nameCn: '鵪鶉蛋', category: 'eggs', unit: 'pack', cost: 3.00, price: 4.50, common: 0 },

  // Regular Mushrooms - 磨菇
  { nameEn: 'Mushrooms M1', nameCn: '磨菇M1', category: 'mushrooms', unit: 'lb', cost: 2.50, price: 3.50, common: 1 },
  { nameEn: 'Mushrooms M2', nameCn: '磨菇M2', category: 'mushrooms', unit: 'lb', cost: 2.50, price: 3.50, common: 1 },
  { nameEn: 'Mushrooms M3', nameCn: '磨菇M3', category: 'mushrooms', unit: 'lb', cost: 2.50, price: 3.50, common: 1 },
  { nameEn: 'Food Service Mushrooms', nameCn: '磨菇FS', category: 'mushrooms', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Jumbo Mushrooms', nameCn: '巨型磨菇', category: 'mushrooms', unit: 'lb', cost: 3.00, price: 4.00, common: 1 },
  { nameEn: 'Medium Brown Mushrooms', nameCn: '中啡菇', category: 'mushrooms', unit: 'lb', cost: 2.50, price: 3.50, common: 1 },
  { nameEn: 'Portobello Mushrooms', nameCn: '大啡菇', category: 'mushrooms', unit: 'lb', cost: 3.50, price: 5.00, common: 1 },
  { nameEn: 'Jumbo Brown Mushrooms', nameCn: '珍寶啡菇', category: 'mushrooms', unit: 'lb', cost: 3.00, price: 4.50, common: 1 },

  // Special Mushrooms - 特種磨菇
  { nameEn: 'Shiitake Mushrooms', nameCn: '冬菇', category: 'mushrooms', unit: 'lb', cost: 4.00, price: 6.00, common: 1 },
  { nameEn: 'Enoki Mushrooms (Packed)', nameCn: '金針菇(包装)', category: 'mushrooms', unit: 'pack', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Enoki Mushrooms (Loose)', nameCn: '金針菇(散装)', category: 'mushrooms', unit: 'lb', cost: 3.00, price: 4.50, common: 0 },
  { nameEn: 'King Oyster Mushrooms', nameCn: '杏鮑菇', category: 'mushrooms', unit: 'lb', cost: 3.50, price: 5.00, common: 1 },
  { nameEn: 'White Shimeji Mushrooms', nameCn: '白玉菇', category: 'mushrooms', unit: 'pack', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Seafood Mushrooms', nameCn: '海鮮菇', category: 'mushrooms', unit: 'pack', cost: 2.00, price: 3.00, common: 1 },

  // Tofu - 豆腐類
  { nameEn: 'Ham Tofu', nameCn: '火腿豆腐', category: 'other', unit: 'pack', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Egg Tofu', nameCn: '蛋漿豆腐', category: 'other', unit: 'pack', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Egg Tofu Box', nameCn: '玉子豆腐', category: 'other', unit: 'box', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Red Box Tofu', nameCn: '紅盒豆腐', category: 'other', unit: 'pack', cost: 1.80, price: 2.80, common: 1 },
  { nameEn: 'Dried Tofu', nameCn: '白豆干', category: 'other', unit: 'box', cost: 2.50, price: 3.50, common: 1 },
  { nameEn: 'Smooth Tofu', nameCn: 'Smooth豆腐', category: 'other', unit: 'pack', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Dried Tofu Strips', nameCn: '豆干絲', category: 'other', unit: 'pack', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Fried Tofu Puffs', nameCn: '豆腐卜', category: 'other', unit: 'pack', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Soy Milk', nameCn: 'Milk豆漿', category: 'other', unit: 'bottle', cost: 2.00, price: 3.00, common: 0 },
  { nameEn: 'French Fries Tofu', nameCn: '薯條豆腐', category: 'other', unit: 'pack', cost: 2.00, price: 3.00, common: 0 },
  { nameEn: 'Red French Fries Tofu', nameCn: '紅薯條豆腐', category: 'other', unit: 'pack', cost: 2.00, price: 3.00, common: 0 },
  { nameEn: 'Kelp Strips', nameCn: '海帶絲', category: 'other', unit: 'pack', cost: 2.00, price: 3.00, common: 0 },
  { nameEn: 'Sweet Soy Milk', nameCn: '甜豆漿', category: 'other', unit: 'jar', cost: 3.00, price: 4.50, common: 0 },
  { nameEn: 'Plain Soy Milk', nameCn: '淡豆漿', category: 'other', unit: 'jar', cost: 3.00, price: 4.50, common: 0 },
  { nameEn: 'Fried Noodle Roots', nameCn: '炸麵根', category: 'other', unit: 'pack', cost: 2.00, price: 3.00, common: 0 },

  // Noodles - 粉/麵類
  { nameEn: 'Chow Mein Noodles', nameCn: '炒麵', category: 'other', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Rice Noodles', nameCn: '粉', category: 'other', unit: 'lb', cost: 1.80, price: 2.80, common: 1 },
  { nameEn: 'Ho Fun Noodles', nameCn: '河粉', category: 'other', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Rice Roll', nameCn: '腸粉', category: 'other', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Fresh Noodles', nameCn: '生麵', category: 'other', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Yi Mein Noodles', nameCn: '伊麵', category: 'other', unit: 'pack', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Ramen Noodles', nameCn: '拉麵', category: 'other', unit: 'pack', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Oil Noodles', nameCn: '油麵', category: 'other', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },

  // 瓜類 - Squash/Melon
  { nameEn: 'Cucumber', nameCn: '青瓜', category: 'vegetables', unit: 'lb', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Zucchini', nameCn: '意大利瓜', category: 'vegetables', unit: 'lb', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Bitter Melon', nameCn: '涼瓜', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Pumpkin', nameCn: '南瓜', category: 'vegetables', unit: 'lb', cost: 1.20, price: 2.00, common: 1 },
  { nameEn: 'Winter Melon', nameCn: '冬瓜', category: 'vegetables', unit: 'lb', cost: 1.00, price: 1.80, common: 1 },
  { nameEn: 'Fuzzy Melon', nameCn: '節瓜', category: 'vegetables', unit: 'lb', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Red Radish', nameCn: '紅羅白', category: 'vegetables', unit: 'lb', cost: 1.20, price: 2.00, common: 1 },
  { nameEn: 'Green Radish', nameCn: '青羅白', category: 'vegetables', unit: 'lb', cost: 1.20, price: 2.00, common: 1 },
  { nameEn: 'White Radish', nameCn: '白羅白', category: 'vegetables', unit: 'lb', cost: 1.00, price: 1.80, common: 1 },
  { nameEn: 'Large Taro', nameCn: '大芋頭', category: 'vegetables', unit: 'lb', cost: 1.80, price: 2.80, common: 1 },
  { nameEn: 'Lotus Root', nameCn: '蓮藕', category: 'vegetables', unit: 'lb', cost: 2.50, price: 3.80, common: 1 },
  { nameEn: 'Potato', nameCn: '薯仔', category: 'vegetables', unit: 'lb', cost: 1.00, price: 1.80, common: 1 },
  { nameEn: 'Tomato', nameCn: '蕃茄', category: 'vegetables', unit: 'lb', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Eggplant', nameCn: '茄子', category: 'vegetables', unit: 'lb', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Jicama', nameCn: '沙葛', category: 'vegetables', unit: 'lb', cost: 1.50, price: 2.50, common: 0 },

  // 配菜/配料 - Ingredients
  { nameEn: 'Mixed Peppers', nameCn: '雜椒', category: 'vegetables', unit: 'box', cost: 3.00, price: 4.50, common: 1 },
  { nameEn: 'Basil', nameCn: '九層塔', category: 'vegetables', unit: 'bunch', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Green Onion', nameCn: '葱', category: 'vegetables', unit: 'lb', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Choy Sum', nameCn: '菜心', category: 'vegetables', unit: 'lb', cost: 1.80, price: 2.80, common: 1 },
  { nameEn: 'Cilantro', nameCn: '芫茜', category: 'vegetables', unit: 'bunch', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Parsley', nameCn: '番茜', category: 'vegetables', unit: 'bunch', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Celery', nameCn: '西芹', category: 'vegetables', unit: 'lb', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Leek', nameCn: '京葱', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Chinese Celery', nameCn: '唐芹', category: 'vegetables', unit: 'bunch', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Green Chili', nameCn: '青椒', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Red Chili', nameCn: '紅椒', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Yellow Chili', nameCn: '黃椒', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 0 },
  { nameEn: 'Small Hot Pepper', nameCn: '辣椒仔', category: 'vegetables', unit: 'lb', cost: 3.00, price: 4.50, common: 1 },
  { nameEn: 'Thai Chili', nameCn: '指天椒', category: 'vegetables', unit: 'pack', cost: 2.50, price: 3.80, common: 1 },
  { nameEn: 'Ginger', nameCn: '薑', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Onion', nameCn: '洋葱', category: 'vegetables', unit: 'lb', cost: 1.00, price: 1.80, common: 1 },
  { nameEn: 'Garlic', nameCn: '蒜肉', category: 'vegetables', unit: 'lb', cost: 3.00, price: 4.50, common: 1 },
  { nameEn: 'Garlic Head', nameCn: '大蒜', category: 'vegetables', unit: 'lb', cost: 2.50, price: 3.80, common: 1 },
  { nameEn: 'Lemongrass', nameCn: '香茅', category: 'vegetables', unit: 'bunch', cost: 2.00, price: 3.00, common: 0 },
  { nameEn: 'Jalapeno', nameCn: 'Jalapeno辣椒', category: 'vegetables', unit: 'lb', cost: 2.50, price: 3.80, common: 0 },
  { nameEn: 'Okra', nameCn: '秋葵', category: 'vegetables', unit: 'lb', cost: 2.50, price: 3.80, common: 0 },
  { nameEn: 'Lettuce Stem', nameCn: '萵筍', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 0 },
  { nameEn: 'Serrano Pepper', nameCn: 'Serrano辣椒', category: 'vegetables', unit: 'lb', cost: 3.00, price: 4.50, common: 0 },

  // 菜類 - Leafy Vegetables
  { nameEn: 'Gai Lan (Chinese Broccoli)', nameCn: '芥蘭', category: 'vegetables', unit: 'lb', cost: 1.80, price: 2.80, common: 1 },
  { nameEn: 'Choy Sum', nameCn: '菜心', category: 'vegetables', unit: 'lb', cost: 1.80, price: 2.80, common: 1 },
  { nameEn: 'Baby Bok Choy', nameCn: '白菜苗', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Pea Shoots', nameCn: '豆苗', category: 'vegetables', unit: 'lb', cost: 3.00, price: 4.50, common: 1 },
  { nameEn: 'Spinach', nameCn: '波菜', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Lettuce', nameCn: '生菜', category: 'vegetables', unit: 'head', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Romaine Lettuce', nameCn: '羅曼生菜', category: 'vegetables', unit: 'head', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Iceberg Lettuce', nameCn: '包心生菜', category: 'vegetables', unit: 'head', cost: 1.80, price: 2.80, common: 1 },
  { nameEn: 'Asparagus', nameCn: '露筍', category: 'vegetables', unit: 'lb', cost: 3.00, price: 4.50, common: 1 },
  { nameEn: 'Garlic Shoots', nameCn: '蒜心', category: 'vegetables', unit: 'lb', cost: 2.50, price: 3.80, common: 1 },
  { nameEn: 'Watercress', nameCn: '西洋菜', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Chrysanthemum Greens', nameCn: '茼蒿', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Amaranth', nameCn: '莧菜', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Baby Choy Sum', nameCn: '小棠菜苗', category: 'vegetables', unit: 'lb', cost: 2.50, price: 3.80, common: 0 },
  { nameEn: 'Shanghai Bok Choy', nameCn: '上海白菜', category: 'vegetables', unit: 'lb', cost: 1.80, price: 2.80, common: 1 },
  { nameEn: 'Napa Cabbage', nameCn: '高麗菜', category: 'vegetables', unit: 'lb', cost: 1.20, price: 2.00, common: 1 },
  { nameEn: 'Green Cabbage', nameCn: '椰菜', category: 'vegetables', unit: 'lb', cost: 1.00, price: 1.80, common: 1 },
  { nameEn: 'Corn', nameCn: '粟米', category: 'vegetables', unit: 'pc', cost: 0.50, price: 1.00, common: 1 },
  { nameEn: 'Cauliflower', nameCn: '椰菜花', category: 'vegetables', unit: 'head', cost: 2.50, price: 3.80, common: 1 },

  // 豆類 - Beans
  { nameEn: 'Edamame', nameCn: '大豆', category: 'vegetables', unit: 'lb', cost: 2.50, price: 3.80, common: 1 },
  { nameEn: 'Peas', nameCn: '豆仔', category: 'vegetables', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Long Beans', nameCn: '長豆角', category: 'vegetables', unit: 'lb', cost: 1.80, price: 2.80, common: 1 },
  { nameEn: 'Sugar Snap Peas', nameCn: '甜豆', category: 'vegetables', unit: 'lb', cost: 2.50, price: 3.80, common: 1 },
  { nameEn: 'Snow Peas', nameCn: '雪豆', category: 'vegetables', unit: 'lb', cost: 2.50, price: 3.80, common: 1 },

  // 生果類 - Fruits
  { nameEn: 'Lemon', nameCn: '檸檬', category: 'other', unit: 'lb', cost: 2.00, price: 3.00, common: 1 },
  { nameEn: 'Lime', nameCn: '青檸', category: 'other', unit: 'lb', cost: 2.50, price: 3.80, common: 1 },
  { nameEn: 'Orange', nameCn: '橙', category: 'other', unit: 'lb', cost: 1.50, price: 2.50, common: 1 },
  { nameEn: 'Honeydew Melon', nameCn: '蜜瓜', category: 'other', unit: 'pc', cost: 3.00, price: 5.00, common: 0 },
  { nameEn: 'Cantaloupe', nameCn: '皺皮瓜', category: 'other', unit: 'pc', cost: 3.00, price: 5.00, common: 0 },
  { nameEn: 'Pear', nameCn: '梨', category: 'other', unit: 'lb', cost: 2.00, price: 3.00, common: 0 },
  { nameEn: 'Young Coconut', nameCn: '椰青', category: 'other', unit: 'case', cost: 20.00, price: 30.00, common: 0 },
  { nameEn: 'Apple', nameCn: '蘋果', category: 'other', unit: 'lb', cost: 1.50, price: 2.50, common: 1 },
];

async function addProducts() {
  await initDatabase();

  console.log(`Adding ${products.length} products...`);

  let added = 0;
  let skipped = 0;

  for (const product of products) {
    const productId = uuidv4();

    // Check if product already exists
    const existing = db.prepare(
      'SELECT product_id FROM products WHERE name_english = ? OR name_cantonese = ?'
    ).get(product.nameEn, product.nameCn);

    if (existing) {
      console.log(`⏭ Skipped: ${product.nameCn} (${product.nameEn}) - already exists`);
      skipped++;
      continue;
    }

    db.prepare(`
      INSERT INTO products (
        product_id, name_english, name_cantonese, category,
        unit, current_base_cost, default_price, is_common_item, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      productId,
      product.nameEn,
      product.nameCn,
      product.category,
      product.unit,
      product.cost,
      product.price,
      product.common
    );

    // Add initial cost and price history
    db.prepare(`
      INSERT INTO product_cost_history (
        history_id, product_id, cost, effective_date
      ) VALUES (?, ?, ?, datetime('now'))
    `).run(uuidv4(), productId, product.cost);

    db.prepare(`
      INSERT INTO product_price_history (
        history_id, product_id, price, effective_date
      ) VALUES (?, ?, ?, datetime('now'))
    `).run(uuidv4(), productId, product.price);

    added++;
    console.log(`✓ Added: ${product.nameCn} (${product.nameEn}) - $${product.price}/${product.unit}`);
  }

  console.log(`\n📊 Summary:`);
  console.log(`✅ Added: ${added} products`);
  console.log(`⏭ Skipped: ${skipped} products (already exist)`);
  console.log(`📍 Total products in database: ${added + skipped}`);

  console.log(`\n📦 Products by category:`);
  const categories = db.all(`
    SELECT category, COUNT(*) as count
    FROM products
    WHERE is_active = 1
    GROUP BY category
  `);
  categories.forEach(cat => {
    console.log(`   ${cat.category}: ${cat.count} products`);
  });
}

addProducts().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
