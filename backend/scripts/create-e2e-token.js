
require('dotenv').config();

const fs = require('fs');
const https = require('https');
const path = require('path');
const admin = require('firebase-admin');

function readClientApiKey() {
  const clientEnvPath = path.resolve(__dirname, '../../client/.env');
  const envText = fs.readFileSync(clientEnvPath, 'utf8');
  const match = envText.match(/^EXPO_PUBLIC_FIREBASE_API_KEY=(.+)$/m);
  return match?.[1]?.trim();
}

function initializeAdmin() {
  if (admin.apps.length) return;

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

function exchangeCustomToken(apiKey, customToken) {
  const body = JSON.stringify({
    token: customToken,
    returnSecureToken: true,
  });

  return new Promise((resolve, reject) => {
    const request = https.request(
      {
        hostname: 'identitytoolkit.googleapis.com',
        path: `/v1/accounts:signInWithCustomToken?key=${encodeURIComponent(apiKey)}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (response) => {
        let data = '';
        response.on('data', (chunk) => {
          data += chunk;
        });
        response.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            if (response.statusCode < 200 || response.statusCode >= 300) {
              reject(new Error(parsed.error?.message || `Firebase Auth HTTP ${response.statusCode}`));
              return;
            }
            resolve(parsed.idToken);
          } catch (error) {
            reject(error);
          }
        });
      }
    );

    request.on('error', reject);
    request.write(body);
    request.end();
  });
}

async function main() {
  const apiKey = readClientApiKey();
  if (!apiKey) {
    throw new Error('Missing EXPO_PUBLIC_FIREBASE_API_KEY in client/.env');
  }

  initializeAdmin();

  const uid = process.env.E2E_TEST_UID || 'codex-e2e-runtime-test';
  const customToken = await admin.auth().createCustomToken(uid);
  const idToken = await exchangeCustomToken(apiKey, customToken);
  const outputPath = process.env.E2E_TOKEN_PATH || '/tmp/yt-video-dow-id-token';

  fs.writeFileSync(outputPath, idToken, { mode: 0o600 });
  console.log(`Firebase ID token written to ${outputPath}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
