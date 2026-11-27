/**
 * Chrome Extension Build Script
 *
 * Builds all three parts of the extension:
 * 1. Popup (React app via Vite)
 * 2. Background service worker (TypeScript -> ESM via esbuild)
 * 3. Content script (TypeScript -> IIFE via esbuild)
 * 4. Manifest (with configured APP_URL and API_URL origins)
 *
 * Run: node build.mjs
 */

import { execSync } from 'child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { build as esbuild } from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(__dirname, 'dist');
const zipFile = resolve(__dirname, 'extension.zip');

/** Load key=value pairs from extension/.env if present */
function loadDotEnv(filePath) {
  const loaded = {};
  if (!existsSync(filePath)) return loaded;
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    loaded[key] = val;
  }
  return loaded;
}

const dotEnv = loadDotEnv(resolve(__dirname, '.env'));
const appName = (process.env.VITE_APP_NAME || dotEnv.VITE_APP_NAME || 'PitchPilot').trim();
const appUrl = (process.env.VITE_APP_URL || dotEnv.VITE_APP_URL || 'http://localhost:5173').trim().replace(/\/+$/, '');
const apiUrl = (process.env.VITE_API_URL || dotEnv.VITE_API_URL || 'http://localhost:5000').trim().replace(/\/+$/, '');

console.log(`🔨 Building ${appName} Chrome Extension...`);
console.log(`   APP_URL: ${appUrl}`);
console.log(`   API_URL: ${apiUrl}\n`);

// Clean previous build artifacts
if (existsSync(distDir)) {
  rmSync(distDir, { recursive: true, force: true });
}
if (existsSync(zipFile)) {
  rmSync(zipFile, { force: true });
}

const buildEnv = {
  ...process.env,
  VITE_APP_NAME: appName,
  VITE_APP_URL: appUrl,
  VITE_API_URL: apiUrl,
};

// Step 1: Build popup via Vite
console.log('📦 [1/4] Building popup (React)...');
execSync('npx vite build', { cwd: __dirname, stdio: 'inherit', env: buildEnv });

// Step 2 & 3: Build background service worker & content script via esbuild JS API
const esbuildDefines = {
  __EXT_APP_NAME__: JSON.stringify(appName),
  __EXT_APP_URL__: JSON.stringify(appUrl),
  __EXT_API_URL__: JSON.stringify(apiUrl),
};

console.log('\n📦 [2/4] Building background service worker...');
await esbuild({
  entryPoints: [resolve(__dirname, 'src/background/service-worker.ts')],
  bundle: true,
  format: 'esm',
  target: 'esnext',
  define: esbuildDefines,
  outfile: resolve(distDir, 'background.js'),
});

console.log('\n📦 [3/4] Building content script...');
await esbuild({
  entryPoints: [resolve(__dirname, 'src/content/content-script.ts')],
  bundle: true,
  format: 'iife',
  target: 'esnext',
  define: esbuildDefines,
  outfile: resolve(distDir, 'content.js'),
});

// Step 4: Generate manifest and copy icons
console.log('\n📦 [4/4] Generating manifest and copying icons...');
const publicDir = resolve(__dirname, 'public');
const manifestPath = resolve(publicDir, 'manifest.json');

if (existsSync(manifestPath)) {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.name = `${appName} — Email Extractor`;
  manifest.action = {
    ...(manifest.action || {}),
    default_title: appName,
  };

  const toOriginPattern = (urlStr) => {
    try {
      return `${new URL(urlStr).origin}/*`;
    } catch {
      return null;
    }
  };

  const toHostExcludePattern = (urlStr) => {
    try {
      return `*://${new URL(urlStr).hostname}/*`;
    } catch {
      return null;
    }
  };

  const hostPermissions = new Set(manifest.host_permissions || []);
  for (const originPattern of [toOriginPattern(apiUrl), toOriginPattern(appUrl), 'http://localhost:5000/*', 'http://localhost:5173/*']) {
    if (originPattern) hostPermissions.add(originPattern);
  }
  manifest.host_permissions = Array.from(hostPermissions);

  if (Array.isArray(manifest.content_scripts) && manifest.content_scripts[0]) {
    const excludes = new Set(manifest.content_scripts[0].exclude_matches || []);
    for (const pattern of [toHostExcludePattern(appUrl), toHostExcludePattern(apiUrl)]) {
      if (pattern) excludes.add(pattern);
    }
    manifest.content_scripts[0].exclude_matches = Array.from(excludes);
  }

  writeFileSync(resolve(distDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
}

if (existsSync(resolve(publicDir, 'logo.png'))) {
  cpSync(resolve(publicDir, 'logo.png'), resolve(distDir, 'logo.png'));
}

const iconsDir = resolve(publicDir, 'icons');
const distIconsDir = resolve(distDir, 'icons');
if (existsSync(iconsDir)) {
  if (!existsSync(distIconsDir)) mkdirSync(distIconsDir, { recursive: true });
  cpSync(iconsDir, distIconsDir, { recursive: true });
}

// Step 5: Package extension archive
console.log('\n📦 [5/5] Packaging extension archive...');
try {
  if (process.platform === 'win32') {
    execSync(
      `powershell -NoProfile -Command "Compress-Archive -Path '${distDir}\\*' -DestinationPath '${zipFile}' -Force"`,
      { cwd: __dirname, stdio: 'ignore' }
    );
  } else {
    execSync('zip -r ../extension.zip *', { cwd: distDir, stdio: 'ignore' });
  }
  console.log(`✅ Package created: ${zipFile}`);
} catch {
  console.log('⚠️ Failed to create ZIP package. You can zip the dist/ folder manually.');
}

console.log('\n✅ Extension built successfully!');
console.log(`📂 Output: ${distDir}`);
console.log('\n📋 To load in Chrome:');
console.log('   1. Open chrome://extensions');
console.log('   2. Enable "Developer mode"');
console.log('   3. Click "Load unpacked"');
console.log(`   4. Select: ${distDir}`);
