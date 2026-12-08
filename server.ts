import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

const DEFAULT_ENGINE_URL = 'https://api.178-219-159-144.sslip.io';
const DEFAULT_PUBLIC_API_KEY = 'eng_b187f32f8d72057c4524a567ab30281f732e36bc76d4306b';

const ALLOWED_ENGINE_PREFIXES = ['/rest/v1/', '/auth/', '/functions/v1/'];

function resolveEngineOrigin(): string {
  const raw = (process.env.DEV_ENGINE_URL || DEFAULT_ENGINE_URL).trim().replace(/\/+$/, '');
  const parsed = new URL(raw);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Invalid DEV_ENGINE_URL protocol');
  }
  return parsed.origin;
}

function getEngineApiKey(): string {
  return (process.env.DEV_ENGINE_API_KEY || DEFAULT_PUBLIC_API_KEY).trim();
}

async function startServer() {
  const app = express();
  const PORT = 3000;
  const engineOrigin = resolveEngineOrigin();

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/engine-status', (_req, res) => {
    res.json({
      connected: true,
      engineUrl: engineOrigin,
      hasCustomKey: Boolean(process.env.DEV_ENGINE_API_KEY?.trim()),
    });
  });

  app.all('/api/engine/*', async (req, res) => {
    const rawSubpath = req.originalUrl.replace(/^\/api\/engine/, '');
    const [pathOnly, queryPart] = rawSubpath.split('?');
    let decodedPath = '';
    try {
      decodedPath = decodeURIComponent(pathOnly || '');
    } catch {
      res.status(400).json({ error: 'Некорректный URL пути' });
      return;
    }

    if (
      !decodedPath ||
      decodedPath.includes('..') ||
      decodedPath.includes('\\') ||
      !ALLOWED_ENGINE_PREFIXES.some((prefix) => decodedPath.startsWith(prefix))
    ) {
      res.status(400).json({ error: 'Недопустимый путь Dev Engine API' });
      return;
    }

    const upstreamUrl = new URL(pathOnly + (queryPart ? `?${queryPart}` : ''), engineOrigin);
    if (
      upstreamUrl.origin !== engineOrigin ||
      !ALLOWED_ENGINE_PREFIXES.some((prefix) => upstreamUrl.pathname.startsWith(prefix))
    ) {
      res.status(400).json({ error: 'Недопустимый адрес назначения' });
      return;
    }

    const forwardHeaders: Record<string, string> = {
      apikey: getEngineApiKey(),
    };

    const authHeader = req.header('authorization');
    if (authHeader) {
      forwardHeaders.Authorization = authHeader;
    }

    const preferHeader = req.header('prefer');
    if (preferHeader) {
      forwardHeaders.Prefer = preferHeader;
    }

    const idempotencyHeader = req.header('idempotency-key');
    if (idempotencyHeader) {
      forwardHeaders['Idempotency-Key'] = idempotencyHeader;
    }

    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    if (hasBody) {
      forwardHeaders['Content-Type'] = 'application/json';
    }

    try {
      const upstreamRes = await fetch(upstreamUrl.toString(), {
        method: req.method,
        headers: forwardHeaders,
        body: hasBody && req.body !== undefined ? JSON.stringify(req.body) : undefined,
      });

      const contentType = upstreamRes.headers.get('content-type');
      const totalCount = upstreamRes.headers.get('x-total-count');
      const contentRange = upstreamRes.headers.get('content-range');

      if (contentType) res.setHeader('Content-Type', contentType);
      if (totalCount) res.setHeader('X-Total-Count', totalCount);
      if (contentRange) res.setHeader('Content-Range', contentRange);

      if (upstreamRes.status === 204) {
        res.status(204).end();
        return;
      }

      const bodyText = await upstreamRes.text();
      res.status(upstreamRes.status).send(bodyText);
    } catch (err) {
      res.status(502).json({
        error:
          err instanceof Error
            ? `Ошибка связи с Dev Engine: ${err.message}`
            : 'Ошибка связи с Dev Engine',
      });
    }
  });

  const isDev = process.env.VITE_DEV === 'true' && process.env.NODE_ENV !== 'production';
  if (isDev) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
