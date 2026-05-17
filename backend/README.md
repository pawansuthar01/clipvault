# YouTube Video Downloader - Full Stack Production Application

A complete video downloader application with React Native Expo frontend and Node.js/Express backend. Download videos from YouTube, Instagram, TikTok, and other platforms with real-time progress tracking.

## 📁 Project Structure

```
yt-video-dow/
├── backend/                    # Node.js/Express backend
│   ├── src/
│   │   ├── config/            # Configuration (Firebase, Redis, env)
│   │   ├── services/          # Business logic (yt-dlp, ffmpeg, downloads)
│   │   ├── routes/            # API endpoints
│   │   ├── workers/           # Background job processing
│   │   ├── middleware/        # Express middleware
│   │   ├── sockets/           # Socket.IO real-time events
│   │   ├── app.ts             # Express app
│   │   └── server.ts          # Server entry point
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env                   # Environment configuration
│   └── README.md              # Backend documentation
│
├── client/                     # React Native Expo frontend
│   ├── src/
│   │   ├── services/          # API & Socket.IO clients
│   │   ├── screens/           # App screens
│   │   ├── components/        # UI components
│   │   ├── stores/            # Zustand state management
│   │   ├── config/            # Firebase config
│   │   └── types/             # TypeScript types
│   ├── app.json               # Expo config
│   ├── package.json
│   ├── .env                   # Environment configuration
│   └── README.md              # Client documentation
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** 16+
- **Redis** (local or docker)
- **yt-dlp** (system package or pip)
- **ffmpeg** (system package)
- **Firebase Project** with Admin SDK credentials
- **npm** or **yarn**

### 1. Install System Dependencies

#### macOS
```bash
brew install redis yt-dlp ffmpeg
```

#### Ubuntu/Debian
```bash
sudo apt-get install redis-server
pip install yt-dlp
sudo apt-get install ffmpeg
```

#### Windows
- Download Redis: https://github.com/microsoftarchive/redis/releases
- Download FFmpeg: https://ffmpeg.org/download.html
- Install yt-dlp: `pip install yt-dlp`

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your Firebase credentials and JWT secret

# Build TypeScript
npm run build

# Start Redis (in another terminal)
redis-server

# Start backend (both API server and worker)
npm run dev
```

Backend runs on:
- **API Server**: http://localhost:5000
- **Socket.IO**: ws://localhost:5000

### 3. Frontend Setup

```bash
cd client

# Install dependencies
npm install

# Configure environment  
# .env should already have correct API_URL=http://localhost:5000/api

# Start Expo
npm start

# Then press:
# - 'a' for Android
# - 'i' for iOS
# - 'w' for web
```

## 🔐 Environment Configuration

### Backend (.env)

Required:
```
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=your_email@appspot.gserviceaccount.com
FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----
JWT_SECRET=your_secret_key
```

Optional:
```
REDIS_URL=redis://localhost:6379
YT_DLP_PATH=yt-dlp
FFMPEG_PATH=ffmpeg
TEMP_DIR=/tmp/yt-downloader
FRONTEND_URL=http://localhost:3000
PORT=5000
NODE_ENV=development
```

### Frontend (.env)

```
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...

EXPO_PUBLIC_API_URL=http://localhost:5000/api
EXPO_PUBLIC_SOCKET_URL=http://localhost:5000

EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...
```

## 🔄 Workflow

### 1. User Authentication (Frontend)
- User taps "Sign In with Google"
- Firebase returns ID token
- Token stored in Zustand store
- Automatically injected in API requests

### 2. Media Information (Frontend → Backend)
```
GET /api/media/info?url=https://youtube.com/watch?v=...
```
- Backend uses yt-dlp to extract metadata
- Returns: title, duration, thumbnail, available qualities/formats

### 3. Start Download (Frontend → Backend)
```
POST /api/downloads/start
{
  "mediaUrl": "https://youtube.com/watch?v=...",
  "quality": "720p",
  "format": "mp4",
  "audioOnly": false
}
```
- Backend creates download record in Firestore
- Adds job to BullMQ queue
- Returns download ID

### 4. Download Processing (Backend Worker)
- Worker picks up job from queue
- Downloads media with yt-dlp
- Converts format with ffmpeg if needed
- Uploads to Firebase Storage
- Updates progress via Socket.IO events

### 5. Real-Time Updates (Backend → Frontend via Socket.IO)
```
download:progress  → {downloadId, progress, speed, eta}
download:started   → {downloadId, metadata}
download:completed → {downloadId, filePath, fileSize}
download:error     → {downloadId, error}
```

### 6. Get Download Status (Frontend)
```
GET /api/downloads/:downloadId
```
- Returns current download record from Firestore
- Frontend polls every 1-2 seconds during download

## 📱 Features

### Frontend
- ✅ Google Sign-In authentication
- ✅ YouTube/Instagram/TikTok URL parsing
- ✅ Quality & format selection
- ✅ Real-time progress tracking
- ✅ Download history
- ✅ Pause/Resume downloads (in progress)
- ✅ Download management

