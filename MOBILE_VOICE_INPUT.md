# Mobile Voice Input Setup Guide

## The Problem

Voice input (microphone access) requires HTTPS when accessing from a phone/tablet. When you access `http://192.168.5.110:3001` from your phone, the browser blocks microphone access for security reasons.

## ✅ Solution: Use HTTPS

The frontend is now configured to run with HTTPS.

### Step 1: Access with HTTPS on Your Phone

Instead of: `http://192.168.5.110:3001`

Use: **`https://192.168.5.110:3001`** (note the `https`)

### Step 2: Accept the Security Warning

Since we're using a self-signed certificate for development, your browser will show a security warning:

**On Chrome/Safari:**
1. You'll see "Your connection is not private" or "This site is not secure"
2. Click **"Advanced"** or **"Show Details"**
3. Click **"Proceed to 192.168.5.110 (unsafe)"** or **"Continue to website"**

This is safe because:
- It's your own local server on your home network
- The certificate is self-signed (not verified by a third party)
- All data stays on your local network

### Step 3: Enable Microphone Permission

After accepting the certificate:
1. The app will load
2. Go to **Order Entry** page
3. Click the microphone button 🎤
4. Browser will ask for microphone permission
5. Tap **"Allow"**

Now voice input will work! 🎉

## Alternative: Use Computer Instead of Phone

If you don't want to deal with certificates, you can use the app on your computer:

**On your computer:** `http://localhost:3001`

Voice input works on `localhost` without HTTPS because browsers trust localhost.

## Why HTTPS is Required

Browsers require secure connections (HTTPS) for sensitive features like:
- Microphone access
- Camera access
- Location access
- Clipboard access

This is a security feature to prevent malicious websites from accessing your microphone without permission.

## Network URLs

- **Frontend (HTTPS):** `https://192.168.5.110:3001`
- **Backend (HTTP):** `http://192.168.5.110:3000` (internal API calls)

The frontend automatically handles mixed content (HTTPS → HTTP) for API calls on the same network.

## Troubleshooting

### "Not allowed" error when clicking microphone
- Make sure you're using **`https://`** not `http://`
- Accept the security certificate warning
- Check that you granted microphone permission

### "Connection refused" or "Can't connect"
- Make sure both servers are running:
  ```bash
  # Terminal 1: Backend
  cd D:\StandardTrading\delivery-system\backend
  npm start

  # Terminal 2: Frontend
  cd D:\StandardTrading\delivery-system\frontend
  npm start
  ```

### "Mixed content" errors in browser console
- This is expected and should be automatically handled
- If it blocks API calls, you may need to enable "insecure content" in browser settings

### Voice recognition not working even after accepting certificate
- Try Chrome on Android (best Cantonese support)
- Make sure you're connected to the same WiFi network
- Check that microphone works in other apps
- Grant microphone permission when browser asks

## Best Browser for Voice Input

**Recommended:** Chrome on Android
- Best Cantonese voice recognition
- Works seamlessly with HTTPS self-signed certificates
- Fast and responsive

**Also works:**
- Chrome on desktop (OK for English, less accurate for Cantonese)
- Edge on desktop
- Safari on iOS (accept certificate, then grant mic permission)

**Won't work:**
- Firefox (doesn't support Web Speech API)
- Old browsers

## Production Deployment

For production use, you would:
1. Get a proper SSL certificate (Let's Encrypt is free)
2. Use a domain name instead of IP address
3. Deploy to a cloud server
4. Use HTTPS for both frontend and backend

But for local development/home use, the self-signed certificate works fine!
