import { Request, Response, NextFunction } from 'express';

export const logger = (req: Request, res: Response, next: NextFunction): void => {
    const { method, originalUrl } = req;
    const startTime = Date.now();
    const payload = JSON.stringify(req.body);

    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const statusCode = res.statusCode;
        
        let logFormat = `[\x1b[36m${new Date().toISOString()}\x1b[0m] \x1b[32m${method}\x1b[0m \x1b[33m${originalUrl}\x1b[0m - Status: ${statusCode} - ${duration}ms`;
        
        if (req.method !== 'GET' && Object.keys(req.body).length > 0) {
            logFormat += ` | \x1b[35mPayload: ${payload}\x1b[0m`;
        }

        console.log(logFormat);
    });

    next();
};
