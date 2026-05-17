import { existsSync } from 'fs';
import { Router, Request, Response } from 'express';
import {
  APP_NAME,
  APP_VERSION,
  SUPPORT_URL,
  getAndroidApkPath,
  getApkSizeLabel,
} from '@/config/appRelease';

const router = Router();

type Platform = 'android' | 'ios' | 'desktop';

function detectPlatform(req: Request): Platform {
  const ua = (req.get('user-agent') || '').toLowerCase();
  if (ua.includes('android')) return 'android';
  if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) return 'ios';
  return 'desktop';
}

function getPlatformCopy(platform: Platform) {
  if (platform === 'android') {
    return {
      badge: 'Android phone detected',
      cta: 'Download Android APK',
      href: '/download',
      secondary: 'Request iOS build',
      secondaryHref: SUPPORT_URL,
      helper: 'Direct APK download for your phone',
    };
  }

  if (platform === 'ios') {
    return {
      badge: 'iPhone detected',
      cta: 'Get iOS access',
      href: '/download',
      secondary: 'Download Android APK',
      secondaryHref: '/download/android',
      helper: 'iOS build request opens support',
    };
  }

  return {
    badge: 'Desktop browser detected',
    cta: 'Download Android APK',
    href: '/download',
    secondary: 'Request iOS build',
    secondaryHref: SUPPORT_URL,
    helper: 'Send the APK to your Android phone after download',
  };
}

