# 🚀 QUICKSTART - Firebase + Real Backend Integration

## 5-Minute Setup Overview

This guide helps you transition from fake demo downloads to a real production system with Firebase and a Node.js backend.

---

## 📌 WHAT YOU GET

✅ **Real Authentication**: Google Sign-In via Firebase  
✅ **Real Metadata**: Actual video info from yt-dlp  
✅ **Real Downloads**: Actual file downloads via backend  
✅ **Real Progress Tracking**: Live updates from server  
✅ **Real Storage**: Firebase Cloud Storage  
✅ **Real Notifications**: Firebase Cloud Messaging  
✅ **Real Analytics**: Firestore-backed analytics  

---

## 🎯 IMMEDIATE NEXT STEPS

### Step 1: Create Firebase Project (5 min)

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Create a new project" or "Add project"
3. Name it: `yt-video-downloader` (or your name)
4. Continue through setup, enabling Analytics
5. Accept all defaults

### Step 2: Enable Firebase Services (5 min)

In your Firebase project:

1. **Authentication**:
   - Left sidebar → Authentication
   - Sign-in method → Google → Enable → Save

2. **Firestore**:
   - Left sidebar → Firestore Database
   - Create database → Start in production mode

3. **Storage**:
   - Left sidebar → Storage
   - Create bucket

4. **Cloud Messaging** (optional now):
   - Left sidebar → Cloud Messaging
   - Note the Sender ID

### Step 3: Get Firebase Credentials (3 min)

1. Click the gear icon (⚙️) → Project Settings
2. Go to "Service Accounts" tab
3. Click "Generate New Private Key" → Save as `serviceAccountKey.json`
4. Go to "General" tab → Copy credentials

### Step 4: Configure Frontend (2 min)

```bash
# 1. Copy env template
cp .env.example .env.local

# 2. Edit .env.local with Firebase credentials from Firebase Console
# (Fields starting with EXPO_PUBLIC_FIREBASE_*)

# 3. Install dependencies
npm install firebase @react-native-google-signin/google-signin zustand
```

### Step 5: Test Firebase Connection (2 min)

Create a quick test file `src/test-firebase.ts`:

```typescript
import { auth } from '@/config/firebase';

export async function testFirebase() {
  console.log('Firebase initialized:', auth);
  console.log('Auth ready:', auth.currentUser === null);
}
```

Run in your app to verify setup works.

### Step 6: Create Backend Project (5 min)

```bash
# In a NEW terminal window, in a different directory
mkdir yt-video-downloader-backend
cd yt-video-downloader-backend

npm init -y
npm install express cors firebase-admin dotenv bull redis

# Create basic folder structure
mkdir -p src/{config,routes,controllers,services,models}
```

### Step 7: Setup Backend (5 min)

Create `backend/src/app.ts`:

```typescript
import express from 'express';
import cors from 'cors';
import * as admin from 'firebase-admin';

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Firebase Admin
const serviceAccount = require('../serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK' });
});

// Get media info (stub - returns mock data for now)
app.post('/api/media/info', async (req, res) => {
  const { url } = req.body;
  res.json({
    data: {
      id: 'demo-video-123',
      title: 'Demo Video (Backend Connected)',
      platform: 'youtube',
      thumbnail: 'https://via.placeholder.com/320x180',
      duration: 600,
      contentType: 'video',
    },
  });
});

app.listen(3000, () => {
  console.log('Backend server running on http://localhost:3000');
});
```

Create `backend/package.json` scripts:
```json
{
  "scripts": {
    "dev": "ts-node src/app.ts",
    "start": "node dist/app.js"
  }
}
```

### Step 8: Run Backend

```bash
cd backend
npm install -g ts-node
npm run dev

# Should output: Backend server running on http://localhost:3000
```

### Step 9: Update Frontend API URL

In `.env.local`:
```
EXPO_PUBLIC_API_URL=http://localhost:3000/api
```

### Step 10: Test Integration (2 min)

In your app code, test the API call:

