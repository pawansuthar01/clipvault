# Firebase + Real Backend Integration - Overview

## ✅ Phase 1: Foundation (COMPLETED)

### Created Files:

1. **`src/config/firebase.ts`**
   - Firebase app initialization
   - Authentication services
   - Firestore, Storage, Messaging setup
   - Emulator configuration for development

2. **`src/services/authService.ts`**
   - Firebase Authentication wrapper
   - Google Sign-In credential handling
   - Token management
   - Persistence configuration

3. **`src/stores/authStore.ts`**
   - Zustand authentication state
   - User profile management
   - Auth state listeners
   - Error handling

4. **`src/components/GoogleSignInButton.tsx`**
   - Reusable Google Sign-In button
   - Platform-specific handling
   - Loading and error states
   - Customizable variants

5. **`src/services/apiClient.ts`**
   - HTTP client for backend communication
   - Automatic token injection
   - Error handling
   - Request/response formatting

6. **`src/services/mediaAPIService.ts`**
   - Media metadata fetching
   - Quality/format options
   - Download management
   - Real-time progress tracking

7. **Documentation**
   - `BACKEND_ARCHITECTURE.md` - Complete backend design
   - `SETUP_GUIDE.md` - Installation & configuration
   - `MIGRATION_GUIDE.md` - Transition from fake to real

### Files Modified:

1. **`tsconfig.json`** - Added path aliases (`@/`) configuration
2. **`src/components/Button.tsx`** - Exported ButtonProps
3. **`src/services/queueManager.ts`** - Added QueueItem type alias
4. **`src/utils/cache.ts`** - Fixed undefined handling
5. **`src/navigation/RootNavigator.tsx`** - Fixed animationEnabled
6. **`src/providers/index.ts`** - Added HistoryGrouping export
7. **`src/services/index.ts`** - Added new service exports

---

## 📋 Phase 2: Next Steps

### 1. Install Dependencies

```bash
# Frontend
npm install firebase @react-native-google-signin/google-signin zustand

# For Android/iOS
expo prebuild
```

### 2. Configure Firebase

1. Create Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable:
   - Authentication (Google Sign-In)
   - Firestore Database
   - Cloud Storage
   - Cloud Messaging
   - Analytics
3. Get credentials and add to `.env.local`

### 3. Setup Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create OAuth 2.0 credentials
3. Add to `app.json` for Android/iOS
4. Configure consent screen

### 4. Build Backend

Create `backend/` directory with Node.js Express server:

```bash
mkdir backend
cd backend
npm init -y
npm install express firebase-admin bull redis yt-dlp-wasm
```

See `BACKEND_ARCHITECTURE.md` for complete setup.

### 5. Implement Real Download Flow

Replace fake downloads by following `MIGRATION_GUIDE.md`:
- Update metadataService to call real API
- Fetch quality options from backend
- Start real downloads via API
- Listen for real progress updates
- Poll/stream progress from server

---

## 🏗️ Architecture Overview

```
Frontend (React Native)
    ↓
[Google Sign-In] → [Firebase Auth]
    ↓
[AuthStore] + [useAuthStore]
    ↓
[APIClient] (with JWT Bearer token)
    ↓
Backend (Node.js + Express)
    ↓
[Firebase Auth Verification]
    ↓
[Media Metadata] → yt-dlp
[Download Manager] → Bull Queue
[Progress Tracking] → WebSocket/Polling
    ↓
[Firestore] (Store downloads, analytics)
[Cloud Storage] (Store files)
[FCM] (Send notifications)
```

---

## 🔐 Security Architecture

### Frontend
- JWT tokens injected automatically via APIClient
- Google Sign-In only (no username/password)
- Token refresh on expiration
- Secure credential storage

### Backend
- Firebase Auth token verification
- Role-based access control (RBAC)
- Rate limiting per user
- Input validation (Zod)
- CORS configuration

### Database
- Firestore security rules for document-level access
- Cloud Storage rules for file access
- Encrypted sensitive data
- Audit logging

---

## 📊 Data Flow: Download Example

```
1. User enters URL
   ↓
2. Frontend: fetchMediaInfo(url)
   → APIClient gets JWT token
   → POST /api/media/info
   ↓
3. Backend:
   → Verify JWT token
   → Extract URL
   → Call yt-dlp for metadata
   → Return MediaInfo
   ↓
4. Frontend: Display quality/format options
   → getQualityOptions(mediaUrl)
   → Backend queries yt-dlp
   ↓
5. User selects quality & presses Download
   ↓
6. Frontend: startDownload({ url, quality, format })
   → APIClient with JWT
   → POST /api/download/start
   ↓
7. Backend:
   → Verify JWT & user
   → Add to download queue (Bull/Redis)
   → Return downloadId
   → Worker starts processing
   ↓
8. Frontend: Poll /api/download/status/{downloadId}
   → Shows progress: 0% → 100%
   → Shows speed, ETA
   → Updates UI in real-time
   ↓
9. Backend when complete:
   → Post-process with ffmpeg
   → Upload to Cloud Storage
   → Update Firestore download record
   → Send FCM notification
   → Return download URL
   ↓
10. Frontend:
    → Show completion notification
    → Add to download history
    → Provide download link
```