function renderLandingPage(platform: Platform) {
  const copy = getPlatformCopy(platform);
  const apkReady = existsSync(getAndroidApkPath());
  const apkSize = getApkSizeLabel();
  const availability = apkReady ? `${apkSize} ready` : 'APK not built yet';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${APP_NAME} - Fast Media Downloader</title>
  <meta name="description" content="Download ClipVault for Android. Paste a URL, fetch metadata, track progress, and save media locally.">
  <meta name="theme-color" content="#090909">
  <meta property="og:title" content="${APP_NAME} - Fast Media Downloader">
  <meta property="og:description" content="Download ClipVault for Android and save media straight to your phone.">
  <meta property="og:type" content="website">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="shortcut icon" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/apple-touch-icon.svg">
  <link rel="manifest" href="/site.webmanifest">
  <style>
    :root {
      color-scheme: dark;
      --bg: #070708;
      --ink: #f8f6f1;
      --muted: #b7b1a8;
      --soft: #827b72;
      --panel: rgba(255, 255, 255, .075);
      --panel-2: rgba(255, 255, 255, .12);
      --line: rgba(255, 255, 255, .15);
      --red: #f04438;
      --amber: #ffb020;
      --green: #36d399;
      --cyan: #41c7e6;
      --violet: #a78bfa;
      --shadow: 0 28px 100px rgba(0, 0, 0, .42);
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    * { box-sizing: border-box; }

    html { scroll-behavior: smooth; }

    body {
      margin: 0;
      min-height: 100vh;
      color: var(--ink);
      background:
        radial-gradient(circle at 12% 8%, rgba(240, 68, 56, .28), transparent 30%),
        radial-gradient(circle at 88% 12%, rgba(65, 199, 230, .19), transparent 34%),
        radial-gradient(circle at 70% 88%, rgba(255, 176, 32, .14), transparent 32%),
        linear-gradient(145deg, #050506 0%, #11100d 46%, #070708 100%);
      overflow-x: hidden;
    }

    a { color: inherit; text-decoration: none; }

    .page {
      position: relative;
      min-height: 100vh;
      padding: 22px;
    }

    .grid {
      position: fixed;
      inset: 0;
      pointer-events: none;
      background-image:
        linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px);
      background-size: 56px 56px;
      mask-image: radial-gradient(circle at 50% 20%, black, transparent 76%);
    }

    .beam {
      position: fixed;
      inset: -30% -20%;
      pointer-events: none;
      background: conic-gradient(from 120deg, transparent, rgba(240,68,56,.18), transparent, rgba(65,199,230,.16), transparent);
      filter: blur(44px);
      opacity: .7;
      animation: turn 18s linear infinite;
    }

    .wrap {
      position: relative;
      width: min(1180px, 100%);
      margin: 0 auto;
    }

    .nav {
      height: 68px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 24px;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }

    .logo {
      width: 46px;
      height: 46px;
      flex: 0 0 auto;
      border-radius: 15px;
      box-shadow: 0 18px 42px rgba(240,68,56,.26);
    }

    .brand strong {
      display: block;
      font-size: 16px;
      letter-spacing: 0;
    }

    .brand span {
      display: block;
      margin-top: 2px;
      color: var(--muted);
      font-size: 12px;
      font-weight: 750;
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--muted);
      font-size: 12px;
      font-weight: 850;
    }

    .nav-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 38px;
      padding: 0 13px;
      border: 1px solid var(--line);
      border-radius: 999px;
      background: rgba(255,255,255,.07);
      backdrop-filter: blur(16px);
      white-space: nowrap;
    }

    .live-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--green);
      box-shadow: 0 0 22px rgba(54,211,153,.85);
      animation: ping 1.7s ease-in-out infinite;
    }

    .hero {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(380px, .9fr);
      gap: 44px;
      align-items: center;
      min-height: calc(100vh - 132px);
      padding: 24px 0 34px;
    }

    .hero-copy {
      animation: rise .72s cubic-bezier(.2,.8,.2,1) both;
    }

    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 18px;
      padding: 9px 13px;
      border: 1px solid rgba(255,255,255,.14);
      border-radius: 999px;
      background: rgba(255,255,255,.075);
      color: var(--muted);
      font-size: 12px;
      font-weight: 900;
      backdrop-filter: blur(18px);
    }

    h1 {
      max-width: 690px;
      margin: 0;
      font-size: clamp(40px, 5.9vw, 66px);
      line-height: 1.02;
      letter-spacing: 0;
    }

    .mark {
      color: #fff;
      text-shadow: 0 0 34px rgba(240,68,56,.36);
    }

    .lead {
      max-width: 640px;
      margin: 20px 0 0;
      color: var(--muted);
      font-size: clamp(16px, 1.7vw, 19px);
      line-height: 1.72;
      font-weight: 560;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 13px;
      margin-top: 30px;
    }

    .cta, .ghost {
      min-height: 58px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 11px;
      border-radius: 17px;
      font-size: 15px;
      font-weight: 950;
      white-space: nowrap;
    }

    .cta {
      position: relative;
      padding: 0 23px;
      color: #fff;
      background: linear-gradient(135deg, #ff584d, #d72720 54%, #a41613);
      box-shadow: 0 24px 54px rgba(240,68,56,.32);
      overflow: hidden;
    }

    .cta::after {
      content: "";
      position: absolute;
      inset: 0;
      width: 42%;
      background: linear-gradient(90deg, transparent, rgba(255,255,255,.36), transparent);
      transform: translateX(-130%);
      animation: shine 2.8s ease-in-out infinite;
    }

    .cta span, .cta svg { position: relative; z-index: 1; }

    .ghost {
      padding: 0 20px;
      border: 1px solid var(--line);
      background: rgba(255,255,255,.075);
      color: var(--ink);
      backdrop-filter: blur(18px);
    }

    .install-panel {
      width: min(640px, 100%);
      margin-top: 22px;
      border: 1px solid var(--line);
      border-radius: 24px;
      background: rgba(255,255,255,.07);
      box-shadow: 0 22px 74px rgba(0,0,0,.22);
      backdrop-filter: blur(20px);
      overflow: hidden;
    }

    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 16px 17px;
      border-bottom: 1px solid rgba(255,255,255,.1);
    }

    .panel-head strong {
      display: block;
      font-size: 14px;
    }

    .panel-head span {
      display: block;
      margin-top: 4px;
      color: var(--muted);
      font-size: 12px;
      font-weight: 750;
    }

    .ready {
      flex: 0 0 auto;
      border-radius: 999px;
      padding: 9px 11px;
      background: rgba(54,211,153,.14);
      color: #7ff3bf;
      font-size: 12px;
      font-weight: 950;
    }

    .steps {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      padding: 13px;
    }

    .step {
      min-height: 116px;
      padding: 14px;
      border: 1px solid rgba(255,255,255,.1);
      border-radius: 18px;
      background: rgba(0,0,0,.2);
    }

    .num {
      width: 30px;
      height: 30px;
      display: grid;
      place-items: center;
      border-radius: 10px;
      background: rgba(255,255,255,.1);
      color: var(--amber);
      font-weight: 950;
      font-size: 12px;
    }

    .step strong {
      display: block;
      margin-top: 12px;
      font-size: 13px;
    }

    .step span {
      display: block;
      margin-top: 6px;
      color: var(--muted);
      font-size: 11px;
      line-height: 1.45;
      font-weight: 700;
    }

    .hero-art {
      position: relative;
      min-height: 650px;
      display: grid;
      place-items: center;
      animation: rise .86s .08s cubic-bezier(.2,.8,.2,1) both;
    }

    .halo {
      position: absolute;
      width: min(530px, 88vw);
      aspect-ratio: 1;
      border-radius: 999px;
      background:
        radial-gradient(circle, rgba(240,68,56,.22), transparent 54%),
        conic-gradient(from 80deg, rgba(255,176,32,.28), rgba(65,199,230,.18), rgba(167,139,250,.2), rgba(240,68,56,.28), rgba(255,176,32,.28));
      filter: blur(18px);
      opacity: .82;
      animation: breathe 5.4s ease-in-out infinite;
    }

    .phone {
      position: relative;
      width: min(340px, 82vw);
      aspect-ratio: 9 / 18.4;
      padding: 13px;
      border-radius: 42px;
      border: 1px solid rgba(255,255,255,.22);
      background: linear-gradient(145deg, #302b24, #090909 62%);
      box-shadow: var(--shadow);
      animation: float 4.7s ease-in-out infinite;
      z-index: 2;
    }

    .screen {
      position: relative;
      height: 100%;
      overflow: hidden;
      border: 1px solid rgba(255,255,255,.09);
      border-radius: 31px;
      background:
        radial-gradient(circle at 50% 0%, rgba(240,68,56,.38), transparent 30%),
        linear-gradient(180deg, #15130f, #070707);
    }

    .screen::before {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,.12), transparent 54%);
      transform: translateX(-90%);
      animation: scan 4.4s ease-in-out infinite;
    }

    .notch {
      position: absolute;
      top: 11px;
      left: 50%;
      width: 92px;
      height: 24px;
      transform: translateX(-50%);
      border-radius: 999px;
      background: #050505;
      z-index: 4;
    }

    .app-preview {
      position: relative;
      padding: 52px 18px 18px;
      z-index: 2;
    }

    .app-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 18px;
    }

    .mini-brand {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      font-size: 13px;
      font-weight: 950;
    }

    .mini-logo {
      width: 30px;
      height: 30px;
      display: grid;
      place-items: center;
      border-radius: 10px;
      background: var(--red);
      box-shadow: 0 12px 28px rgba(240,68,56,.32);
    }

    .online {
      border-radius: 999px;
      padding: 7px 9px;
      background: rgba(54,211,153,.14);
      color: #8af8c8;
      font-size: 10px;
      font-weight: 950;
    }

    .url-box {
      padding: 14px;
      border: 1px solid rgba(255,255,255,.11);
      border-radius: 19px;
      background: rgba(255,255,255,.08);
    }

    .line {
      height: 11px;
      border-radius: 999px;
      background: rgba(255,255,255,.16);
      margin-bottom: 10px;
    }

    .line.short {
      width: 58%;
      margin-bottom: 0;
    }

    .download-card {
      position: relative;
      margin-top: 14px;
      padding: 17px;
      border-radius: 22px;
      overflow: hidden;
      background: linear-gradient(135deg, #fb5148, #b71915);
      box-shadow: 0 24px 52px rgba(240,68,56,.28);
    }

    .download-card::after {
      content: "";
      position: absolute;
      width: 130px;
      height: 130px;
      right: -48px;
      top: -42px;
      border-radius: 999px;
      background: rgba(255,255,255,.18);
      animation: pulse 2.9s ease-in-out infinite;
    }

    .download-card strong {
      position: relative;
      z-index: 1;
      display: block;
      font-size: 18px;
      letter-spacing: 0;
    }

    .progress {
      position: relative;
      z-index: 1;
      height: 8px;
      margin-top: 18px;
      border-radius: 999px;
      overflow: hidden;
      background: rgba(255,255,255,.28);
    }

    .bar {
      width: 72%;
      height: 100%;
      border-radius: inherit;
      background: #fff;
      animation: load 2.3s ease-in-out infinite;
    }

    .queue {
      display: grid;
      gap: 10px;
      margin-top: 14px;
    }

    .queue-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 58px;
      padding: 12px;
      border: 1px solid rgba(255,255,255,.09);
      border-radius: 17px;
      background: rgba(255,255,255,.075);
    }

    .queue-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .queue-icon {
      width: 32px;
      height: 32px;
      display: grid;
      place-items: center;
      border-radius: 11px;
      background: rgba(255,255,255,.11);
      flex: 0 0 auto;
    }

    .queue-copy strong {
      display: block;
      font-size: 12px;
    }

    .queue-copy span {
      display: block;
      margin-top: 3px;
      color: var(--muted);
      font-size: 10px;
      font-weight: 750;
    }

    .chip {
      position: absolute;
      z-index: 3;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 11px 13px;
      border: 1px solid var(--line);
      border-radius: 18px;
      background: rgba(12,12,12,.68);
      box-shadow: 0 18px 54px rgba(0,0,0,.3);
      backdrop-filter: blur(18px);
      font-size: 12px;
      font-weight: 950;
      white-space: nowrap;
    }

    .chip svg { color: var(--amber); }
    .chip.one { top: 78px; left: 0; animation: bob 4s ease-in-out infinite; }
    .chip.two { right: 0; bottom: 156px; animation: bob 4.5s .25s ease-in-out infinite; }
    .chip.three { left: 26px; bottom: 64px; animation: bob 4.8s .5s ease-in-out infinite; }

    .section {
      padding: 24px 0;
    }

    .section-head {
      display: flex;
      align-items: end;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 16px;
    }

    .section h2 {
      margin: 0;
      font-size: clamp(28px, 4vw, 42px);
      line-height: 1.08;
      letter-spacing: 0;
    }

    .section-head p {
      max-width: 430px;
      margin: 0;
      color: var(--muted);
      line-height: 1.6;
      font-weight: 650;
    }

    .feature-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
    }

    .feature {
      min-height: 172px;
      padding: 18px;
      border: 1px solid var(--line);
      border-radius: 22px;
      background: rgba(255,255,255,.065);
      box-shadow: 0 16px 54px rgba(0,0,0,.16);
      backdrop-filter: blur(18px);
    }

    .feature-icon {
      width: 38px;
      height: 38px;
      display: grid;
      place-items: center;
      border-radius: 13px;
      background: rgba(255,255,255,.1);
      color: var(--cyan);
      margin-bottom: 16px;
    }

    .feature:nth-child(2n) .feature-icon { color: var(--amber); }
    .feature:nth-child(3n) .feature-icon { color: var(--green); }

    .feature strong {
      display: block;
      font-size: 16px;
    }

    .feature span {
      display: block;
      margin-top: 9px;
      color: var(--muted);
      line-height: 1.55;
      font-size: 13px;
      font-weight: 650;
    }

    .build-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      padding-bottom: 40px;
    }

    .build-card {
      position: relative;
      min-height: 190px;
      padding: 20px;
      border: 1px solid var(--line);
      border-radius: 24px;
      background: rgba(255,255,255,.07);
      overflow: hidden;
      backdrop-filter: blur(18px);
    }

    .build-card::before {
      content: "";
      position: absolute;
      width: 180px;
      height: 180px;
      right: -60px;
      top: -80px;
      border-radius: 999px;
      background: rgba(240,68,56,.16);
    }

    .build-card.ios::before { background: rgba(65,199,230,.15); }

    .build-card h3 {
      position: relative;
      margin: 0;
      font-size: 23px;
    }

    .build-card p {
      position: relative;
      max-width: 420px;
      color: var(--muted);
      line-height: 1.58;
      font-weight: 650;
    }

    .build-card a {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      margin-top: 4px;
      min-height: 44px;
      padding: 0 14px;
      border-radius: 14px;
      background: rgba(255,255,255,.12);
      font-size: 13px;
      font-weight: 950;
    }

    .footer {
      display: flex;
      justify-content: space-between;
      gap: 18px;
      padding: 22px 0 8px;
      color: var(--soft);
      font-size: 12px;
      font-weight: 750;
    }

    .icon {
      width: 21px;
      height: 21px;
      flex: 0 0 auto;
    }

    @keyframes rise {
      from { opacity: 0; transform: translateY(18px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @keyframes shine {
      0%, 40% { transform: translateX(-130%); }
      72%, 100% { transform: translateX(260%); }
    }

    @keyframes turn {
      to { transform: rotate(360deg); }
    }

    @keyframes ping {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(.72); opacity: .65; }
    }

    @keyframes breathe {
      0%, 100% { transform: scale(.95); opacity: .66; }
      50% { transform: scale(1.04); opacity: .92; }
    }

    @keyframes float {
      0%, 100% { transform: translateY(0) rotate(-1deg); }
      50% { transform: translateY(-14px) rotate(1deg); }
    }

    @keyframes scan {
      0%, 38% { transform: translateX(-95%); }
      70%, 100% { transform: translateX(105%); }
    }

    @keyframes pulse {
      0%, 100% { transform: scale(.85); opacity: .48; }
      50% { transform: scale(1.18); opacity: .9; }
    }

    @keyframes load {
      0%, 100% { width: 42%; }
      50% { width: 88%; }
    }

    @keyframes bob {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-12px); }
    }

    @media (max-width: 940px) {
      .page { padding: 16px; }
      .nav { margin-bottom: 8px; }
      .nav-actions .nav-pill:first-child { display: none; }
      .hero {
        grid-template-columns: 1fr;
        gap: 20px;
        min-height: auto;
        padding-top: 16px;
      }
      .hero-art { min-height: 590px; }
      .section-head { align-items: start; flex-direction: column; }
      .feature-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .build-row { grid-template-columns: 1fr; }
    }

    @media (max-width: 620px) {
      .brand span { display: none; }
      .nav-pill { min-height: 34px; padding: 0 10px; }
      h1 { font-size: clamp(34px, 12vw, 48px); }
      .lead { font-size: 15.5px; }
      .actions { flex-direction: column; }
      .cta, .ghost { width: 100%; }
      .install-panel { border-radius: 20px; }
      .panel-head { align-items: start; flex-direction: column; }
      .steps { grid-template-columns: 1fr; }
      .hero-art { min-height: 555px; overflow: hidden; }
      .chip.one { left: -4px; top: 58px; }
      .chip.two { right: -2px; bottom: 138px; }
      .chip.three { left: 12px; bottom: 42px; }
      .feature-grid { grid-template-columns: 1fr; }
      .footer { flex-direction: column; }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .001ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
      }
    }
  </style>
