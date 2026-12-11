
import { Injectable, NestMiddleware } from '@nestjs/common';
import { rateLimit } from 'express-rate-limit';

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 300, // Limit each IP to 300 requests per windowMs (approx 20/min avg)
    standardHeaders: true, 
    legacyHeaders: false,
    message: {
        status: 429,
        error: "Too Many Requests",
        message: "You have exceeded the request limit. Please try again later."
    }
  });

  use(req: any, res: any, next: () => void) {
    (this.limiter as any)(req, res, next);
  }
}