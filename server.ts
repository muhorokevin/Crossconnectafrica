import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleCamera } from './api/_camera/core.js';
import { handleShop } from './api/_shop/core.js';
import { localFiles } from './api/_camera/memory.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Local settings, if there is a .env file
try { process.loadEnvFile(); } catch { /* none */ }

// Disposable camera. On Vercel this is api/camera.ts; here it runs on Express. Without Supabase
// keys, photos are kept in memory so it can be tried on this computer.
if (process.env.NODE_ENV !== 'production' && !process.env.SUPABASE_URL) {
  process.env.CAMERA_LOCAL = '1';
  process.env.CAMERA_HOST_PASSWORD ||= 'local-test-only';
  app.get('/api/camera-local/:code/:file', (req, res) => {
    const file = localFiles.get(`${req.params.code}/${req.params.file}`);
    if (file) res.type('jpg').send(Buffer.from(file)); else res.sendStatus(404);
  });
}
for (const [path, handle] of [['/api/camera', handleCamera], ['/api/shop', handleShop]] as const) app.all(path, express.raw({ type: () => true, limit: '5mb' }), async (req, res) => {
  const hasBody = Buffer.isBuffer(req.body) && req.body.length > 0;
  const out = await handle(new Request(`http://localhost${req.originalUrl}`, {
    method: req.method, headers: req.headers as any, body: hasBody ? req.body : undefined
  }));
  res.status(out.status);
  out.headers.forEach((v, k) => res.setHeader(k, v));
  res.send(Buffer.from(await out.arrayBuffer()));
});

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'cross-connect-africa-server' });
});

// Setup Vite middleware in dev or static serving in prod
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(Number(PORT), () => {
    console.log(`[Server] Cross Connect Africa running on port ${PORT} (Prod: ${isProd})`);
  });
}

startServer();