</head>
<body>
  <div class="grid"></div>
  <div class="beam"></div>
  <main class="page">
    <div class="wrap">
      <header class="nav">
        <a class="brand" href="/">
          ${logoSvg()}
          <span>
            <strong>${APP_NAME}</strong>
            <span>Version ${APP_VERSION}</span>
          </span>
        </a>
        <div class="nav-actions">
          <span class="nav-pill"><span class="live-dot"></span>Backend live</span>
          <span class="nav-pill">${copy.badge}</span>
        </div>
      </header>

      <section class="hero">
        <div class="hero-copy">
          <div class="eyebrow">${sparkIcon()} ${copy.badge} - ${availability}</div>
          <h1>Download videos faster. Save them <span class="mark">straight to your phone.</span></h1>
          <p class="lead">ClipVault gives you a clean install page, real backend downloads, live progress, local gallery saves, history recovery, and push updates from one simple app.</p>

          <div class="actions">
            <a class="cta" target="_blank" href="${copy.href}">
              ${platform === 'ios' ? appleIcon() : androidIcon()}
              <span>${copy.cta}</span>
            </a>
            <a class="ghost"  target="_blank" href="${copy.secondaryHref}">
              ${platform === 'ios' ? androidIcon() : appleIcon()}
              <span>${copy.secondary}</span>
            </a>
            <a class="ghost" target="_blank" href="${SUPPORT_URL}">
              ${supportIcon()}
              <span>Support</span>
            </a>
          </div>

          <div class="install-panel">
            <div class="panel-head">
              <div>
                <strong>Smart install for this device</strong>
                <span>${copy.helper}</span>
              </div>
              <div class="ready">${availability}</div>
            </div>
            <div class="steps">
              <div class="step"><div class="num">01</div><strong>Tap download</strong><span>The page chooses Android or iOS from your browser.</span></div>
              <div class="step"><div class="num">02</div><strong>Install app</strong><span>Android gets the APK directly. iPhone opens support access.</span></div>
              <div class="step"><div class="num">03</div><strong>Save locally</strong><span>Use URL fetch, format select, live progress, and gallery save.</span></div>
            </div>
          </div>
        </div>

        <div class="hero-art" aria-hidden="true">
          <div class="halo"></div>
          <div class="chip one">${shieldIcon()} Runtime verified</div>
          <div class="chip two">${bellIcon()} Push alerts</div>
          <div class="chip three">${downloadIcon()} Local save</div>
          <div class="phone">
            <div class="screen">
              <div class="notch"></div>
              <div class="app-preview">
                <div class="app-top">
                  <div class="mini-brand"><span class="mini-logo">${playIcon()}</span>${APP_NAME}</div>
                  <div class="online">ONLINE</div>
                </div>
                <div class="url-box">
                  <div class="line"></div>
                  <div class="line short"></div>
                </div>
                <div class="download-card">
                  <strong>Saving to gallery</strong>
                  <div class="progress"><div class="bar"></div></div>
                </div>
                <div class="queue">
                  <div class="queue-row">
                    <div class="queue-left">
                      <div class="queue-icon">${videoIcon()}</div>
                      <div class="queue-copy"><strong>Video ready</strong><span>MP4 - best quality</span></div>
                    </div>
                    ${checkIcon()}
                  </div>
                  <div class="queue-row">
                    <div class="queue-left">
                      <div class="queue-icon">${musicIcon()}</div>
                      <div class="queue-copy"><strong>Audio mode</strong><span>M4A - clean export</span></div>
                    </div>
                    ${downloadIcon()}
                  </div>
                  <div class="queue-row">
                    <div class="queue-left">
                      <div class="queue-icon">${historyIcon()}</div>
                      <div class="queue-copy"><strong>History synced</strong><span>Backend driven state</span></div>
                    </div>
                    ${socketIcon()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2>Built like a real downloader, not a demo.</h2>
          <p>Every important action is connected to the backend flow: metadata fetch, queue progress, local save, push updates, and admin controls.</p>
        </div>
        <div class="feature-grid">
          <div class="feature"><div class="feature-icon">${linkIcon()}</div><strong>Paste and fetch</strong><span>URL metadata comes from the server, so title, thumbnail, duration, and formats stay real.</span></div>
          <div class="feature"><div class="feature-icon">${downloadIcon()}</div><strong>Direct local save</strong><span>Downloads finish inside the user's phone storage instead of forcing a second app copy step.</span></div>
          <div class="feature"><div class="feature-icon">${socketIcon()}</div><strong>Live progress</strong><span>Socket updates drive the progress UI, reconnects, and running download state.</span></div>
          <div class="feature"><div class="feature-icon">${bellIcon()}</div><strong>Push notifications</strong><span>Download progress, completion, and admin broadcast notifications are ready for device delivery.</span></div>
          <div class="feature"><div class="feature-icon">${historyIcon()}</div><strong>Clean history</strong><span>Saved items, deleted files, and refresh recovery are handled from real persisted state.</span></div>
          <div class="feature"><div class="feature-icon">${shieldIcon()}</div><strong>Production path</strong><span>Backend, worker, storage, and device install flow are visible from one download page.</span></div>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2>Choose your build.</h2>
          <p>The main button is device-aware. These cards stay available for manual selection.</p>
        </div>
        <div class="build-row">
          <div class="build-card">
            <h3>Android APK</h3>
            <p>${apkReady ? `${apkSize} APK is available now. Tap download, install, paste URL, and save media to the phone.` : 'APK file is not available yet. Build the Android release APK first.'}</p>
            <a href="/download/android">${androidIcon()} Download Android</a>
          </div>
          <div class="build-card ios">
            <h3>iOS access</h3>
            <p>iPhone users can request the iOS build path through support while Android stays available as the primary install.</p>
            <a href="${SUPPORT_URL}">${appleIcon()} Request iOS</a>
          </div>
        </div>
      </section>

      <footer class="footer">
        <span>${APP_NAME} ${APP_VERSION} - real backend download platform</span>
        <span>Android APK route: /download/android</span>
      </footer>
    </div>
  </main>
</body>
</html>`;
}

function svg(pathData: string) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pathData}</svg>`;
}

