# 🍄 Standard Trading Delivery System - START HERE

## What Is This?

A complete delivery management system for your dad's produce delivery business with:
- ✅ Customer & product management
- ✅ **Cantonese voice input for orders** (the main feature!)
- ✅ SMS message parsing
- ✅ Automatic pricing (custom per customer)
- ✅ Billing statements
- ✅ Daily sales reports

## Quick Start (Easy Way)

### 1. One-Click Startup

**Double-click this file:**
```
D:\StandardTrading\delivery-system\start-servers.bat
```

This will:
- Start the backend server (port 3000)
- Start the frontend server (port 3001)
- Open your browser automatically to http://localhost:3001

### 2. Start Using It

1. **Add some customers** - Click "Customers" → "+ Add Customer"
2. **Add some products** - Click "Products" → "+ Add Product"
3. **Try voice input:**
   - Go to "Order Entry"
   - Select a customer
   - Click the red 🎤 microphone button
   - Speak in Cantonese: "兩打大雞蛋" (2 dozen large eggs)
   - Watch items appear automatically!

## Quick Start (Manual Way)

If the batch file doesn't work, run these commands:

```bash
# Terminal 1: Backend
cd D:\StandardTrading\delivery-system\backend
npm start

# Terminal 2: Frontend (in a new terminal)
cd D:\StandardTrading\delivery-system\frontend
npm start
```

Then open: http://localhost:3001

## First Time Setup

If you just cloned this or it's your first time:

```bash
# 1. Install backend dependencies
cd D:\StandardTrading\delivery-system\backend
npm install

# 2. Initialize database
npm run init-db

# 3. Run tests (optional)
npm test

# 4. Install frontend dependencies
cd D:\StandardTrading\delivery-system\frontend
npm install

# 5. Start servers (see Quick Start above)
```

## 📚 Documentation

- **[FRONTEND_GUIDE.md](FRONTEND_GUIDE.md)** - Complete frontend usage guide
  - How to use voice input
  - How each page works
  - Troubleshooting
  - Browser requirements

- **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** - Full project overview
  - What's been built
  - Test results
  - Architecture decisions
  - Next steps

- **[README.md](README.md)** - API documentation
  - All backend endpoints
  - Database schema
  - Usage examples

- **[QUICKSTART.md](QUICKSTART.md)** - Backend setup guide
  - API testing
  - Database management
  - Common operations

## 🎤 Voice Input - The Killer Feature

**IMPORTANT: Voice recognition only works in Chrome or Edge!**

### How to Use
1. Go to "Order Entry" page
2. Select a customer from the left panel
3. Click the red 🎤 microphone button (it turns green when listening)
4. Speak your order in Cantonese
5. Products and quantities are automatically extracted and added

### What You Can Say
- "兩打大雞蛋" → Adds 2 dozen large eggs
- "三公斤大菇" → Adds 3 kg large mushrooms
- "一斤西蘭花" → Adds 1 lb broccoli

### Tips
- Speak clearly, not too fast
- Say quantity BEFORE product name
- The system knows your product names (Cantonese & English)
- Always review what was added before creating order
- If voice doesn't work, use the manual dropdown

## 🖥️ System Requirements

### Browser (CRITICAL for voice input)
- ✅ **Chrome** (Desktop or Android) - RECOMMENDED
- ✅ **Edge** (Desktop)
- ❌ **Firefox** - Voice input will NOT work
- ❌ **Safari** - Voice input will NOT work

### Software
- Node.js v16 or higher
- npm (comes with Node.js)
- Windows, Mac, or Linux

### Hardware
- Microphone (for voice input)
- Internet connection (voice recognition uses cloud API)

## 📱 Using on Phone/Tablet

The voice input works BETTER on phones (especially Android Chrome)!

### Setup
1. Find your computer's IP address:
   ```bash
   ipconfig
   ```
   Look for "IPv4 Address" (e.g., 192.168.1.100)

2. Make sure phone is on same WiFi network

3. On phone, open Chrome and go to:
   ```
   http://YOUR_IP_ADDRESS:3001
   ```
   Replace YOUR_IP_ADDRESS with the IP from step 1

4. Click microphone and speak - should work better than desktop!

## 🗂️ File Structure

