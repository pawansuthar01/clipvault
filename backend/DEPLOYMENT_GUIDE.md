# Production Deployment Guide

## System Architecture

The application uses a **3-tier production architecture**:

```
Frontend (React Native/Web)
  ↓ (HTTP + WebSocket)
Backend API (Node.js + Express)
  ├─ API Layer (request handling + validation)
  ├─ Queue System (BullMQ + Redis)
  ├─ Worker Process (download + ffmpeg + upload)
  └─ Storage (Firebase + Firestore)
```

## Backend Deployment

### 1. **Environment Setup**

```bash
# Clone repository
git clone <repo-url>
cd yt-video-dow/backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Configure required variables
export NODE_ENV=production
export PORT=5000
export REDIS_URL=redis://localhost:6379
export FIREBASE_PROJECT_ID=your-project-id
export FIREBASE_PRIVATE_KEY=your-private-key
export FIREBASE_CLIENT_EMAIL=your-client-email
```

### 2. **Start Production Server with PM2**

```bash
# Install PM2 globally
npm install -g pm2

# Start app with clustering (4 API instances + 1 worker)
pm2 start ecosystem.config.js

# Monitor in real-time
pm2 monit

# View logs
pm2 logs

# Auto-restart on reboot
pm2 startup
pm2 save
```

**ecosystem.config.js provides:**
- ✓ 4 API server instances (cluster mode)
- ✓ 1 dedicated worker process
- ✓ 1GB memory limit per process
- ✓ Automatic restart on crash
- ✓ Load balancing across cores

### 3. **Critical Endpoints**

**Create Download**
```bash
curl -X POST http://localhost:5000/api/downloads/start \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "mediaUrl": "https://youtube.com/...",
    "quality": "720p",
    "format": "mp4"
  }'
```

**Get Download Status**
```bash
curl http://localhost:5000/api/downloads/<downloadId> \
  -H "Authorization: Bearer <token>"
```

**Stream Progress (WebSocket)**
```javascript
// Connected via Socket.IO
socket.on('progress', (data) => {
  console.log(`Download ${data.downloadId}: ${data.progress}%`);
});

socket.on('completed', (data) => {
  console.log(`Download completed: ${data.downloadUrl}`);
});
```

**Admin Analytics**
```bash
# System stats
curl http://localhost:5000/api/admin/stats

# Download history (paginated)
curl "http://localhost:5000/api/admin/downloads?page=0&limit=50"

# Queue health
curl http://localhost:5000/api/admin/queue

# Error log
curl http://localhost:5000/api/admin/errors
```

## Redis Queue Configuration

### Queue Job Flow

```
1. POST /api/downloads/start
   ↓
2. Firestore: Create download record
   ↓
3. BullMQ: Add job to queue
   ↓
4. Worker Picks Up Job
   ├─ yt-dlp → Extract media
   ├─ ffmpeg → Convert format
   ├─ Firebase Storage → Upload
   └─ Firestore → Update status
   ↓
5. Socket.IO Events
   ├─ progress (0-50% download, 50-75% convert, 75-100% upload)
   ├─ completed (downloadUrl sent)
   └─ error (if failure)
```

### Queue Health Monitoring

```bash
# Check queue status via API
curl http://localhost:5000/api/admin/queue

# Output example:
{
  "waiting": 5,
  "active": 2,
  "completed": 1234,
  "failed": 8,
  "delayed": 0,
  "paused": 0
}
```

### Retry Logic

- **Automatic retries**: 3 attempts per job
- **Backoff strategy**: Exponential (100ms, 500ms, 2000ms)
- **Dead letter**: Failed jobs after 3 retries logged to Firestore
- **Admin view**: `/api/admin/errors` shows all failures

## Firebase Configuration

### Storage Bucket

- **Upload path**: `gs://bucket/downloads/{downloadId}/{fileName}`
- **Retention**: Files accessible for 7 days via signed URLs
- **Cleanup**: Automatic after 7 days (scheduled task recommended)
- **Size limit**: 5GB per file

```typescript
// Access uploaded file
const downloadUrl = await storageService.getDownloadUrl(downloadId);
// Returns 7-day signed URL
```

### Firestore Collections