---

## 🚀 Performance Considerations

1. **Metadata Caching**
   - Cache metadata for 1 hour
   - Reduce API calls

2. **Progress Updates**
   - Poll every 1 second (configurable)
   - Or use WebSocket for real-time
   - Batch updates to prevent UI lag

3. **Download Limits**
   - Concurrent downloads: 3 per user (configurable)
   - Queue system with priority
   - Rate limiting: 100 requests/15 min per user

4. **Storage Optimization**
   - Compress videos after download
   - Archive old downloads
   - Enforce storage quota per user

---

## 📱 Platform-Specific Notes

### iOS
- Google Sign-In requires GoogleSignIn framework
- App must be configured in iOS developer console
- Background downloads may be limited
- Storage access requires permissions

### Android
- Google Play Services required
- Manifest permissions for camera (for signing)
- Storage handling via Scoped Storage (Android 11+)
- Background downloads supported

### Web (Expo Web)
- Uses browser authentication flow
- Can fallback to device linking
- No background processing
- User must keep app open

---

## 🔄 Token Refresh Strategy

```
1. User signs in with Google
   → Get idToken + accessToken
   → Sign into Firebase Auth
   → Firebase automatically handles token refresh
   
2. APIClient gets token:
   → Check if token exists
   → If old, Firebase refreshes automatically
   → Inject into Authorization header
   
3. Backend validates:
   → Verify JWT signature
   → Check token expiration
   → Extract user claims
   → Allow request if valid
```

---

## 📞 Support & Debugging

### Common Issues

1. **"Cannot find module '@/firebase'"**
   - Ensure tsconfig.json paths are configured
   - Run `npm install`

2. **"Google Sign-In not initialized"**
   - Call `GoogleSignin.initializeAsync()` before use
   - Check client ID in `app.json`

3. **"401 Unauthorized"**
   - Token may have expired
   - Firebase auto-refresh might have failed
   - User may need to sign in again

4. **"Download stuck at 0%"**
   - Backend server not running
   - Redis not running (for queue)
   - yt-dlp not installed on backend

### Debug Mode

Set in `.env.local`:
```
EXPO_PUBLIC_LOG_LEVEL=debug
EXPO_PUBLIC_USE_EMULATORS=true
```

Enable backend logging:
```
LOG_LEVEL=debug
DEBUG=*
```

---

## 📋 Checklist Before Launch

- [ ] Firebase project created and configured
- [ ] Google OAuth credentials obtained
- [ ] Backend server running locally
- [ ] Environment variables set
- [ ] Google Sign-In tested
- [ ] Token refresh working
- [ ] Media metadata API working
- [ ] Download starts successfully
- [ ] Progress updates working
- [ ] Firestore rules configured
- [ ] Cloud Storage rules configured
- [ ] Error handling tested
- [ ] Rate limiting configured
- [ ] Logging working
- [ ] Monitoring configured
- [ ] Backup strategy defined

---

## 🎯 Next Major Features

1. **Admin Dashboard**
   - User management
   - Analytics & reports
   - Download monitoring
   - Error logs

2. **Notifications**
   - FCM setup
   - Download complete alerts
   - Error notifications
   - Maintenance announcements

3. **Premium Features**
   - Higher storage quota
   - Priority queue
   - Batch downloads
   - Advanced filtering

4. **Advanced Search**
   - Full-text search
   - Platform-specific search
   - Filter by date, views, etc.

5. **Social Features**
   - Share downloads
   - Collections/playlists
   - Recommendations
   - User profiles

---

## 📚 Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [React Native Google Sign-In](https://github.com/react-native-google-signin/google-signin)
- [Express.js Guide](https://expressjs.com/)
- [Firestore Guide](https://firebase.google.com/docs/firestore)
- [yt-dlp Documentation](https://github.com/yt-dlp/yt-dlp)
- [Bull Queue Guide](https://github.com/OptimalBits/bull)

---

**Backend Implementation Status:**
- ⏳ Awaiting setup (see BACKEND_ARCHITECTURE.md)

**Frontend Status:**
- ✅ Authentication system ready
- ✅ API client ready
- ⏳ Awaiting backend to integrate with real downloads
