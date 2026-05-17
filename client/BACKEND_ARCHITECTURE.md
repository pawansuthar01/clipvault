# Backend Architecture & Implementation Guide

## PROJECT SCOPE: Real Production Media Downloader Platform

### STACK
- **Backend Framework**: Node.js + Express.js
- **Language**: TypeScript
- **Database**: Firebase Firestore + Realtime Database (optional)
- **Authentication**: Firebase Authentication
- **Media Processing**: yt-dlp + ffmpeg
- **Task Queue**: Bull/BullMQ (Redis-based)
- **Real-time Updates**: Socket.io / Webhooks
- **Cloud Storage**: Firebase Cloud Storage / AWS S3
- **Notifications**: Firebase Cloud Messaging (FCM)
- **Logging**: Winston / Bunyan
- **Rate Limiting**: express-rate-limit
- **Monitoring**: Sentry / LogRocket (optional)

---

## DIRECTORY STRUCTURE

```
backend/
├── src/
│   ├── config/
│   │   ├── firebase.ts
│   │   ├── database.ts
│   │   ├── queue.ts
│   │   └── env.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── errorHandler.ts
│   │   └── rateLimit.ts
│   ├── routes/
│   │   ├── auth.ts
│   │   ├── media.ts
│   │   ├── download.ts
│   │   ├── user.ts
│   │   ├── admin.ts
│   │   └── health.ts
│   ├── controllers/
│   │   ├── mediaController.ts
│   │   ├── downloadController.ts
│   │   ├── userController.ts
│   │   └── adminController.ts
│   ├── services/
│   │   ├── mediaService.ts
│   │   ├── downloadService.ts
│   │   ├── userService.ts
│   │   ├── analyticsService.ts
│   │   ├── notificationService.ts
│   │   └── storageService.ts
│   ├── models/
│   │   ├── User.ts
│   │   ├── Download.ts
│   │   ├── MediaMetadata.ts
│   │   └── Analytics.ts
│   ├── workers/
│   │   ├── downloadWorker.ts
│   │   ├── processingWorker.ts
│   │   └── cleanupWorker.ts
│   ├── utils/
│   │   ├── logger.ts
│   │   ├── errors.ts
│   │   ├── validation.ts
│   │   └── helpers.ts
│   ├── types/
│   │   └── index.ts
│   └── app.ts
├── .env.example
├── package.json
├── tsconfig.json
└── docker-compose.yml
```

---

## FIRESTORE DATA MODEL

### Collections Structure

#### 1. `users/{userId}`
```json
{
  "uid": "google-auth-id",
  "email": "user@example.com",
  "displayName": "User Name",
  "photoURL": "https://...",
  "createdAt": 1234567890,
  "updatedAt": 1234567890,
  "subscription": "free|premium",
  "storageQuota": 5000000000,
  "storageUsed": 1234567890,
  "downloadLimitDaily": 10,
  "downloadsToday": 5,
  "lastResetDate": "2025-05-13",
  "settings": {
    "notifications": true,
    "emailNotifications": false,
    "privacyMode": false
  },
  "preferences": {
    "defaultQuality": "720p",
    "defaultFormat": "mp4",
    "audioOnly": false
  }
}
```

#### 2. `downloads/{downloadId}`
```json
{
  "userId": "user-uid",
  "mediaUrl": "https://...",
  "platform": "youtube|instagram|tiktok",
  "title": "Video Title",
  "thumbnail": "https://...",
  "description": "...",
  "contentType": "video|audio|image",
  "status": "queued|downloading|processing|completed|failed|cancelled",
  "quality": "720p",
  "format": "mp4",
  "audioOnly": false,
  "fileSize": 123456789,
  "fileName": "video-title.mp4",
  "filePath": "downloads/user-uid/video-id/",
  "downloadUrl": "https://cdn.../download-id",
  "progress": 65,
  "speed": 1500000,
  "eta": 45,
  "createdAt": 1234567890,
  "startedAt": 1234567900,
  "completedAt": null,
  "error": null,
  "retryCount": 0,
  "metadata": {
    "duration": 600,
    "uploadedAt": "2025-05-10",
    "author": "Author Name",
    "views": 10000
  }
}
```

