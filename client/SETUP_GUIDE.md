# Firebase + Backend Integration Setup Guide

## PART 1: Frontend Setup (React Native Expo)

### Step 1: Install Firebase Dependencies

```bash
npm install firebase
npm install @react-native-google-signin/google-signin
npm install zustand
npm install expo-google-sign-in  # For Google Sign-In on mobile
```

### Step 2: Configure Environment Variables

Create `.env.local` file in project root:

```env
# Firebase Configuration
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=000000000000
EXPO_PUBLIC_FIREBASE_APP_ID=1:000000000000:web:0000000000000000000000
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# Backend API
EXPO_PUBLIC_API_URL=http://localhost:3000/api
EXPO_PUBLIC_USE_EMULATORS=false  # Set to true for local development
```

### Step 3: Update App.tsx Entry Point

```typescript
import React, { useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { RootNavigator } from '@/navigation/RootNavigator';

export default function App() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  useEffect(() => {
    // Initialize authentication on app startup
    initializeAuth();
  }, [initializeAuth]);

  return <RootNavigator />;
}
```

### Step 4: Configure Google Sign-In (Android/iOS)

#### For Android:
Update `app.json`:
```json
{
  "expo": {
    "plugins": [
      [
        "@react-native-google-signin/google-signin",
        {
          "androidWebClientId": "your-web-client-id.apps.googleusercontent.com"
        }
      ]
    ]
  }
}
```

#### For iOS:
Update `app.json`:
```json
{
  "expo": {
    "plugins": [
      [
        "@react-native-google-signin/google-signin",
        {
          "iosClientId": "your-ios-client-id.apps.googleusercontent.com"
        }
      ]
    ]
  }
}
```

---

## PART 2: Backend Setup (Node.js)

### Step 1: Create Backend Project

```bash
mkdir yt-video-downloader-backend
cd yt-video-downloader-backend
npm init -y
```

### Step 2: Install Backend Dependencies

```bash
# Core dependencies
npm install express cors dotenv body-parser
npm install typescript ts-node @types/node @types/express

# Firebase
npm install firebase-admin

# Authentication & Authorization
npm install jsonwebtoken express-jwt
npm install @types/jsonwebtoken

# Task Queue
npm install bull redis
npm install @types/bull

# Media Processing
npm install fluent-ffmpeg
npm install dotenv

# Validation
npm install zod express-async-errors

# Logging
npm install winston winston-daily-rotate-file

# Rate Limiting
npm install express-rate-limit

# Real-time Updates
npm install socket.io
npm install @types/socket.io

# Development Tools
npm install --save-dev nodemon concurrently
npm install --save-dev @typescript-eslint/eslint-plugin @typescript-eslint/parser

# Optional: Monitoring
npm install sentry-node @sentry/tracing
```

### Step 3: Backend package.json Scripts

```json
{
  "scripts": {
    "dev": "concurrently \"npm run server\" \"npm run worker\"",
    "server": "nodemon --exec ts-node src/app.ts",
    "worker": "nodemon --exec ts-node src/workers/downloadWorker.ts",
    "build": "tsc",
    "start": "node dist/app.js",
    "lint": "eslint src",
    "format": "prettier --write src"
  }
}
```

### Step 4: Firebase Admin Setup

Create `src/config/firebase.ts`:

```typescript
import * as admin from 'firebase-admin';

const serviceAccount = require('/path/to/serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: 'https://your-project.firebaseio.com',
});

export const auth = admin.auth();
export const db = admin.firestore();
export const storage = admin.storage();

export default admin;
```

**Get serviceAccountKey.json:**
- Go to Firebase Console → Project Settings → Service Accounts
- Click "Generate New Private Key"
- Save as `serviceAccountKey.json` in backend root (add to .gitignore)

### Step 5: Environment Variables

Create `.env`:

