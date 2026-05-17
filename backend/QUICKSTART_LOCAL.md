# Quick Start - Local Development & Testing

Get the full video downloader system running locally in **5 minutes**.

## Prerequisites

```bash
node --version      # v18+ required
npm --version       # v9+
redis-server --version  # Required for queue
```

## 1️⃣ Backend Setup (Terminal 1)

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
chmod +x .env
# Edit .env and add your Firebase credentials

# Start backend server (runs on port 5000)
npm run dev
```

**Expected Output:**
```
🚀 Server running on http://localhost:5000
Environment: development
Connected clients: 0
```

## 2️⃣ Frontend Setup (Terminal 2)

```bash
# Navigate to frontend
cd client

# Install dependencies
npm install

# Start frontend (will open on http://localhost:3000)
npm start
```

**Expected Output:**
```
Compiled successfully!
→ Local:   http://localhost:3000
→ press q to quit
```

## 3️⃣ Run Integration Tests (Terminal 3)

```bash
# Make test script executable
chmod +x TEST_INTEGRATION.sh

# Run tests
./TEST_INTEGRATION.sh
```

**Expected Output:**
```
[Test 1/5] Backend health check...
✓ Backend is running

[Test 2/5] Admin analytics endpoint...
✓ Admin stats endpoint working

[Test 3/5] Download queue health...
✓ Queue is healthy

[Test 4/5] Media URL validation...
✓ Media validation working

[Test 5/5] System diagnostic...
✓ All critical endpoints responsive
```

## 4️⃣ Test End-to-End Flow

### In Frontend App:

1. **Paste a test URL**
   ```
   https://www.youtube.com/watch?v=dQw4w9WgXcQ
   (or any public video)
   ```

2. **Select Format & Quality**
   - Format: `video` or `audio`
   - Quality: `720p`, `480p`, etc.

3. **Click Download**
   - You'll see a confirmation alert
   - Download appears in "Active Downloads"

4. **Monitor Real-Time Progress**
   - Progress bar updates live via Socket.IO
   - Shows: queued → downloading → processing → completed

5. **View Firestore Data (Optional)**
   ```bash
   # In separate terminal
   npm install -g firebase-tools
   firebase emulator:start
   
   # Or view in Firebase Console
   # https://console.firebase.google.com
   ```

## 🔍 Admin Dashboard

View system metrics and download history:

```bash
# System stats
curl http://localhost:5000/api/admin/stats

# Download history (first 50)
curl http://localhost:5000/api/admin/downloads?page=0&limit=50

# Queue health
curl http://localhost:5000/api/admin/queue

# Failed downloads
curl http://localhost:5000/api/admin/errors
```

**Example Response (stats):**
```json
{
  "totalDownloads": 12,
  "completedDownloads": 8,
  "failureRate": 0.08,
  "platforms": {
    "youtube": 8,
    "twitter": 2,
    "tiktok": 2
  },
  "statusBreakdown": {
    "completed": 8,
    "downloading": 2,
    "queued": 1,
    "failed": 1
  }
}
```

## 📊 Monitor Queue in Real-Time

```bash
# Watch queue status continuously
watch -n 1 'curl -s http://localhost:5000/api/admin/queue | jq .'

# Or get one-time snapshot
curl http://localhost:5000/api/admin/queue | jq '.'
```

## 🐛 Debugging

### Backend Logs
```bash
# Terminal 1 auto-streams backend logs
# Look for:
# - Download worker events
# - FFmpeg progress
# - Firebase upload status
# - Socket.IO connections
```

### Frontend Console
```bash
# In browser DevTools (F12)

# Socket.IO events
localStorage.debug = '*'  // Enable all debug logs
// Watch Console tab for real-time events

# Network tab
// Filter by WS to see Socket.IO messages
```

### Redis Queue
```bash
# Check queue status directly
redis-cli keys "bull:*"
redis-cli hgetall "bull:downloads:1"  # Check job details
```

## 🚀 Production Deployment

Once tested locally, deploy to production:

```bash
# Follow DEPLOYMENT_GUIDE.md for cloud setup
# Key steps:
# 1. Deploy backend to Cloud Run / App Engine
# 2. Configure PM2 for clustering
# 3. Setup Redis Cloud instance
# 4. Deploy frontend to Vercel / Firebase Hosting
# 5. Configure CORS and security headers
# 6. Enable SSL/TLS certificates
```

## 📝 Project Structure

```
yt-video-dow/
├── backend/
│   ├── src/
│   │   ├── routes/           # API endpoints
│   │   ├── services/         # Business logic (yt-dlp, ffmpeg, storage)
│   │   ├── workers/          # Download queue worker
│   │   ├── sockets/          # Socket.IO real-time events
│   │   ├── config/           # Firebase, Redis, environment
│   │   └── queue/            # BullMQ setup
│   ├── ecosystem.config.js   # PM2 production config
│   └── package.json
│
├── client/
│   ├── src/
│   │   ├── screens/          # UI screens (Home, History, etc)
│   │   ├── components/       # Reusable components
│   │   ├── services/         # API client, Socket.IO
│   │   ├── stores/           # Zustand state management
│   │   ├── hooks/            # Custom hooks (useDownloadSync)
│   │   └── theme/            # Design system
│   └── package.json
│
├── TEST_INTEGRATION.sh       # Integration test script
└── DEPLOYMENT_GUIDE.md       # Production deployment guide
```

## ✅ Verification Checklist

- [ ] Backend running on `http://localhost:5000`
- [ ] Frontend running on `http://localhost:3000`
- [ ] Redis connected (check backend logs)
- [ ] Firebase credentials loaded (no auth errors)
- [ ] Admin stats endpoint returns data
- [ ] Can paste a media URL
- [ ] Can select format/quality
- [ ] Can start a download
- [ ] Progress bar updates in real-time
- [ ] Download completes successfully

## 🆘 Common Issues

| Issue | Solution |
|-------|----------|
| Backend won't start | Check Redis running: `redis-cli ping` |
| Firebase auth error | Verify .env has correct credentials |
| Socket.IO not connecting | Check backend is running, CORS configured |
| Downloads stuck in "queued" | Restart worker: `pm2 restart "Download Worker"` |
| Frontend can't reach backend | Verify `REACT_APP_API_URL` in .env |

## 📞 Support

- **Backend Issues**: Check `/backend/logs/`
- **Frontend Issues**: Check browser DevTools Console
- **Queue Issues**: Check Redis: `redis-cli`
- **Storage Issues**: Check Firebase Console

---

**You're all set!** Your production download system is now running locally. 🎉