#### 3. `bookmarks/{bookmarkId}`
```json
{
  "userId": "user-uid",
  "mediaUrl": "https://...",
  "platform": "youtube",
  "title": "Video Title",
  "thumbnail": "https://...",
  "tags": ["music", "workout"],
  "notes": "User notes",
  "createdAt": 1234567890,
  "updatedAt": 1234567890
}
```

#### 4. `analytics/{date}` (Daily aggregation)
```json
{
  "date": "2025-05-13",
  "totalDownloads": 1234,
  "totalUsers": 456,
  "activeUsers": 123,
  "byPlatform": {
    "youtube": 800,
    "instagram": 300,
    "tiktok": 134
  },
  "byFormat": {
    "mp4": 900,
    "mp3": 334
  },
  "totalSize": 12345678901,
  "avgFileSize": 10000000,
  "errorRate": 0.02,
  "topDownloads": [
    { "title": "...", "count": 100 }
  ]
}
```

#### 5. `logs/{logId}` (For debugging/monitoring)
```json
{
  "timestamp": 1234567890,
  "level": "info|warn|error",
  "service": "download|media|user",
  "message": "...",
  "userId": "user-uid",
  "downloadId": "download-id",
  "metadata": {}
}
```

---

## API ENDPOINTS

### Authentication
```
POST /api/auth/login
- Body: { idToken: string, accessToken?: string }
- Returns: { user: UserProfile }

POST /api/auth/logout
- Returns: { success: boolean }

GET /api/auth/me
- Returns: { user: UserProfile }
```

### Media Operations
```
POST /api/media/info
- Body: { url: string }
- Returns: { data: MediaInfo }

POST /api/media/qualities
- Body: { mediaUrl: string }
- Returns: { data: QualityOption[] }

POST /api/media/formats
- Body: { mediaUrl: string }
- Returns: { data: FormatOption[] }

POST /api/media/search
- Body: { query: string, platform: string }
- Returns: { data: SearchResult[] }
```

### Download Management
```
POST /api/download/start
- Body: DownloadRequest { mediaUrl, quality, format, ... }
- Returns: { data: DownloadResponse }

GET /api/download/status/:downloadId
- Returns: { data: DownloadProgress }

GET /api/download/history
- Query: { limit?, offset? }
- Returns: { data: Download[] }

POST /api/download/cancel/:downloadId
- Returns: { success: boolean }

POST /api/download/pause/:downloadId
- Returns: { success: boolean }

POST /api/download/resume/:downloadId
- Returns: { success: boolean }

GET /api/download/stream/:downloadId
- Returns: File stream or redirect URL
```

### User Management
```
GET /api/user/profile
- Returns: { data: UserProfile }

PUT /api/user/profile
- Body: { displayName?, photoURL?, preferences? }
- Returns: { data: UserProfile }

GET /api/user/storage-info
- Returns: { storageQuota, storageUsed, downloads }

POST /api/user/bookmark
- Body: { mediaUrl, title, thumbnail, tags?, notes? }
- Returns: { data: Bookmark }

GET /api/user/bookmarks
- Query: { limit?, offset? }
- Returns: { data: Bookmark[] }

DELETE /api/user/bookmarks/:bookmarkId
- Returns: { success: boolean }
```

### Admin Analytics
```
GET /api/admin/analytics/overview
- Returns: { data: AnalyticsOverview }

GET /api/admin/analytics/daily/:date
- Returns: { data: DailyAnalytics }

GET /api/admin/users
- Query: { limit?, offset?, sortBy? }
- Returns: { data: User[], total }

GET /api/admin/downloads
- Query: { limit?, offset?, status?, platform? }
- Returns: { data: Download[], total }

GET /api/admin/statistics
- Returns: { data: Statistics }

POST /api/admin/notifications/send
- Body: { title, message, targetUsers? }
- Returns: { success: boolean, sent: number }

GET /api/admin/logs
- Query: { level?, service?, limit?, offset? }
- Returns: { data: Log[] }
```

