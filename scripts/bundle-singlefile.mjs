import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const tmpDir = path.join(rootDir, '.singlefile-tmp');

console.log('Building single-file bundle...');
execSync('npx vite build --config vite.singlefile.config.ts', {
  cwd: rootDir,
  stdio: 'inherit',
});

let html = fs.readFileSync(path.join(tmpDir, 'index.html'), 'utf8');

// Inline CSS files as <style>
let cssInlinedCount = 0;
html = html.replace(
  /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["'](\.\/[^"']+\.css)["'][^>]*>/gi,
  (_match, href) => {
    const cssPath = path.join(tmpDir, href.replace(/^\.\//, ''));
    if (!fs.existsSync(cssPath)) return _match;
    const css = fs
      .readFileSync(cssPath, 'utf8')
      .replace(/\/\*\$vite\$:\d+\*\//g, '')
      .replace(/<\/style/gi, '<\\/style');
    cssInlinedCount += 1;
    return `<style>${css}</style>`;
  }
);

// Extract and remove external script tag, inline as classic <script> at end of <body>
let inlinedJs = '';
html = html.replace(
  /<script\b[^>]*src=["'](\.\/[^"']+\.js)["'][^>]*><\/script>/gi,
  (_match, src) => {
    const jsPath = path.join(tmpDir, src.replace(/^\.\//, ''));
    if (!fs.existsSync(jsPath)) return _match;
    inlinedJs += fs.readFileSync(jsPath, 'utf8');
    return '';
  }
);

if (cssInlinedCount === 0) {
  throw new Error('No stylesheet was inlined into Musicall.html');
}
if (!inlinedJs.trim()) {
  throw new Error('No JavaScript bundle was inlined into Musicall.html');
}

// Validate JavaScript syntax before writing output
try {
  new vm.Script(inlinedJs, { filename: 'Musicall.inline.js' });
} catch (err) {
  throw new Error(`Inlined JavaScript failed syntax check: ${err.message}`);
}

// Inline local icons as base64 data URIs so there are zero missing asset requests
const svgIconPath = path.join(rootDir, 'public', 'icon.svg');
if (fs.existsSync(svgIconPath)) {
  const svgB64 = fs.readFileSync(svgIconPath).toString('base64');
  html = html.replace(
    /href=["'](?:\.\/|\/)icon\.svg["']/gi,
    () => `href="data:image/svg+xml;base64,${svgB64}"`
  );
}

const touchIconPath = path.join(rootDir, 'public', 'apple-touch-icon.png');
if (fs.existsSync(touchIconPath)) {
  const pngB64 = fs.readFileSync(touchIconPath).toString('base64');
  html = html.replace(
    /href=["'](?:\.\/|\/)apple-touch-icon\.png["']/gi,
    () => `href="data:image/png;base64,${pngB64}"`
  );
}

// Remove external manifest, modulepreload, and remote Google Fonts requests so the file is 100% offline-safe
html = html.replace(/<link\b[^>]*rel=["']manifest["'][^>]*>\s*/gi, '');
html = html.replace(/<link\b[^>]*rel=["']modulepreload["'][^>]*>\s*/gi, '');
html = html.replace(/<link\b[^>]*href=["']https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"']*["'][^>]*>\s*/gi, '');

// Escape closing script tags inside JS and place right before </body> so DOM is ready
const safeJs = inlinedJs.replace(/<\/script/gi, '<\\/script');
html = html.replace(/<\/body>/i, () => `    <script>${safeJs}</script>\n  </body>`);

// Write single self-contained HTML file to root, public/, and dist/ (if built) for direct download
const rootOutput = path.join(rootDir, 'Musicall.html');
const publicOutput = path.join(rootDir, 'public', 'Musicall.html');
const distDir = path.join(rootDir, 'dist');
fs.writeFileSync(rootOutput, html, 'utf8');
fs.writeFileSync(publicOutput, html, 'utf8');
if (fs.existsSync(distDir)) {
  fs.writeFileSync(path.join(distDir, 'Musicall.html'), html, 'utf8');
}

// Clean up temp build folder
fs.rmSync(tmpDir, { recursive: true, force: true });

const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Created single self-contained HTML file: Musicall.html (${sizeKb} KB)`);