```
downloads/{downloadId}
├─ mediaUrl: string
├─ status: 'queued' | 'downloading' | 'processing' | 'completed' | 'failed'
├─ progress: number (0-100)
├─ fileSize: number (bytes)
├─ downloadUrl: string (7-day signed URL)
├─ createdAt: timestamp
└─ completedAt: timestamp (if finished)

downloads_errors/{errorId}
├─ downloadId: string
├─ error: string (detailed message)
├─ timestamp: timestamp
└─ retryCount: number
```

## Security & Rate Limiting

### Input Validation (Zod Schemas)

```typescript
// All downloads validated before processing
- URL format validation
- File size limit: 5GB
- Platform detection (supported: YouTube, Twitter, TikTok, etc.)
- Concurrent downloads per user: MAX 3
- Request rate limiting: 10 requests/minute per user
```

### CORS & Security Headers

```typescript
// Configured in Express middleware
- CORS: localhost:3000 (frontend)
- Helmet: Security headers
- Rate limiter: 30 requests/minute per IP
- Request size limit: 1MB (JSON) + 50MB (multipart)
```

## Database Maintenance

### Regular Tasks

```bash
# Clear old uploads from Firebase Storage (weekly)
firebase storage gs://bucket rm -r downloads --older-than 7d

# Archive completed downloads (monthly)
gsutil -m cp -r gs://bucket/downloads gs://archive/downloads-$(date +%Y%m%d)

# Cleanup Firestore old records (quarterly)
# Query downloads with completedAt > 90 days ago and delete batch
```

## Monitoring & Logging

### Winston Logger Output

```bash
# View logs in real-time
pm2 logs

# Structured logs include:
- Request/response times
- Queue job start/completion
- FFmpeg conversion progress
- Firebase upload status
- Error stack traces
```

### Health Endpoints

```bash
# Backend alive check
curl http://localhost:5000/health

# Admin dashboard data
curl http://localhost:5000/api/admin/stats
```

### Alert Thresholds (Recommended)

- Failed jobs > 5% of total → Critical
- Queue wait time > 5 minutes → Warning
- Memory usage > 900MB → Alert
- Firebase quota exceeded → Critical

## Frontend Integration

### Environment Variables

```bash
# client/.env
REACT_APP_API_URL=https://api.yourdomain.com
REACT_APP_SOCKET_URL=https://api.yourdomain.com
REACT_APP_FIREBASE_CONFIG={...}  # For file download verification
```

### Real-Time Progress Updates

```typescript
// useDownloadSync hook handles:
- Initial sync of download history from /api/downloads
- Socket.IO listeners: progress, completed, error, started
- Auto-update Zustand store with latest status
- Retry logic for failed downloads
```

## Deployment Checklist

- [ ] Environment variables configured
- [ ] Redis running and accessible
- [ ] Firebase credentials loaded
- [ ] Firestore collections created
- [ ] Storage bucket configured
- [ ] SSL certificate configured (production)
- [ ] PM2 ecosystem.config.js deployed
- [ ] Admin endpoints secured with API key
- [ ] Monitoring/logging configured
- [ ] Rate limiting configured
- [ ] Backup strategy for Firestore
- [ ] Test end-to-end download flow

## Troubleshooting

### Downloads Stuck in "queued" State

```bash
# Check Redis connection
redis-cli ping  # Should return PONG

# Restart worker
pm2 restart "Download Worker"

# Check logs for errors
pm2 logs "Download Worker"
```

### Storage Upload Failures

```bash
# Verify Firebase credentials
gcloud auth list

# Check storage bucket permissions
gsutil ls gs://your-bucket/downloads

# Monitor quota usage
gcloud compute project-info describe --project=YOUR_PROJECT
```

### Socket.IO Connection Issues

```javascript
// Client debug
localStorage.debug = '*';  // Enable debug logs
// Check Network tab → WS connections

// Server debug
pm2 logs | grep socket
```

### Memory Leaks in Worker

```bash
# Monitor process memory
pm2 status

# If memory grows unbounded, restart worker
pm2 delete ecosystem.config.js
pm2 start ecosystem.config.js
```

## Production KPIs

Track these metrics for system health:

1. **Download Success Rate**: ≥ 94%
2. **Average Queue Wait Time**: < 30s
3. **API Response Time (p95)**: < 500ms
4. **Worker Processing Time (avg)**: < 5 minutes (varies by video size)
5. **Firebase Storage Availability**: ≥ 99.95%
6. **Memory Usage**: < 900MB per process
7. **Error Rate**: < 1% of total requests

---

**Last Updated**: Production system ready for deployment
