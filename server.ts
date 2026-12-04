import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import http from 'node:http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import authRoutes from './server/routes/auth';
import categoriesRoutes from './server/routes/categories';
import habitsRoutes from './server/routes/habits';
import logsRoutes from './server/routes/logs';
import adminRoutes from './server/routes/admin';
import { initDatabase } from './server/db/index';
import {
  generateCoachChatReply,
  generateEncouragement,
  generateHabitSuggestions,
  generateMomentumForecast,
  resolveGeminiApiKey,
  type CoachChatRequestBody,
  type EncouragementRequestBody,
  type ForecastRequestBody,
  type HabitSuggestionsRequestBody,
} from './server/services/aiEngine';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  await initDatabase();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Rutas RESTful de Sprint 2
  app.use('/api/auth', authRoutes);
  app.use('/api/categories', categoriesRoutes);
  app.use('/api/habits', habitsRoutes);
  app.use('/api/logs', logsRoutes);
  app.use('/api/admin', adminRoutes);

  // Visor interactivo Swagger UI para documentación OpenAPI (Sprint 2)
  app.get('/api/docs', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>API Impulso Diario - Documentación Swagger UI</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <style>
    body { margin: 0; padding: 0; background: #fafafa; }
    .topbar { display: none; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-standalone-preset.js"></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: '/api/docs/openapi.yaml',
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset
        ],
        layout: "BaseLayout"
      });
    };
  </script>
</body>
</html>`);
  });

  // Endpoint de especificación OpenAPI en YAML
  app.get('/api/docs/openapi.yaml', (_req: Request, res: Response) => {
    const openapiPath = path.resolve(__dirname, 'server/docs/openapi.yaml');
    if (fs.existsSync(openapiPath)) {
      res.setHeader('Content-Type', 'text/yaml; charset=utf-8');
      res.sendFile(openapiPath);
    } else {
      res.status(404).json({ error: 'Especificación OpenAPI no encontrada.' });
    }
  });

  // Estado de conexión IA (Gemini Live vs Motor Inteligente Contextual)
  app.get('/api/coach/status', (req: Request, res: Response) => {
    const activeKey = resolveGeminiApiKey(req.headers['x-gemini-api-key']);
    res.json({
      connected: true,
      mode: activeKey ? 'gemini' : 'local-smart',
      hasGeminiKey: Boolean(activeKey),
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    });
  });

  // Asistente conversacional interactivo Coach IA
  app.post('/api/coach/chat', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as CoachChatRequestBody;
      if (!body.message || typeof body.message !== 'string' || !body.message.trim()) {
        res.status(400).json({ error: 'Escribe una consulta para el Coach IA.' });
        return;
      }
      const result = await generateCoachChatReply(body, req.headers['x-gemini-api-key']);
      res.json(result);
    } catch (err) {
      console.error('Coach chat error:', err);
      res.status(500).json({ error: 'No se pudo generar una respuesta del Coach IA en este momento.' });
    }
  });

  app.post('/api/forecast/momentum', async (req: Request, res: Response) => {
    const body = (req.body || {}) as ForecastRequestBody;
    const weekdayHistory = Array.isArray(body.weekdayHistory) ? body.weekdayHistory : [];
    const habits = Array.isArray(body.habits) ? body.habits : [];

    if (weekdayHistory.length !== 7) {
      res.status(400).json({
        error: 'Se requiere el historial de los 7 días de la semana (Lun-Dom) para generar el pronóstico.',
      });
      return;
    }

    if (habits.length === 0) {
      res.status(400).json({
        error: 'Necesitas al menos un hábito activo para generar predicciones de horarios óptimos.',
      });
      return;
    }

    try {
      const result = await generateMomentumForecast(body, req.headers['x-gemini-api-key']);
      res.json(result);
    } catch (err) {
      console.error('Forecast error:', err);
      res.status(500).json({ error: 'No se pudo generar el pronóstico de impulso.' });
    }
  });

  app.post('/api/coach/encouragement', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as EncouragementRequestBody;
      const result = await generateEncouragement(body, req.headers['x-gemini-api-key']);
      res.json(result);
    } catch (err) {
      console.error('Encouragement error:', err);
      res.status(500).json({ error: 'No se pudo generar el mensaje de ánimo.' });
    }
  });

  app.post('/api/habits/suggestions', async (req: Request, res: Response) => {
    const body = (req.body || {}) as HabitSuggestionsRequestBody;
    const rawCategories = Array.isArray(body.categories) ? body.categories : [];
    if (rawCategories.length === 0) {
      res.status(400).json({
        error: 'Se requiere al menos una categoría existente para generar recomendaciones.',
      });
      return;
    }

    try {
      const result = await generateHabitSuggestions(body, req.headers['x-gemini-api-key']);
      res.json(result);
    } catch (err) {
      console.error('Habit suggestions error:', err);
      res.status(500).json({ error: 'No se pudieron generar sugerencias de hábitos.' });
    }
  });

  // Evitar 404 en consola cuando el navegador solicita /favicon.ico
  app.get('/favicon.ico', (_req: Request, res: Response) => {
    res.status(204).end();
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Impulso Diario server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
