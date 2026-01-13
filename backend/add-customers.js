const { db, initDatabase, prepare } = require('./database');
const { v4: uuidv4 } = require('uuid');

const customers = [
  'Foxy Produces', 'Alton', 'Mike', 'Langley Farm (Austin)', 'Langley Farm (207)',
  'Langley Farm (Maple)', 'Langley Farm (Pitt)', '康樂', '好鄰居', '樂記',
  '楓味', '京士栢(丽晶）', '李亞姨', '海鲜世界', '丽晶酒家',
  '美而簾', '大通', '韓洲', '京園', '朱雀坊',
  'Sushi Aji', 'Bao Bakery', 'Kopitiam', '百樂門', 'Sunny',
  "Cho' 1st", '東昇', '1st Meat Shop', '多田', '頭啖湯',
  "Bon's", '麥田', '金福源', '3A', 'Barakat Halal',
  'Green Basket', '阿華田', '加利', '佳美', '北美',
  '天利', 'Tatos Kitchen', '新城', 'I-Café', '祥 A',
  'Four Season', 'Muffin', 'Simpatico', 'Lena Market', "Kin's Farm (Davie)",
  'Aria', '半步仙 (Robson)', 'La Win Supermarket', 'James', 'Tentatsu BBY',
  'Triple A(Rosser)', 'Parkgate Farm BBY', 'Sunfarm', 'Antony', '興隆',
  "Angelina's", 'Christy', 'Rose', 'Wendy', 'Cori',
  'Steve', '成', 'Tony', 'Min', '街客',
  '崔生', 'Alex', '品味長安', '中國日', '快樂小羊(M)',
  'Veggie', 'employee', 'Adustment', 'Waste', 'Langley Farm',
  'Joy Farm Market', "Kim's Mart (BBY)", '半步仙 (Kingsway)', '權記 (41街)', '多利',
  "Li's Quality Meats", 'Lisa Supermarket', '大眾超市', '金星', '雞旦仔(49 Ave)',
  'Polo', '新萬利', 'Angel Café', '66 Dessert', 'New Fresh',
  'Kingsway Deli', 'TAMA', "Kim's Mart", 'Polo Main', '文華',
  '李記唯食樓', 'Happy Farm', 'Red Star', '蛋糕店', 'Sonic Café',
  '福臨酒家', '九龍冰室', 'Kee Lung', 'Rice Holic (Admiralty)', '萬藏 (Cap.)',
  '香港市場', '半步仙 (Cap.)', 'Janice', 'Walmart', '茶檔 (Yaohan)',
  '百德', '愛家', '駿興', '金飯碗', '福苑',
  'Red Star®', '茶記', 'Sabo Ten', 'Oomomo', '台灣小吃',
  '利源', '好滋味', '澳門街', 'Zhao Feng', '茶檔',
  'Rice Holic (Empire)', '名人餐廳', 'Datang', '美而簾(Richmond)', '木屋店',
  '茶井', '雅谷', '萬藏 (Alex.)', '銀座', '銀記腸粉',
  '蜜桃', 'Grill King', 'Langley Farm Ric.', 'NING', '京門涮肉',
  'N-joy', '利民', '光明', 'Orchard', '金磨坊',
  '金百樂', '華昇', '三佳', '紫荊閣', 'Red Carrots',
  'Polar Bear', 'Happy House', 'GJ Farm', '四季果菜', 'Boiling Point',
  'Mohammld', 'Canada Farm', '廣豐'
];

// Vancouver area streets for realistic addresses
const streets = [
  'Main St', 'Broadway', 'Kingsway', 'Commercial Dr', 'Victoria Dr',
  'Fraser St', 'Knight St', 'Cambie St', 'Oak St', 'Granville St',
  '41st Ave', '49th Ave', 'Hastings St', 'Robson St', 'Davie St',
  'Alexandra Rd', 'No 3 Rd', 'Westminster Hwy', 'Capstan Way', 'Alderbridge Way',
  'Garden City Rd', 'Bridgeport Rd', 'Blundell Rd', 'Steveston Hwy', 'River Rd'
];

const cities = [
  'Vancouver', 'Richmond', 'Burnaby', 'Surrey', 'Langley', 'Coquitlam', 'New Westminster'
];

const deliveryAreas = [
  'Vancouver East', 'Vancouver West', 'Richmond Central', 'Richmond North', 'Burnaby',
  'Surrey', 'Langley', 'Tri-Cities', 'New Westminster', 'Downtown'
];

const billingCycles = ['daily-cash', 'semi-monthly', 'monthly'];

function randomElement(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function generatePhone() {
  const prefixes = ['604', '778', '236'];
  const prefix = randomElement(prefixes);
  const number = Math.floor(1000000 + Math.random() * 9000000);
  return `${prefix}-${number.toString().slice(0, 3)}-${number.toString().slice(3)}`;
}

function generatePostalCode() {
  const letters = 'ABCEGHJKLMNPRSTVWXYZ';
  const digits = '0123456789';
  return `V${randomElement(letters.split(''))}${randomElement(digits.split(''))} ` +
         `${randomElement(digits.split(''))}${randomElement(letters.split(''))}${randomElement(digits.split(''))}`;
}

async function addCustomers() {
  await initDatabase();

  console.log(`Adding ${customers.length} customers...`);

  let added = 0;
  let skipped = 0;

  for (const customerName of customers) {
    const customerId = uuidv4();
    const streetNumber = Math.floor(Math.random() * 9000) + 1000;
    const street = randomElement(streets);
    const city = randomElement(cities);
    const postalCode = generatePostalCode();
    const deliveryArea = randomElement(deliveryAreas);
    const billingCycle = randomElement(billingCycles);
    const phone = generatePhone();

    // Check if customer already exists
    const existing = db.prepare('SELECT customer_id FROM customers WHERE name_english = ? OR name_cantonese = ?')
      .get(customerName, customerName);

    if (existing) {
      console.log(`⏭ Skipped: ${customerName} (already exists)`);
      skipped++;
      continue;
    }

    // Determine if name is English or Cantonese
    const hasChineseChars = /[\u4e00-\u9fa5]/.test(customerName);

    db.prepare(`
      INSERT INTO customers (
        customer_id, name_english, name_cantonese, phone_primary,
        address_street, address_city, address_postal_code,
        delivery_area, billing_cycle, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      customerId,
      hasChineseChars ? '' : customerName,
      hasChineseChars ? customerName : '',
      phone,
      `${streetNumber} ${street}`,
      city,
      postalCode,
      deliveryArea,
      billingCycle
    );

    added++;
    console.log(`✓ Added: ${customerName} - ${phone} - ${city}`);
  }

  console.log(`\n📊 Summary:`);
  console.log(`✅ Added: ${added} customers`);
  console.log(`⏭ Skipped: ${skipped} customers (already exist)`);
  console.log(`📍 Total customers in database: ${added + skipped}`);
}

addCustomers().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
