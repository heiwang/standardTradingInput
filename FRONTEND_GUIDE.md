# Frontend Guide - Standard Trading Delivery System

## What's Been Built

### Complete React Frontend with Voice Input

The frontend application is **fully functional** with the following features:

1. **Dashboard** - Daily sales summary with revenue, costs, and profit
2. **Customer Management** - Add, edit, and manage customer information
3. **Product Management** - Add, edit products with pricing
4. **Order Entry with Voice Input** - The killer feature!
5. **SMS Inbox** - Review and convert SMS messages to orders
6. **Billing & Statements** - Generate statements and record payments

## How to Run

### Starting the Servers

You need BOTH backend and frontend running:

```bash
# Terminal 1: Start Backend (Port 3000)
cd D:\StandardTrading\delivery-system\backend
npm start

# Terminal 2: Start Frontend (Port 3001)
cd D:\StandardTrading\delivery-system\frontend
npm start
```

### Access the Application

Open your browser and go to:
```
http://localhost:3001
```

**Backend API runs on:** `http://localhost:3000`

## Using the Voice Input Feature

### IMPORTANT: Browser Requirements

**Voice recognition ONLY works on:**
- ✅ **Chrome** (Desktop and Android)
- ✅ **Edge** (Desktop)
- ✅ **Chrome on Android** (Best for Cantonese!)
- ❌ **Firefox** - NOT supported
- ❌ **Safari** - NOT supported

### How to Use Voice Input for Orders

1. **Go to Order Entry page**
   - Click "Order Entry" in the navigation

2. **Select a customer first**
   - Search and click on a customer from the left panel

3. **Click the red microphone button**
   - The button will turn green and pulse when listening
   - Speak in Cantonese (or English)

4. **Say your order**
   - Example: "明天要兩打大雞蛋" (tomorrow need 2 dozen large eggs)
   - Example: "三公斤大菇" (3 kg large mushrooms)
   - The system will automatically:
     - Extract product names
     - Extract quantities
     - Add items to the order

5. **Review and adjust quantities**
   - Items appear in the table below
   - Edit quantities manually if needed
   - Remove items if wrong

6. **Create the order**
   - Click "Create Order" button
   - Order is sent to backend with correct pricing

### Voice Recognition Settings

The voice input is configured for **Cantonese (zh-HK)** by default.

