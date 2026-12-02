import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateStudyKitFromText } from './server/geminiService.ts';
import { validateStudyInput } from './src/utils/textMetrics.ts';
import type { DepthOption, GenerateStudyKitRequest, StyleOption } from './src/types/study.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_DEPTHS = new Set<DepthOption>(['concise', 'balanced', 'comprehensive']);
const VALID_STYLES = new Set<StyleOption>([
  'exam-prep',
  'beginner-friendly',
  'academic',
  'bullet-first',
]);

function formatGeminiErrorMessage(rawMessage: string): string {
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return 'Your Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.';
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return 'Rate limit reached on the Gemini API. Please wait a moment and try again.';
  }
  if (
    rawMessage.includes('503') ||
    rawMessage.includes('UNAVAILABLE') ||
    rawMessage.includes('high demand')
  ) {
    return 'The AI service is experiencing temporary high demand. Please wait a few seconds and try again.';
  }
  return rawMessage || 'Unexpected generation failure.';
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/generate', async (req, res) => {
    const body = req.body as Partial<GenerateStudyKitRequest> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }

    const title = typeof body.title === 'string' ? body.title : '';
    const sourceText = typeof body.sourceText === 'string' ? body.sourceText : '';
    const mode = body.mode === 'topic-only' ? 'topic-only' : 'source-grounded';
    const depth: DepthOption =
      typeof body.depth === 'string' && VALID_DEPTHS.has(body.depth as DepthOption)
        ? (body.depth as DepthOption)
        : 'balanced';
    const style: StyleOption =
      typeof body.style === 'string' && VALID_STYLES.has(body.style as StyleOption)
        ? (body.style as StyleOption)
        : 'exam-prep';
    const customRefinement =
      typeof body.customRefinement === 'string' ? body.customRefinement.slice(0, 400) : '';

    const validation = validateStudyInput(title, sourceText, mode);
    if (!validation.valid) {
      res.status(400).json({ error: validation.reason });
      return;
    }

    // Stream periodic JSON-safe leading whitespace so reverse proxies / Cloud Run
    // do not drop long-running Gemini generation requests for inactivity.
    res.status(200);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const keepAliveTimer = setInterval(() => {
      if (!res.writableEnded) {
        res.write(' ');
      }
    }, 4000);

    const cleanupTimer = () => {
      clearInterval(keepAliveTimer);
    };
    req.on('close', cleanupTimer);

    try {
      const result = await generateStudyKitFromText({
        title,
        sourceText,
        depth,
        style,
        mode,
        customRefinement,
      });

      cleanupTimer();
      if (!res.writableEnded) {
        res.end(JSON.stringify(result));
      }
    } catch (error) {
      cleanupTimer();
      const rawMessage = error instanceof Error ? error.message : 'Unexpected generation failure.';
      const friendlyError = formatGeminiErrorMessage(rawMessage);
      if (!res.writableEnded) {
        res.end(JSON.stringify({ error: friendlyError }));
      }
    }
  });

  // Ensure /api/* errors (e.g. malformed JSON body) always return JSON rather than HTML
  app.use('/api', (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = err instanceof Error ? err.message : 'API request failed.';
    res.status(400).json({ error: message });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const shouldServeProd =
    process.env.NODE_ENV === 'production' && fs.existsSync(path.join(distDir, 'index.html'));

  if (shouldServeProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`NoteCraft AI server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NoteCraft AI server:', err);
  process.exit(1);
});
