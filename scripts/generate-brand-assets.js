const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const BRAND_NAVY = '#142543';
const BRAND_AMBER = '#F79D13';

const ORBIT_CX = 228;
const ORBIT_CY = 216;
const ORBIT_RX = 188;
const ORBIT_RY = 62;
const ORBIT_TILT_RAD = (-13 * Math.PI) / 180;
const THETA_START = (226 * Math.PI) / 180;
const THETA_END = (-28 * Math.PI) / 180;

function getOrbitPoint(u) {
  const theta = THETA_START + (THETA_END - THETA_START) * u;
  const cosT = Math.cos(ORBIT_TILT_RAD);
  const sinT = Math.sin(ORBIT_TILT_RAD);
  const ex = ORBIT_RX * Math.cos(theta);
  const ey = ORBIT_RY * Math.sin(theta);
  const x = ORBIT_CX + ex * cosT - ey * sinT;
  const y = ORBIT_CY + ex * sinT + ey * cosT;
  const dex = -ORBIT_RX * Math.sin(theta);
  const dey = ORBIT_RY * Math.cos(theta);
  const tx = dex * cosT - dey * sinT;
  const ty = dex * sinT + dey * cosT;
  const tLen = Math.hypot(tx, ty) || 1;
  return { x, y, nx: ty / tLen, ny: -tx / tLen };
}

function buildCrescentFillPath(uStart, uEnd, steps, maxHalfWidth) {
  const outer = [];
  const inner = [];
  for (let i = 0; i <= steps; i++) {
    const u = uStart + (uEnd - uStart) * (i / steps);
    const { x, y, nx, ny } = getOrbitPoint(u);
    const w = maxHalfWidth * Math.pow(Math.sin(Math.PI * u), 0.55);
    outer.push({ x: x + nx * w, y: y + ny * w });
    inner.push({ x: x - nx * w, y: y - ny * w });
  }
  const parts = [`M ${outer[0].x.toFixed(1)} ${outer[0].y.toFixed(1)}`];
  for (let i = 1; i < outer.length; i++) {
    parts.push(`L ${outer[i].x.toFixed(1)} ${outer[i].y.toFixed(1)}`);
  }
  for (let i = inner.length - 1; i >= 0; i--) {
    parts.push(`L ${inner[i].x.toFixed(1)} ${inner[i].y.toFixed(1)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

const RING_BACK_LEFT = buildCrescentFillPath(0, 0.16, 10, 13.5);
const RING_BACK_RIGHT = buildCrescentFillPath(0.86, 1, 10, 13.5);
const RING_FRONT = buildCrescentFillPath(0.14, 0.88, 42, 13.5);
const RING_FRONT_GAP = buildCrescentFillPath(0.22, 0.82, 34, 13.5);

function buildLogoSvg({ navyColor, amberColor, gapColor, monochrome = false }) {
  const bodyColor = monochrome ? '#FFFFFF' : navyColor;
  const accentColor = monochrome ? '#FFFFFF' : amberColor;
  const cutoutColor = monochrome ? 'none' : gapColor;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-15 -15 580 385" width="580" height="385">
  <path d="${RING_BACK_LEFT}" fill="${accentColor}" />
  <path d="${RING_BACK_RIGHT}" fill="${accentColor}" />
  <g transform="translate(239, 194) rotate(-11)">
    <path d="M -46 -86 L -46 -124 Q -46 -144 -26 -144 L 26 -144 Q 46 -144 46 -124 L 46 -86" stroke="${bodyColor}" stroke-width="22" fill="none" />
    <rect x="-106" y="-88" width="212" height="178" rx="28" fill="${bodyColor}" />
    ${!monochrome ? `<path d="M -66 -48 L -66 52" stroke="${cutoutColor}" stroke-width="11" stroke-linecap="round" />` : ''}
    <circle cx="-56" cy="98" r="18" fill="${bodyColor}" />
    <circle cx="56" cy="98" r="18" fill="${bodyColor}" />
    ${!monochrome ? `<path d="M -34 -2 L -6 26 L 54 -24" stroke="${cutoutColor}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" fill="none" />` : ''}
  </g>
  ${!monochrome ? `<path d="${RING_FRONT_GAP}" fill="${cutoutColor}" stroke="${cutoutColor}" stroke-width="10" stroke-linejoin="round" />` : ''}
  <path d="${RING_FRONT}" fill="${accentColor}" />
  <g transform="translate(458, 86) rotate(-34) scale(1.106)">
    <path d="M 62 0 C 62 -7 44 -11 16 -11 L -18 -62 L -36 -62 L -16 -10 L -42 -7 L -56 -28 L -66 -28 L -58 0 L -66 28 L -56 28 L -42 7 L -16 10 L -36 62 L -18 62 L 16 11 C 44 11 62 7 62 0 Z" fill="${accentColor}" />
  </g>
</svg>`;
}

async function renderCenteredPng({ svg, canvasSize, iconWidth, background, outputPath }) {
  const iconHeight = Math.round((iconWidth * 385) / 580);
  const iconBuf = await sharp(Buffer.from(svg))
    .resize(iconWidth, iconHeight, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background,
    },
  })
    .composite([{ input: iconBuf, gravity: 'center' }])
    .png()
    .toFile(outputPath);

  console.log('Generated:', outputPath);
}

async function main() {
  const assetsDir = path.resolve(__dirname, '..', 'assets');
  const colorSvg = buildLogoSvg({
    navyColor: BRAND_NAVY,
    amberColor: BRAND_AMBER,
    gapColor: '#FFFFFF',
  });
  const splashSvg = buildLogoSvg({
    navyColor: BRAND_NAVY,
    amberColor: BRAND_AMBER,
    gapColor: '#FFFFFF',
  });
  const notifSvg = buildLogoSvg({
    navyColor: '#FFFFFF',
    amberColor: '#FFFFFF',
    gapColor: '#FFFFFF',
    monochrome: true,
  });

  // 1. assets/icon.png (1024x1024, white bg, ~16% margin -> 700px icon)
  await renderCenteredPng({
    svg: colorSvg,
    canvasSize: 1024,
    iconWidth: 700,
    background: { r: 255, g: 255, b: 255, alpha: 1 },
    outputPath: path.join(assetsDir, 'icon.png'),
  });

  // 2. assets/adaptive-icon.png (1024x1024, transparent bg, ~66% safe zone -> 640px icon)
  await renderCenteredPng({
    svg: colorSvg,
    canvasSize: 1024,
    iconWidth: 640,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
    outputPath: path.join(assetsDir, 'adaptive-icon.png'),
  });

  // 3. assets/splash-icon.png (580x385 transparent centered)
  await sharp(Buffer.from(splashSvg))
    .resize(580, 385)
    .png()
    .toFile(path.join(assetsDir, 'splash-icon.png'));
  console.log('Generated:', path.join(assetsDir, 'splash-icon.png'));

  // 4. assets/favicon.png (48x48 transparent)
  await renderCenteredPng({
    svg: colorSvg,
    canvasSize: 48,
    iconWidth: 42,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
    outputPath: path.join(assetsDir, 'favicon.png'),
  });

  // 5. assets/notification-icon.png (96x96 monochrome white on transparent)
  await renderCenteredPng({
    svg: notifSvg,
    canvasSize: 96,
    iconWidth: 80,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
    outputPath: path.join(assetsDir, 'notification-icon.png'),
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
