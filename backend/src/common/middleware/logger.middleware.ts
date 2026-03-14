
import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request as ExpressRequest, Response as ExpressResponse, NextFunction } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private logger = new Logger('HTTP');

  use(req: any, res: any, next: NextFunction) {
    const { ip, method, originalUrl } = req;
    const userAgent = req.get('user-agent') || '';
    const start = Date.now();

    res.on('finish', () => {
      const { statusCode } = res;
      const duration = Date.now() - start;
      const logPayload = {
        method,
        url: originalUrl,
        statusCode,
        duration,
        userAgent,
        ip,
        timestamp: new Date().toISOString(),
      };
      
      // Log as structured JSON string for APM/Log ingestion tools
      this.logger.log(JSON.stringify(logPayload));
    });

    next();
  }
}
