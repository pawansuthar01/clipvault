# Port Reference Guide

## Development Ports

### Backend Services
| Service | Port | Protocol | Purpose |
|---------|------|----------|---------|
| Express API | `5000` | HTTP/REST | Main API endpoints |
| Socket.IO WebSocket | `5000` | WebSocket/Socket.IO | Real-time progress updates |
| Redis (local) | `6379` | Custom Protocol | Job queue backing store |

### Frontend Services
| Service | Port | Protocol | Purpose |
|---------|------|----------|---------|
| Expo Dev Server | `19000` | HTTP | Development bundle server |
| Expo Web Browser | `19006` | HTTP | Web preview (when 'w' pressed) |
| React Native Metro | `8081` | HTTP | React Native bundler |

### External Services
| Service | Port | Protocol | Purpose |
|---------|------|----------|---------|
| Firebase Emulator (optional) | `9099` | HTTP | Local Firebase auth testing |

---

## Connection URLs

### Frontend Configuration (.env)
```env
# API server
EXPO_PUBLIC_API_URL=http://localhost:5000/api

# Socket.IO server (WebSocket)
EXPO_PUBLIC_SOCKET_URL=http://localhost:5000

# Firebase (no port change needed)
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
```

### Backend Configuration (.env)
```env
# Port the backend listens on
PORT=5000

# Redis connection
REDIS_URL=redis://localhost:6379

# Frontend CORS origin
FRONTEND_URL=http://localhost:3000
```

---

## Network Flow

### Local Development (Same Machine)
```
Frontend (Expo Web on :19006)
    ↓
127.0.0.1:5000/api (Backend REST)
    ↓
Backend (Express on :5000)

Frontend (Expo Web on :19006)
    ↓
ws://127.0.0.1:5000 (Socket.IO WebSocket)
    ↓
Backend (Express on :5000)

Backend (Express on :5000)
    ↓
localhost:6379 (Redis)
    ↓
Redis Queue Storage
```

### Multidevice Development (Different Machines)
```
Frontend (phones/tablets)
    ↓
192.168.x.x:5000/api (Backend IP)
    ↓
Backend (Docker/VM)

Replace http://localhost with your machine's IP
Typically: http://192.168.1.x:5000
```

---

## Port Conflicts & Solutions

### Redis already using 6379
```bash
# Find process using 6379
lsof -i :6379

# Stop Redis
redis-cli shutdown

# Or use different port
redis-server --port 6380

# Update backend .env
REDIS_URL=redis://localhost:6380
```

### Backend port 5000 already in use
```bash
# Find process using 6379
lsof -i :5000

# Kill process (replace PID)
kill -9 <PID>

# Or use different port
# Update backend .env
PORT=3000

# Update frontend .env
EXPO_PUBLIC_API_URL=http://localhost:3000/api
EXPO_PUBLIC_SOCKET_URL=http://localhost:3000
```

### Expo ports in use
```bash
# Expo typically uses 19000-19001
# If ports are bound, Expo will prompt for alternatives
# Or explicitly specify:
expo start --port 19001
```

---

## Docker Compose Ports

```yaml
services:
  redis:
    ports:
      - "6379:6379"        # Port on host : Port in container
    
  backend:
    ports:
      - "5000:5000"        # Exposed API port
    environment:
      - REDIS_URL=redis://redis:6379  # Internal docker network
```

---

## Firewall Rules (If Behind Firewall)

For production or restricted networks:

```bash
# Allow incoming on backend port
sudo firewall-cmd --add-port=5000/tcp --permanent

# Allow outgoing to Redis
sudo firewall-cmd --add-port=6379/tcp --permanent

# Reload firewall
sudo firewall-cmd --reload
```

---

## Health Checks

### Check Backend Running
```bash
curl http://localhost:5000/health
# Response: {"status":"ok"}
```

### Check Redis Running
```bash
redis-cli ping
# Response: PONG
```

### Check API Endpoints
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:5000/api/health
# Response: {"status":"ok","timestamp":"...","uptime":123.45,...}
```

### Check Socket.IO Connected
```bash
# From browser console when frontend is open
console.log(socketIOClient.isConnected())
# Response: true or false
```

---

## Environment Variables Mapping

### Frontend
```env
EXPO_PUBLIC_API_URL=http://localhost:5000/api
                                    ^^^^^^
                                    Backend Port

EXPO_PUBLIC_SOCKET_URL=http://localhost:5000
                                      ^^^^^^
                                      Backend Port (Socket.IO)
```

### Backend
```env
PORT=5000
^^^
API Server Port

REDIS_URL=redis://localhost:6379
                             ^^^^
                             Redis Port

FRONTEND_URL=http://localhost:3000
                             ^^^^
                             Expo Web Port (for CORS)
```

---

## Troubleshooting

### "Connect ECONNREFUSED 127.0.0.1:5000"
- Backend not running
- Check: `curl http://localhost:5000/health`
- Solution: Start backend with `npm run dev`

### "WebSocket connection failed"
- Socket.IO server not accessible
- Check: Backend running on correct port
- Check: Frontend has correct SOCKET_URL
- Check: Firewall allows WebSocket traffic

### "Connection to Redis failed"
- Redis not running
- Check: `redis-cli ping`
- Solution: Start Redis with `redis-server`
- Check: REDIS_URL has correct port

### Expo connection refused
- Check if running: `lsof -i :19000`
- Restart: Press Ctrl+C in Expo terminal
- Clear cache: `expo start -c`
- Try explicit port: `expo start --port 19001`

---

## Production Ports

For production deployment:

```bash
# Backend on standard HTTP port (no port in URL)
EXPOSE_PUBLIC_API_URL=https://api.yourdomain.com/api
                      ^^^^^^^^
                      HTTPS (port 443)

# Redis on private network (not exposed)
REDIS_URL=redis://redis-service:6379  (kubernetes service)

# Socket.IO on same domain as API
EXPOSE_PUBLIC_SOCKET_URL=https://api.yourdomain.com
                         ^^^^^^^^
                         HTTPS (port 443)
```

---

## Network Diagram

```
┌─────────────────────────────────────────────────────────────┐
│ Client Browser (localhost:19006 or physical device)         │
├─────────────────────────────────────────────────────────────┤
│                 HTTP Requests to Backend API                 │
│                  GET/POST http://localhost:5000/api          │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ↓ (port 5000)
                ┌──────────────────────────┐
                │  Backend Express Server  │
                │    (localhost:5000)      │
                └──────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ↓ (port 6379)      ↓ (WebSocket)      ↓ (to Firebase)
   ┌─────────────┐    ┌──────────────┐   ┌─────────────┐
   │ Redis Queue │    │  Socket.IO   │   │  Firebase   │
   │ (localhost) │    │  (Port 5000) │   │   (Cloud)   │
   └─────────────┘    └──────────────┘   └─────────────┘
```

---

Last Updated: 2024
Status: Production Ready