```typescript
import { mediaAPIService } from '@/services/mediaAPIService';

async function testAPI() {
  const info = await mediaAPIService.fetchMediaInfo(
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
  );
  console.log('Media Info:', info);
}
```

---

## 📊 Current Architecture Flow

```
Frontend (Your App)
  ↓
GoogleSignInButton
  ↓ (user taps)
Firebase Auth (Google Sign-In)
  ↓ (signed in)
useAuthStore (manages JWT)
  ↓ (user enters URL)
apiClient (/api/media/info)
  ↓ (with Bearer token)
Backend Express Server
  ↓ (verifies token)
Real API Logic (to be implemented)
  ↓
Backend sends data back
  ↓
Frontend displays metadata
```

---

## ✅ Verification Checklist

- [ ] Firebase project created
- [ ] Google Sign-In enabled in Firebase
- [ ] `.env.local` configured with Firebase credentials
- [ ] `npm install firebase` completed
- [ ] Backend directory created
- [ ] Backend `npm install` completed
- [ ] Backend running on `http://localhost:3000`
- [ ] Frontend `.env.local` has correct `EXPO_PUBLIC_API_URL`
- [ ] Can see auth state in app
- [ ] Can see backend health at `http://localhost:3000/api/health`

---

## 🆘 Troubleshooting

### "Cannot find module 'firebase'"
```bash
npm install firebase @react-native-google-signin/google-signin
```

### "Cannot find module 'firebase-admin'" (Backend)
```bash
cd backend
npm install firebase-admin
```

### "Cannot POST /api/media/info"
- Ensure backend is running: `npm run dev` in backend directory
- Check API URL in `.env.local` matches backend URL

### "JWT token error"
- User not signed in - they need to tap Google Sign-In button first
- Backend not verifying tokens correctly - use Firebase Admin SDK validation

### Backend won't start
- Ensure port 3000 is not in use
- Check Node.js version: `node --version` (should be 16+)
- Try: `npm install -g ts-node`

---

## 📚 DETAILED DOCUMENTATION

For more details, read (in order):

1. **`PRODUCTION_SYSTEM_OVERVIEW.md`** ← Architecture overview
2. **`SETUP_GUIDE.md`** ← Complete setup with all details
3. **`BACKEND_ARCHITECTURE.md`** ← Backend API design
4. **`MIGRATION_GUIDE.md`** ← How to replace fake code

---

## 🎯 NEXT: Replace Fake Download Code

After backend is running:

1. Update `src/services/metadataService.ts` to call real API
2. Update quality/format options to query backend
3. Implement real download start in download store
4. Implement progress polling loop
5. Update UI to show real data

See **`MIGRATION_GUIDE.md`** for step-by-step code changes.

---

## 🚀 PRODUCTION CHECKLIST

Once everything is working locally:

- [ ] Set up backend database (Firebase/PostgreSQL)
- [ ] Deploy backend to cloud (Heroku/Railway/Render)
- [ ] Update frontend `EXPO_PUBLIC_API_URL` to production URL
- [ ] Set up CORS for production domain
- [ ] Enable HTTPS
- [ ] Set up logging/monitoring
- [ ] Test end-to-end on real device
- [ ] Deploy frontend to app stores

---

## 💡 QUICK REFERENCE

### Frontend Entry Point
```
src/config/firebase.ts → Firebase config
src/stores/authStore.ts → Auth state
src/components/GoogleSignInButton.tsx → Sign-in UI
src/services/apiClient.ts → API communication
```

### Backend Entry Point
```
backend/src/app.ts → Express server
Add routes in: backend/src/routes/
Add services in: backend/src/services/
Add models in: backend/src/models/
```

### Key Files Created
- ✅ Frontend: Firebase config, auth services
- ✅ Frontend: API client layer
- ✅ Documentation: 4 comprehensive guides
- ⏳ Backend: Basic Express setup (you'll expand this)
- ⏳ Real implementation: Download, processing, storage

---

**Status:** ✅ Foundation ready → 📋 Need backend implementation

**Time to next milestone:** ~2-3 hours to implement full backend API

**Questions?** Refer to `BACKEND_ARCHITECTURE.md` for API design details.
