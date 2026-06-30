import { Request, Response, NextFunction } from 'express';

const SENSITIVE_KEYS = ['password', 'currentPassword', 'newPassword', 'passwordHash', 'token', 'secret'];

const redactBody = (body: Record<string, unknown>): Record<string, unknown> => {
    const redacted: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(body)) {
        redacted[key] = SENSITIVE_KEYS.includes(key) ? '[REDACTED]' : value;
    }
    return redacted;
};

export const logger = (req: Request, res: Response, next: NextFunction): void => {
    const { method, originalUrl } = req;
    const startTime = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const statusCode = res.statusCode;
        
        let logFormat = `[\x1b[36m${new Date().toISOString()}\x1b[0m] \x1b[32m${method}\x1b[0m \x1b[33m${originalUrl}\x1b[0m - Status: ${statusCode} - ${duration}ms`;
        
        if (req.method !== 'GET' && Object.keys(req.body).length > 0) {
            const safePayload = JSON.stringify(redactBody(req.body));
            logFormat += ` | \x1b[35mPayload: ${safePayload}\x1b[0m`;
        }

        console.log(logFormat);
    });

    next();
};