```
NODE_ENV=development
PORT=3000
LOG_LEVEL=info

# Firebase
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your_private_key_here
FIREBASE_CLIENT_EMAIL=your-email@project.iam.gserviceaccount.com

# Redis (for job queue)
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=your_jwt_secret_key_here

# Storage
STORAGE_BUCKET=your-project.appspot.com

# API Keys
ADMIN_API_KEY=your_admin_api_key_here

# Media Processing
YT_DLP_PATH=/usr/local/bin/yt-dlp
FFMPEG_PATH=/usr/local/bin/ffmpeg

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:8081
```

### Step 6: Install System Dependencies

#### macOS:
```bash
brew install yt-dlp ffmpeg redis
brew services start redis
```

#### Ubuntu/Debian:
```bash
sudo apt-get install yt-dlp ffmpeg redis-server
sudo systemctl start redis-server
```

#### Docker Compose (Recommended):
Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  firebase:
    image: firebase/emulator-suite:latest
    ports:
      - "4400:4400"
      - "9099:9099"  # Auth
      - "8080:8080"  # Firestore
      - "9199:9199"  # Storage

volumes:
  redis_data:
```

Run: `docker-compose up`

---

## PART 3: Integration Testing

### Test Authentication Flow

```typescript
// Test in frontend
import { useAuthStore } from '@/stores/authStore';

const App = () => {
  const signInWithGoogle = useAuthStore(s => s.signInWithGoogle);
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);

  const handleSignIn = async () => {
    try {
      const result = await GoogleSignIn.signIn();
      await signInWithGoogle(result.idToken, result.accessToken);
    } catch (error) {
      console.error('Sign-in failed:', error);
    }
  };

  if (!isAuthenticated) {
    return <GoogleSignInButton onPress={handleSignIn} />;
  }

  return <MainApp />;
};
```

### Test Backend API

```bash
# Test media info endpoint
curl -X POST http://localhost:3000/api/media/info \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ID_TOKEN" \
  -d '{"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"}'

# Test download start
curl -X POST http://localhost:3000/api/download/start \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ID_TOKEN" \
  -d '{
    "mediaUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "quality": "720p",
    "format": "mp4",
    "audioOnly": false
  }'
```

---

## PART 4: Deployment

### Firebase Deployment

1. **Enable Required APIs:**
   - Cloud Firestore
   - Cloud Storage
   - Cloud Messaging
   - Cloud Functions (optional)

2. **Set Firestore Rules:**

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    
    match /downloads/{downloadId} {
      allow read: if request.auth.uid == resource.data.userId;
      allow create: if request.auth != null;
      allow write: if request.auth.uid == resource.data.userId;
    }
    
    match /bookmarks/{bookmarkId} {
      allow read, write: if request.auth.uid == resource.data.userId;
    }
    
    match /analytics/{document=**} {
      allow read: if request.auth != null && request.auth.token.admin == true;
    }
  }
}
```

3. **Set Storage Rules:**

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /downloads/{userId}/{allPaths=**} {
      allow read, write: if request.auth.uid == userId;
    }
    
    match /temp/{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### Backend Deployment (Heroku/Railway/Render)

```bash
# Build
npm run build

# Deploy
heroku create your-app-name
git push heroku main
```

Or use Docker:
```bash
docker build -t yt-downloader-backend .
docker push your-registry/yt-downloader-backend
```

---

## TROUBLESHOOTING

### Firebase Auth Issues
- Ensure client ID matches in `app.json`
- Check OAuth consent screen configuration
- Verify credential scopes

### Backend Connection Issues
- Check API_URL environment variable
- Verify backend is running and accessible
- Check CORS configuration
- Validate JWT tokens

### Media Processing Issues
- Ensure yt-dlp and ffmpeg are installed
- Check system PATH
- Verify internet connection for metadata fetch

---

## WHAT'S NEXT

1. ✅ Firebase config
2. ✅ Google auth integration
3. ✅ API client layer
4. 📋 Implement real download flow
5. 📋 Replace fake metadata with real API
6. 📋 Build admin dashboard
7. 📋 Set up CI/CD pipeline