```
D:\StandardTrading\delivery-system\
├── backend/                    # Backend API (Node.js + Express)
│   ├── routes/                # API endpoints (7 modules)
│   ├── utils/                 # Message parser
│   ├── database.js            # Database wrapper
│   ├── init-database.js       # Schema setup
│   ├── server.js              # Express server
│   ├── delivery_system.db     # SQLite database (created after init)
│   └── package.json
│
├── frontend/                   # Frontend UI (React)
│   ├── src/
│   │   ├── pages/            # 6 main pages
│   │   │   ├── Dashboard.js
│   │   │   ├── Customers.js
│   │   │   ├── Products.js
│   │   │   ├── OrderEntry.js    # WITH VOICE INPUT!
│   │   │   ├── MessageInbox.js
│   │   │   └── Billing.js
│   │   ├── services/
│   │   │   └── api.js         # API client
│   │   ├── hooks/
│   │   │   └── useVoiceRecognition.js  # Voice input
│   │   ├── App.js             # Main app + routing
│   │   └── App.css            # Styling
│   ├── public/
│   ├── package.json
│   └── .env                   # PORT=3001
│
├── start-servers.bat           # One-click startup (Windows)
├── START_HERE.md              # This file
├── FRONTEND_GUIDE.md          # Frontend documentation
├── PROJECT_SUMMARY.md         # Project overview
├── README.md                  # API documentation
└── QUICKSTART.md              # Backend setup guide
```

## 🔧 Common Issues

### "Port already in use"
- Backend uses port 3000
- Frontend uses port 3001
- Make sure nothing else is using these ports
- Kill old processes if needed

### Voice input not working
- **Use Chrome or Edge** (Firefox/Safari don't support it)
- Allow microphone permissions when browser asks
- Check internet connection (voice API needs internet)
- Try on Android Chrome for better Cantonese recognition

### "Network Error" when creating order
- Backend not running - start it first
- Check http://localhost:3000/api/health to verify backend is up

### Database errors
- Delete `backend/delivery_system.db` and run `npm run init-db` again

## 🎯 Daily Workflow for Your Dad

### Morning: Take Orders
1. Open http://localhost:3001
2. Go to "Order Entry"
3. For each customer:
   - Select/search customer name
   - Click 🎤 microphone
   - Speak order in Cantonese
   - Review items
   - Click "Create Order"

### During Day: Check Progress
- Go to "Dashboard" to see today's summary
- Total orders, revenue, costs, profit

### End of Period: Generate Bills
1. Go to "Billing & Statements"
2. Click "+ Generate Statement"
3. Select customer and date range
4. Print or save as needed

### Record Payments
1. Go to "Billing & Statements"
2. Find customer's statement
3. Click "Record Payment"
4. Enter amount, method (cash/cheque), date

## 🚀 What Works Now

- ✅ Full customer management (add/edit/delete)
- ✅ Full product management with pricing
- ✅ Voice-powered order entry (Cantonese)
- ✅ Manual order entry (dropdown selection)
- ✅ Automatic pricing (custom per customer or default)
- ✅ SMS inbox with parsed messages
- ✅ Billing statement generation
- ✅ Payment recording and tracking
- ✅ Daily sales reports
- ✅ All backend tested with automated scenarios

## 🔜 What's NOT Yet Built

- Mobile delivery app for drivers
- Real SMS integration via Twilio (backend ready, needs config)
- Google Maps route optimization (backend ready, needs API key)
- Multi-user login/authentication
- Email statements automatically
- Print route sheets

## 💡 Tips for Success

1. **Add all customers first** - Makes order entry faster
2. **Mark common items** - These show up in Order Entry dropdown
3. **Use voice input** - Way faster than typing!
4. **Always review voice results** - Accuracy varies, double-check quantities
5. **Backup database regularly** - Copy `backend/delivery_system.db` file

## 📞 Need Help?

- Check browser console (F12) for error messages
- Read [FRONTEND_GUIDE.md](FRONTEND_GUIDE.md) for detailed troubleshooting
- Database file location: `D:\StandardTrading\delivery-system\backend\delivery_system.db`

## 🎉 You're Ready!

Everything is set up and working. Your dad can start using it right now!

**Start the servers and go to:** http://localhost:3001

The voice input feature will save tons of time on order entry! 🎤