function logoSvg() {
  return `
    <svg class="logo" viewBox="0 0 512 512" aria-hidden="true">
      <rect width="512" height="512" rx="116" fill="#090909"></rect>
      <path d="M95 150c0-39 32-71 71-71h180c39 0 71 32 71 71v212c0 39-32 71-71 71H166c-39 0-71-32-71-71V150Z" fill="#15110F"></path>
      <circle cx="256" cy="221" r="122" fill="#F04438"></circle>
      <path d="M219 153v136l108-68-108-68Z" fill="#fff"></path>
      <path d="M256 307l54 54h-31v50h-46v-50h-31l54-54Z" fill="#fff"></path>
    </svg>
  `;
}

function faviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="116" fill="#090909"/>
  <path d="M95 150c0-39 32-71 71-71h180c39 0 71 32 71 71v212c0 39-32 71-71 71H166c-39 0-71-32-71-71V150Z" fill="#15110F"/>
  <circle cx="256" cy="221" r="122" fill="#F04438"/>
  <path d="M219 153v136l108-68-108-68Z" fill="#FFFFFF"/>
  <path d="M256 307l54 54h-31v50h-46v-50h-31l54-54Z" fill="#FFFFFF"/>
</svg>`;
}

function androidIcon() {
  return svg('<path d="M7 8h10v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8Z"/><path d="M9 8 7.5 5.5"/><path d="M15 8l1.5-2.5"/><path d="M9 12h.01"/><path d="M15 12h.01"/>');
}

function appleIcon() {
  return svg('<path d="M15.5 4.4c.8-.9 1.3-2 1.2-3.1-1.1.1-2.3.7-3.1 1.6-.7.8-1.3 1.9-1.2 3 .1 0 1.8-.2 3.1-1.5Z"/><path d="M19.5 17.2c-.5 1.1-.8 1.6-1.5 2.6-1 .1-1.5-.6-2.8-.6-1.2 0-1.7.6-2.8.6-1.1 0-1.9-1-2.8-2.4-1.8-2.7-3.2-7.7-1.3-10.2.9-1.3 2.3-2 3.8-2 1.2 0 2.3.7 3 .7.8 0 2.1-.8 3.6-.7.6 0 2.4.2 3.6 1.9-3.1 1.8-2.6 6.1.2 7.2-.4 1.2-.8 2.1-1 2.9Z"/>');
}

function sparkIcon() {
  return svg('<path d="M12 2v5"/><path d="M12 17v5"/><path d="m4.2 4.2 3.5 3.5"/><path d="m16.3 16.3 3.5 3.5"/><path d="M2 12h5"/><path d="M17 12h5"/><path d="m4.2 19.8 3.5-3.5"/><path d="m16.3 7.7 3.5-3.5"/>');
}

function shieldIcon() {
  return svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>');
}

function bellIcon() {
  return svg('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 7h18s-3 0-3-7"/><path d="M10 19a2 2 0 0 0 4 0"/>');
}

function downloadIcon() {
  return svg('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>');
}

function playIcon() {
  return svg('<path d="M8 5v14l11-7Z"/>');
}

function videoIcon() {
  return svg('<path d="m16 13 5 3V8l-5 3"/><rect x="3" y="6" width="13" height="12" rx="2"/>');
}

function musicIcon() {
  return svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>');
}

function checkIcon() {
  return svg('<path d="M20 6 9 17l-5-5"/>');
}

function historyIcon() {
  return svg('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/><path d="M12 7v5l3 2"/>');
}

function socketIcon() {
  return svg('<path d="M6 8a6 6 0 0 1 12 0"/><path d="M9 11a3 3 0 0 1 6 0"/><path d="M12 14h.01"/><path d="M4 20h16"/>');
}

function linkIcon() {
  return svg('<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/>');
}

function supportIcon() {
  return svg('<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M8 9h8"/><path d="M8 13h5"/>');
}

function sendAndroidApk(res: Response) {
  const apkPath = getAndroidApkPath();
  if (!existsSync(apkPath)) {
    res.status(404).type('text').send('Android APK is not built yet.');
    return;
  }

  res.download(apkPath, `ClipVault-${APP_VERSION}.apk`);
}

router.get('/', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.type('html').send(renderLandingPage(detectPlatform(req)));
});

router.get('/favicon.svg', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
  res.type('image/svg+xml').send(faviconSvg());
});

router.get('/apple-touch-icon.svg', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
  res.type('image/svg+xml').send(faviconSvg());
});

router.get('/favicon.ico', (_req, res) => {
  res.redirect(302, '/favicon.svg');
});

router.get('/site.webmanifest', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=604800');
  res.type('application/manifest+json').send({
    name: APP_NAME,
    short_name: APP_NAME,
    start_url: '/',
    display: 'standalone',
    background_color: '#090909',
    theme_color: '#090909',
    icons: [
      {
        src: '/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
    ],
  });
});

router.get('/download', (req, res) => {
  if (detectPlatform(req) === 'ios') {
    res.redirect('/download/ios');
    return;
  }

  sendAndroidApk(res);
});

router.get('/download/android', (_req, res) => {
  sendAndroidApk(res);
});

router.get('/download/ios', (_req, res) => {
  res.redirect(SUPPORT_URL);
});

export default router;
