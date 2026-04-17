import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db_mongo';
import apiRouter from './api/routes';
import { logger } from './middlewares/logger';
import { generateWeekSessions } from './api/sessions/service';

const app = express();
const PORT = process.env.PORT ?? 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
    origin: (_origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => cb(null, true),
    credentials: true,
}));
app.use(express.json());
app.use(logger);

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api', apiRouter);

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// 404 handler
app.use((_req, res) => res.status(404).json({ message: 'Route not found.' }));

// Global error handler — catches any unhandled throw in controllers/services
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[ERROR]', err);
    const status = err.status ?? err.statusCode ?? 500;
    res.status(status).json({ message: err.message ?? 'Internal server error.' });
});

// ─── Start ───────────────────────────────────────────────────────────────────
const start = async () => {
    await connectDB();

    // Auto-generate sessions for current + next week on startup
    try {
        const current = await generateWeekSessions(0);
        const next = await generateWeekSessions(1);
        console.log(`📅  Auto-gen sessions — this week: ${current.totalCreated} created, ${current.totalSkipped} skipped (${current.schedulesProcessed} schedules)`);
        console.log(`📅  Auto-gen sessions — next week: ${next.totalCreated} created, ${next.totalSkipped} skipped`);
    } catch (err) {
        console.warn('⚠️  Auto-gen sessions failed (non-fatal):', err);
    }

    app.listen(PORT, () => console.log(`🚀  Server running on port ${PORT}`));
};

start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