---

## WORKER JOBS (Bull Queue)

### Download Worker
```typescript
// Processes media downloads
// Steps:
// 1. Fetch media metadata
// 2. Start yt-dlp download
// 3. Monitor progress
// 4. Post-process with ffmpeg
// 5. Upload to cloud storage
// 6. Update download status
// 7. Send notifications
```

### Processing Worker
```typescript
// Handles media conversion
// - Convert to desired format
// - Apply compression
// - Generate thumbnails
```

### Cleanup Worker
```typescript
// Runs daily
// - Delete old temporary files
// - Compress old downloads
// - Archive completed downloads
```

---

## KEY SERVICES

### MediaService
```typescript
- fetchMetadata(url): MediaInfo
- getQualityOptions(url): QualityOption[]
- getFormatOptions(url): FormatOption[]
- validateUrl(url): boolean
```

### DownloadService
```typescript
- initializeDownload(params): Download
- updateProgress(downloadId, progress): void
- completeDownload(downloadId): void
- handleError(downloadId, error): void
```

### StorageService
```typescript
- uploadFile(file, path): Promise<url>
- getFile(path): Promise<file>
- deleteFile(path): Promise<void>
- getStorageInfo(userId): StorageInfo
```

### NotificationService
```typescript
- sendPushNotification(userId, message): void
- sendEmail(userId, subject, body): void
- broadcastNotification(message): void
```

### AnalyticsService
```typescript
- trackDownload(download): void
- trackError(error): void
- aggregateDailyStats(): void
- getUserStats(userId): UserStats
```

---

## REAL-TIME UPDATES

### WebSocket Events
```typescript
// Client subscribes to download updates
socket.on('download:progress', (data) => {
  // { downloadId, progress, speed, eta }
});

socket.on('download:completed', (data) => {
  // { downloadId, url, size }
});

socket.on('download:error', (data) => {
  // { downloadId, error }
});
```

### Alternative: Server-Sent Events (SSE)
```
GET /api/download/:downloadId/sse
- Streams progress updates via Server-Sent Events
```

---

## SECURITY MEASURES

1. **Authentication**: Firebase Auth + JWT validation
2. **Authorization**: Role-based access control (RBAC)
3. **Rate Limiting**: Per-user API call limits
4. **Input Validation**: Zod/Joi validation
5. **CORS**: Configured for specific origins
6. **HTTPS**: Enforced in production
7. **API Keys**: For admin endpoints
8. **SQL Injection**: N/A (Firestore)
9. **XSS**: N/A (Backend-only)
10. **CSRF**: Token validation where applicable

---

## DEPLOYMENT

### Docker Setup
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 3000
CMD ["node", "dist/app.js"]
```

### Environment Variables
```
FIREBASE_PROJECT_ID=
FIREBASE_PRIVATE_KEY=
FIREBASE_CLIENT_EMAIL=
REDIS_URL=
JWT_SECRET=
API_PORT=3000
LOG_LEVEL=info
YT_DLB_PATH=/usr/local/bin/yt-dlp
FFMPEG_PATH=/usr/local/bin/ffmpeg
STORAGE_BUCKET=
NODE_ENV=production
ADMIN_API_KEY=
```

---

## MONITORING & LOGGING

- **Logger**: Winston with multiple transports
- **Error Tracking**: Sentry integration
- **Performance**: New Relic / DataDog
- **Uptime**: UptimeRobot
- **Logs**: Firebase Cloud Logging / ELK Stack

---

## NEXT STEPS

1. Set up Node.js + Express project
2. Configure Firebase
3. Implement authentication endpoints
4. Set up Redis + Bull queue
5. Implement media metadata fetching (yt-dlp)
6. Build download worker and processing
7. Set up cloud storage
8. Implement real-time progress updates
9. Add analytics aggregation
10. Deploy and monitor
