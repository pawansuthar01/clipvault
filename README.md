# ClipVault

**Fast, direct-to-device media downloader for Android.**

Download videos from YouTube, Instagram, TikTok, Twitter/X, and Facebook — directly to your phone, no server storage.

---

## Features

- ⚡ **Direct CDN download** — server extracts the URL, phone downloads from CDN (1× download, not 2×)
- 📱 **Android-native saving** — uses Android DownloadManager for background downloads
- 🌐 **Multi-platform** — YouTube, Instagram Reels, TikTok, Twitter/X, Facebook
- 🔒 **Firebase Authentication** — Google Sign-In
- 📡 **Real-time updates** — Socket.IO progress tracking
- 🔔 **Push notifications** — download completion + admin broadcast
- 👨‍💼 **Admin panel** — queue monitoring, cookie management, user stats, maintenance mode

## Tech Stack

| Layer | Tech |
|---|---|
| Backend | Node.js, Express, BullMQ, MongoDB, Redis, Socket.IO |
| Worker | yt-dlp (`-g` flag — URL extraction only, no server storage) |
| Client | React Native (Expo), Zustand, Firebase |
| Auth | Firebase Authentication (Google Sign-In) |
| Infra | Ubuntu VPS, Nginx, systemd, Certbot (HTTPS) |

## Architecture

```
User pastes URL
      ↓
Backend validates + queues job (BullMQ)
      ↓
Worker: yt-dlp -g → extracts direct CDN URL (~2 seconds)
      ↓
Socket.IO → emits download:completed with CDN URL
      ↓
Android DownloadManager → downloads directly from CDN to /Downloads/ClipVault/
```

No file is ever stored on the server.

## Project Structure

```
yt-video-dow/
├── backend/          # Node.js API + BullMQ worker
│   └── src/
│       ├── config/   # Firebase, MongoDB, Redis, env
│       ├── routes/   # API endpoints (downloads, admin, media, health)
│       ├── services/ # yt-dlp, download, media cache
│       ├── workers/  # BullMQ download worker
│       └── sockets/  # Socket.IO manager + queue events
└── client/           # React Native (Expo) Android app
    └── src/
        ├── screens/  # Home, Settings, Admin
        ├── hooks/    # useDownloadSync (real-time state)
        ├── services/ # API client, socket, device download
        └── stores/   # Zustand stores
```

## Development Setup

### Backend

```bash
cd backend
cp .env.example .env   # fill in your values
npm install
npm run dev
```

### Client

```bash
cd client
cp .env.example .env   # fill in Firebase + API URL
npm install
npx expo start
```

Requires Android device/emulator with Expo Go or a dev build.

## Supported Platforms

| Platform | Download | Notes |
|---|---|---|
| YouTube | ✅ | Up to 720p (single-stream CDN limit) |
| Instagram | ✅ | Reels, Posts |
| TikTok | ✅ | Including vm.tiktok.com short links |
| Twitter / X | ✅ | Videos |
| Facebook | ✅ | Public videos, fb.watch links |

## License

Private — All rights reserved.
