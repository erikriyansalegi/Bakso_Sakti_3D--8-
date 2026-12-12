import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = dirname(fileURLToPath(import.meta.url));
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.srt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function parseArgs(argv) {
  const args = { start: 0, end: 728.49, fps: 30, output: 'Bakso_Sakti_3D_1080p.mp4' };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (!key.startsWith('--')) continue;
    const name = key.slice(2);
    const value = argv[i + 1];
    if (value == null || value.startsWith('--')) throw new Error(`Nilai untuk --${name} belum diberikan`);
    if (name === 'start' || name === 'end' || name === 'fps') args[name] = Number(value);
    else if (name === 'output') args.output = value;
    else throw new Error(`Argumen tidak dikenal: --${name}`);
    i++;
  }
  if (!Number.isFinite(args.start) || !Number.isFinite(args.end) || !Number.isFinite(args.fps)) {
    throw new Error('--start, --end, dan --fps harus berupa angka');
  }
  if (args.start < 0 || args.end <= args.start || args.fps <= 0) {
    throw new Error('Rentang waktu atau fps tidak valid');
  }
  return args;
}

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const requested = pathname === '/' ? 'index.html' : pathname.slice(1);
      const file = resolve(ROOT, requested);
      if (file !== ROOT && !file.startsWith(ROOT + sep)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      const info = await stat(file);
      if (!info.isFile()) throw new Error('Not found');
      res.writeHead(200, {
        'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      const stream = await import('node:fs').then(({ createReadStream }) => createReadStream(file));
      stream.on('error', () => res.destroy());
      stream.pipe(res);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
  return new Promise((resolveServer, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolveServer({ server, url: `http://127.0.0.1:${address.port}` });
    });
  });
}

function runFFmpeg(args) {
  return new Promise((resolveRun, reject) => {
    const child = spawn('ffmpeg', args, { stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolveRun() : reject(new Error(`FFmpeg keluar dengan kode ${code}`)));
  });
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const output = resolve(ROOT, options.output);
  await mkdir(dirname(output), { recursive: true });
  const temp = await mkdtemp(join(tmpdir(), 'bakso-render-'));
  let browser;
  let server;
  try {
    const started = await startServer();
    server = started.server;
    browser = await chromium.launch({
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--disable-dev-shm-usage'
      ]
    });
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1
    });
    const page = await context.newPage();
    page.on('pageerror', error => console.error('[browser]', error.message));
    await page.goto(`${started.url}/index.html?q=mid&render=1`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForSelector('#load.ready', { timeout: 180000 });
    await page.evaluate(() => {
      for (const id of ['load', 'ui', 'sub', 'dbg', 'err']) {
        const element = document.getElementById(id);
        if (element) element.style.display = 'none';
      }
    });

    const frameCount = Math.ceil((options.end - options.start) * options.fps);
    for (let frame = 0; frame < frameCount; frame++) {
      const time = options.start + frame / options.fps;
      await page.evaluate(async t => {
        const main = await import('./js/main.js');
        main.renderAt(t);
      }, time);
      const path = join(temp, `frame_${String(frame).padStart(8, '0')}.png`);
      await page.screenshot({ path, type: 'png', animations: 'disabled' });
      if ((frame + 1) % 100 === 0 || frame + 1 === frameCount) {
        console.log(`Frame ${frame + 1}/${frameCount} (${time.toFixed(3)} s)`);
      }
    }

    await runFFmpeg([
      '-y',
      '-framerate', String(options.fps),
      '-start_number', '0',
      '-i', join(temp, 'frame_%08d.png'),
      '-frames:v', String(frameCount),
      '-an',
      '-c:v', 'libx264',
      '-crf', '15',
      '-preset', 'fast',
      '-profile:v', 'high',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      output
    ]);
    console.log(`Render selesai: ${output}`);
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise(resolveClose => server.close(resolveClose));
    await rm(temp, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