### Backend
- ✅ Multi-platform media extraction (yt-dlp)
- ✅ Video format conversion (ffmpeg)
- ✅ Parallel job processing (BullMQ + Redis)
- ✅ Real-time progress via Socket.IO
- ✅ Firestore data persistence
- ✅ Firebase Storage integration
- ✅ JWT authentication
- ✅ Rate limiting & security headers
- ✅ Comprehensive logging

## 🧪 Testing

### Health Check
```bash
curl http://localhost:5000/health
```

### Get Media Info
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  "http://localhost:5000/api/media/info?url=https://www.youtube.com/watch?v=dQw4w9WgXcQ"
```

### Start Download
```bash
curl -X POST http://localhost:5000/api/downloads/start \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "mediaUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "quality": "720p",
    "format": "mp4",
    "audioOnly": false
  }'
```

## 📊 API Reference

### Media Endpoints
- `GET /api/media/info?url=...` - Get media metadata
- `GET /api/media/qualities?url=...` - Get quality options
- `GET /api/media/formats?url=...` - Get format options

### Download Endpoints
- `POST /api/downloads/start` - Start download
- `GET /api/downloads/:downloadId` - Get download status
- `POST /api/downloads/:downloadId/cancel` - Cancel download
- `GET /api/downloads?limit=50` - Get download history

### Status Endpoints
- `GET /health` - Basic health check
- `GET /api/health` - Detailed service status
- `GET /api/status` - Service running status

## 🐳 Docker Deployment

### Build & Run with Docker Compose
```bash
docker-compose up -d
```

Services:
- Backend: http://localhost:5000
- Redis: localhost:6379

### Manual Docker Build
```bash
cd backend
docker build -t yt-downloader-backend .
docker run -p 5000:5000 \
  -e FIREBASE_PROJECT_ID=... \
  -e FIREBASE_CLIENT_EMAIL=... \
  -e FIREBASE_PRIVATE_KEY=... \
  -e JWT_SECRET=... \
  yt-downloader-backend
```

## 🔧 Development

### Backend Development
```bash
cd backend
npm run dev              # Starts API + worker with hot reload
npm run lint             # Check code quality
npm run format           # Format code
npm run typecheck        # Type check only
npm run build            # Build for production
```

### Frontend Development
```bash
cd client
npm start                # Start Expo dev server
npm run lint             # Check code quality
npm run format           # Format code
npm type-check           # Type check
npm run build            # Build web version
```

### Debugging

#### Backend Logs
```bash
# View error log
tail -f backend/logs/error.log

# View all logs
tail -f backend/logs/combined.log

# Debug with verbose logging
LOG_LEVEL=debug npm run dev
```

#### Redis Queue Status
```bash
redis-cli
> KEYS "bull:downloads:*"
> HGETALL bull:downloads:jobs
```

#### Socket.IO Debug
```bash
DEBUG=socket.io* npm run dev
```

## 📝 Project Files

### Backend Key Files
- `src/config/firebase.ts` - Firebase Admin SDK
- `src/config/redis.ts` - Redis connection
- `src/config/env.ts` - Environment validation
- `src/services/ytDlpService.ts` - Media extraction
- `src/services/ffmpegService.ts` - Video conversion
- `src/services/downloadService.ts` - Download management
- `src/workers/downloadWorker.ts` - Job processing
- `src/sockets/socketManager.ts` - Real-time events
- `src/routes/*.ts` - API endpoints
- `src/middleware/authMiddleware.ts` - JWT verification

### Frontend Key Files
- `src/services/apiClient.ts` - HTTP client with JWT injection
- `src/services/mediaAPIService.ts` - Media API wrapper
- `src/services/socketIOClient.ts` - Socket.IO client
- `src/stores/authStore.ts` - Auth state (Zustand)
- `src/config/firebase.ts` - Firebase initialization

## 🚨 Troubleshooting

### Backend won't start
```bash
# Check if port 5000 is in use
lsof -i :5000
# Kill process if needed
kill -9 <PID>

# Check Redis connection
redis-cli ping
# Should return: PONG
```

### yt-dlp not found
```bash
# Install via pip
pip install yt-dlp

# Or check path
which yt-dlp
```

### Firebase authentication fails
- Verify FIREBASE_PRIVATE_KEY format (newlines should be `\n` not actual newlines)
- Check FIREBASE_PROJECT_ID matches your project
- Ensure Firebase service account has proper permissions

### Socket.IO connection issues
- Check CORS settings in backend/src/app.ts
- Verify front end is using correct EXPO_PUBLIC_SOCKET_URL
- Check browser console for connection errors

### Download fails
- Check temp directory exists: `/tmp/yt-downloader`
- Verify FFmpeg is installed: `ffmpeg -version`
- Check Firestore permissions in Firebase Console
- View worker logs: `tail -f backend/logs/error.log`

## 📚 Additional Resources

- [Expo Documentation](https://docs.expo.dev)
- [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)
- [BullMQ Documentation](https://docs.bullmq.io)
- [Socket.IO Guide](https://socket.io/docs/v4/server-api/)
- [yt-dlp GitHub](https://github.com/yt-dlp/yt-dlp)

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! Please follow the existing code style and add tests for new features.

## 📞 Support

For issues or questions:
1. Check the troubleshooting section above
2. Review backend/README.md or client/README.md
3. Check logs in backend/logs/ directory
4. Create an issue with error details and logs
