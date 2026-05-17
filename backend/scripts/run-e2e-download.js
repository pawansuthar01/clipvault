require('dotenv').config();

const fs = require('fs');
const { io } = require('socket.io-client');

const API_URL = process.env.E2E_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = process.env.E2E_SOCKET_URL || 'http://localhost:5000';
const TOKEN_PATH = process.env.E2E_TOKEN_PATH || '/tmp/yt-video-dow-id-token';
const MEDIA_URL = process.env.E2E_MEDIA_URL || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const TIMEOUT_MS = Number(process.env.E2E_TIMEOUT_MS || 240000);

function readToken() {
  return fs.readFileSync(TOKEN_PATH, 'utf8').trim();
}

async function apiRequest(path, token, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(`${options.method || 'GET'} ${path} failed: ${response.status} ${JSON.stringify(body)}`);
  }

  return body;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createSocket(label, token, events) {
  const socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
  });

  socket.on('connect', () => {
    events.push({ type: 'connect', event: { socketId: socket.id } });
  });
  socket.on('disconnect', (reason) => {
    events.push({ type: 'disconnect', event: { reason } });
  });
  socket.on('download:started', (event) => events.push({ type: 'started', event }));
  socket.on('download:progress', (event) => events.push({ type: 'progress', event }));
  socket.on('download:completed', (event) => events.push({ type: 'completed', event }));
  socket.on('download:error', (event) => events.push({ type: 'error', event }));

  socket.data = { label };
  return socket;
}

function connectSocket(socket) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Socket connection timed out')), 15000);
    socket.once('connect', () => {
      clearTimeout(timeout);
      resolve();
    });
    socket.once('connect_error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
  });
}

function summarizeEvents(events) {
  const progressEvents = events.filter((item) => item.type === 'progress');
  const completedEvents = events.filter((item) => item.type === 'completed');
  const errorEvents = events.filter((item) => item.type === 'error');

  return {
    connects: events.filter((item) => item.type === 'connect').length,
    disconnects: events.filter((item) => item.type === 'disconnect').length,
    progressEvents: progressEvents.length,
    completedEvents: completedEvents.length,
    errorEvents: errorEvents.length,
    lastProgress: progressEvents.at(-1)?.event?.progress ?? null,
    lastError: errorEvents.at(-1)?.event?.error || null,
  };
}

async function main() {
  const token = readToken();
  const primaryEvents = [];
  const secondaryEvents = [];
  const primarySocket = createSocket('primary', token, primaryEvents);
  let secondarySocket = createSocket('secondary', token, secondaryEvents);

  await Promise.all([
    connectSocket(primarySocket),
    connectSocket(secondarySocket),
  ]);

  const started = await apiRequest('/downloads/start', token, {
    method: 'POST',
    body: JSON.stringify({
      mediaUrl: MEDIA_URL,
      quality: 'Audio Only',
      format: 'mp3',
      audioOnly: true,
    }),
  });

  const download = started.download;
  if (!download?.downloadId) {
    throw new Error(`Start download response missing downloadId: ${JSON.stringify(started)}`);
  }

  primarySocket.emit('download:subscribe', download.downloadId);
  secondarySocket.emit('download:subscribe', download.downloadId);

  const startedAt = Date.now();
  let status = download;
  let secondaryReconnected = false;
  let pollCount = 0;

  while (Date.now() - startedAt < TIMEOUT_MS) {
    status = await apiRequest(`/downloads/${download.downloadId}`, token);
    if (['completed', 'failed', 'cancelled'].includes(status.status)) break;

    pollCount++;
    if (!secondaryReconnected && pollCount === 2) {
      secondarySocket.disconnect();
      await wait(500);
      secondarySocket = createSocket('secondary-reconnect', token, secondaryEvents);
      await connectSocket(secondarySocket);
      secondarySocket.emit('download:subscribe', download.downloadId);
      secondaryReconnected = true;
    }

    await wait(3000);
  }

  if (status.status !== 'completed') {
    await wait(2000);
  }

  primarySocket.disconnect();
  secondarySocket.disconnect();

  const primarySummary = summarizeEvents(primaryEvents);
  const secondarySummary = summarizeEvents(secondaryEvents);

  console.log(JSON.stringify({
    downloadId: download.downloadId,
    finalStatus: status.status,
    progress: status.progress,
    hasDownloadUrl: Boolean(status.downloadUrl),
    fileSize: status.fileSize || null,
    socket: {
      primary: primarySummary,
      secondary: secondarySummary,
      secondaryReconnected,
    },
    error: status.error || primarySummary.lastError || secondarySummary.lastError || null,
  }));

  if (status.status !== 'completed') {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