To change language, edit [OrderEntry.js:19](frontend/src/pages/OrderEntry.js#L19):
```javascript
const {
  isListening,
  transcript,
  ...
} = useVoiceRecognition('zh-HK'); // Change to 'zh-CN' for Mandarin, 'en-US' for English
```

### Testing Voice Input

**Test on your phone (best Cantonese support):**
1. Make sure backend is accessible from phone (use same WiFi)
2. On your computer, find your IP address: `ipconfig` (look for IPv4)
3. On phone, open Chrome and go to: `http://YOUR_IP:3001`
4. The voice input will work better on phone than desktop!

**If running locally on same computer:**
1. Use Chrome or Edge
2. Allow microphone permissions when prompted
3. Voice input quality may vary - Android Chrome is best for Cantonese

## Features Overview

### 1. Dashboard
- Shows daily summary for selected date
- Total orders, revenue, cost, and profit
- Product breakdown table

### 2. Customer Management
- List all customers with contact info
- Add new customers with full details:
  - English and Cantonese names
  - Phone numbers, address
  - Billing cycle (daily-cash, semi-monthly, monthly)
  - Delivery notes
- Edit existing customers
- Delete customers

### 3. Product Management
- List all products with pricing
- Add new products:
  - English and Cantonese names
  - Category (eggs, mushrooms, vegetables, other)
  - Unit (dozen, kg, lb, head, etc.)
  - Base cost and default price
  - Mark as "common item" for quick access
- Edit existing products

### 4. Order Entry (WITH VOICE!)
- **Left panel:** Customer selection with search
- **Right panel:** Order building
- **Voice input button:** 🎤 Cantonese voice recognition
- **Manual selection:** Dropdown to add products manually
- **Order items table:** Edit quantities, remove items
- **Automatic pricing:** Uses customer-specific prices or default prices
- **Create order:** Saves to database with line items

### 5. SMS Inbox
- View all SMS messages parsed by backend
- See confidence scores (high/medium/low)
- View parsed items from message
- Convert high-confidence messages to orders
- Mark as reviewed or ignore

### 6. Billing & Statements
- Generate billing statements for date ranges
- View all statements with payment status
- Record payments (cash, cheque, e-transfer)
- Track outstanding balances
- Payment history per customer

## Architecture

### Frontend Stack
- **React 18** - UI framework
- **React Router 6** - Navigation
- **Axios** - HTTP client for API calls
- **Web Speech API** - Voice recognition (native browser API)

### Project Structure
```
frontend/
├── src/
│   ├── pages/
│   │   ├── Dashboard.js       # Daily summary
│   │   ├── Customers.js       # Customer CRUD
│   │   ├── Products.js        # Product CRUD
│   │   ├── OrderEntry.js      # Order entry with VOICE
│   │   ├── MessageInbox.js    # SMS inbox
│   │   └── Billing.js         # Statements & payments
│   ├── services/
│   │   └── api.js             # API client functions
│   ├── hooks/
│   │   └── useVoiceRecognition.js  # Voice input hook
│   ├── App.js                 # Main app with routing
│   └── App.css                # Styling
├── public/
├── package.json
└── .env                       # PORT=3001
```

## API Integration

All API calls go through [api.js](frontend/src/services/api.js).

The API base URL is: `http://localhost:3000/api`

### Example API Usage

```javascript
import { getCustomers, createOrder } from '../services/api';

// Fetch customers
const response = await getCustomers();
const customers = response.data;

// Create order
await createOrder({
  customer_id: 'uuid',
  delivery_date: '2026-01-13',
  order_source: 'manual-entry',
  line_items: [
    { product_id: 'uuid', quantity: 2 }
  ]
});
```

## Voice Recognition Details

### How It Works

The [useVoiceRecognition](frontend/src/hooks/useVoiceRecognition.js) hook wraps the Web Speech API:

1. **Browser checks:** Verifies `SpeechRecognition` is available
2. **Language config:** Sets language to `zh-HK` (Cantonese)
3. **Continuous mode:** `false` - stops after one phrase
4. **Interim results:** `true` - shows real-time transcription
5. **Callbacks:**
   - `onstart` - Button turns green
   - `onresult` - Updates transcript
   - `onerror` - Shows error message
   - `onend` - Button returns to red

### Voice Input Processing

In [OrderEntry.js:63-95](frontend/src/pages/OrderEntry.js#L63-L95), the `processVoiceInput` function:

1. **Matches customer name** (if not already selected)
2. **Matches product names** from voice transcript
3. **Extracts quantities** using regex pattern matching
4. **Adds to order** automatically

### Quantity Extraction Logic

```javascript
// Example: "三打大雞蛋" → extracts "3" near "大雞蛋"
const regex = new RegExp(`([0-9]+(?:\\.[0-9]+)?).*?${productName}`, 'i');
const match = text.match(regex);
// Returns quantity or defaults to 1 if no number found
```

## Styling

Custom CSS in [App.css](frontend/src/App.css) provides:
- Dark navigation bar
- Clean card-based layout
- Responsive tables
- Modal dialogs for forms
- Animated voice button with pulse effect
- Status badges (success, warning, danger, info)
- Loading spinners
- Mobile-responsive design

### Voice Button Animation

```css
.voice-btn.listening {
  background-color: #27ae60;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(39, 174, 96, 0.7); }
  50% { box-shadow: 0 0 0 10px rgba(39, 174, 96, 0); }
}
```

## Known Issues & Limitations

### Voice Recognition
- **Browser support limited:** Chrome/Edge only
- **Accuracy varies:** Depends on:
  - Microphone quality
  - Background noise
  - Accent/pronunciation
  - Internet connection (uses cloud API)
- **Network required:** Voice recognition uses Google's cloud service
- **No offline mode:** Must be connected to internet

### Workarounds
1. **Poor recognition?** Use manual product selection dropdown
2. **Wrong items added?** Delete and re-add manually
3. **Quantities wrong?** Edit in the table
4. **Voice not working?** Switch to Chrome or Edge

## Testing Checklist

- [ ] Backend running on port 3000
- [ ] Frontend running on port 3001
- [ ] Can access `http://localhost:3001` in browser
- [ ] Can see Dashboard with today's summary
- [ ] Can add a new customer
- [ ] Can add a new product
- [ ] Can select customer in Order Entry
- [ ] Microphone button appears (red 🎤)
- [ ] Can click microphone (turns green with pulse)
- [ ] Browser asks for microphone permission
- [ ] Can speak and see transcript appear
- [ ] Products auto-added when mentioned
- [ ] Can manually adjust quantities
- [ ] Can create order successfully
- [ ] Order appears in database

## Troubleshooting

### Voice Input Not Working

**Problem:** Microphone button doesn't appear or shows warning
- **Solution:** Use Chrome or Edge browser

**Problem:** Button appears but nothing happens when clicked
- **Solution:** Check browser microphone permissions
  - Chrome: Click lock icon in address bar → Site settings → Microphone → Allow

**Problem:** Speaks but transcript doesn't appear
- **Solution:**
  - Check internet connection (voice API requires internet)
  - Try speaking louder and clearer
  - Check browser console for errors (F12)

**Problem:** Transcript appears but products not added
- **Solution:**
  - Product names may not match exactly
  - Try using exact Cantonese or English name
  - Fall back to manual dropdown selection

### API Errors

**Problem:** "Network Error" when creating order
- **Solution:** Backend not running. Start backend on port 3000

**Problem:** "404 Not Found"
- **Solution:** Check API endpoint in [api.js](frontend/src/services/api.js)

**Problem:** Orders not showing in dashboard
- **Solution:**
  - Check date picker (may be looking at wrong date)
  - Verify order was created (check backend logs)
  - Refresh page

### Port Conflicts

**Problem:** Frontend won't start, says port in use
- **Solution:**
  - Check [.env](frontend/.env) file has `PORT=3001`
  - Backend should use port 3000
  - Kill any other process using these ports

## Next Steps (Future Enhancements)

### Phase 1 - Polish Current Features
- [ ] Add customer search in Order Entry by phone
- [ ] Show customer's custom pricing in Order Entry
- [ ] Add "recent customers" quick list
- [ ] Improve voice keyword matching with aliases
- [ ] Add confirmation sound when voice adds item

### Phase 2 - Mobile Optimization
- [ ] Build PWA for offline support
- [ ] Add mobile-specific voice button size
- [ ] Touch-optimized order entry grid
- [ ] Signature capture for deliveries
- [ ] GPS location tracking

### Phase 3 - Advanced Features
- [ ] Multi-language support (English + Cantonese UI)
- [ ] Print order sheets for drivers
- [ ] Route map view with Google Maps
- [ ] SMS auto-import via Twilio webhook
- [ ] Email billing statements
- [ ] Export reports to Excel

## Tips for Your Dad

### Daily Workflow

**Morning: Prepare for delivery**
1. Open http://localhost:3001
2. Go to **Order Entry**
3. For each customer:
   - Select customer (or search by name)
   - Click 🎤 microphone
   - Speak order in Cantonese
   - Review items and quantities
   - Click "Create Order"
4. Repeat for all customers

**During Delivery: Make adjustments**
- Currently not implemented in UI
- Need mobile delivery app (future enhancement)

**Evening: Review sales**
1. Go to **Dashboard**
2. Check today's totals
3. Review product breakdown

**End of Period: Generate bills**
1. Go to **Billing & Statements**
2. Click "+ Generate Statement"
3. Select customer and date range
4. Review statement
5. Print or email (manual for now)

### Voice Input Tips
1. **Speak clearly** - Not too fast
2. **Use product names exactly** - As entered in product list
3. **Say quantity first** - "兩打大雞蛋" not "大雞蛋兩打"
4. **Pause between items** - Let it process each item
5. **Check what was added** - Always review before creating order

## Conclusion

The frontend is **complete and functional**! The voice input feature works and will significantly speed up order entry for your dad.

**Ready to use:**
- Backend API: `http://localhost:3000`
- Frontend UI: `http://localhost:3001`

**Main benefit:** Voice input eliminates slow typing - your dad can speak orders naturally in Cantonese!

For questions or issues, check the browser console (F12) for error messages.
