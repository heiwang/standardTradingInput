# Quick Start Guide

## Setup (5 minutes)

### 1. Install Dependencies
```bash
cd D:\StandardTrading\delivery-system\backend
npm install
```

### 2. Initialize Database
```bash
npm run init-db
```

### 3. Run Tests
```bash
npm test
```

You should see:
```
🎉 ALL TESTS PASSED (5/5)
```

### 4. Start Server
```bash
npm start
```

Server will run at `http://localhost:3000`

## Test the API (Using the browser or curl)

### Check if server is running
Open browser: `http://localhost:3000/api/health`

You should see:
```json
{"status":"ok","message":"Delivery System API is running"}
```

### View test data created during tests
The automated tests create sample data. View it:

**List customers:**
```
http://localhost:3000/api/customers
```

**List products:**
```
http://localhost:3000/api/products
```

**List orders:**
```
http://localhost:3000/api/orders
```

## Common Operations

### Add a new customer
```bash
curl -X POST http://localhost:3000/api/customers \
  -H "Content-Type: application/json" \
  -d '{
    "name_cantonese": "張太",
    "name_english": "Mrs. Cheung",
    "phone_primary": "416-555-0010",
    "address_street": "100 Queen St",
    "address_city": "Toronto",
    "billing_cycle": "monthly"
  }'
```

### Add a new product
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name_cantonese": "西蘭花",
    "name_english": "Broccoli",
    "category": "vegetables",
    "is_common_item": 1,
    "current_base_cost": 2.50,
    "default_price": 4.00,
    "unit": "head"
  }'
```

### Simulate receiving an SMS order
```bash
curl -X POST http://localhost:3000/api/messages/receive-sms \
  -H "Content-Type: application/json" \
  -d '{
    "from": "416-555-0001",
    "body": "明天要三打大雞蛋"
  }'
```

### View SMS inbox
```
http://localhost:3000/api/messages
```

### Get today's daily summary
```bash
# Replace with today's date
curl "http://localhost:3000/api/reports/daily-summary?date=2026-01-13"
```

## Troubleshooting

### Port already in use
If port 3000 is already used, edit `.env` file:
```
PORT=3001
```

### Database errors
Delete the database file and reinitialize:
```bash
rm delivery_system.db
npm run init-db
```

### Reset test data
```bash
rm delivery_system.db
npm run init-db
npm test
```

## Next: Build the Frontend

The backend API is complete and working. Next steps:

1. **Build React frontend** for desktop/tablet use
2. **Build mobile PWA** for delivery workers
3. **Integrate Twilio** for real SMS receiving
4. **Add Google Maps** for route optimization
5. **Implement voice input** using Web Speech API

## API Documentation

See [README.md](README.md) for complete API documentation with all endpoints.

## Database Location

The SQLite database is stored at:
```
D:\StandardTrading\delivery-system\backend\delivery_system.db
```

You can open it with any SQLite viewer (e.g., DB Browser for SQLite) to inspect the data.

## Development Mode

For auto-reload during development:
```bash
npm run dev
```

This uses nodemon to automatically restart the server when you change files.
