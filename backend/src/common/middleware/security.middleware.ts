
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request as ExpressRequest, Response as ExpressResponse, NextFunction } from 'express';

@Injectable()
export class SecurityMiddleware implements NestMiddleware {
  use(req: any, res: any, next: NextFunction) {
    // Prevent Clickjacking: Deny rendering in a frame
    res.setHeader('X-Frame-Options', 'DENY');
    
    // Prevent MIME type sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // Strict Transport Security (HSTS) - 1 year
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    
    // Referrer Policy: Protect user path privacy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    // Content Security Policy (CSP)
    // Defines trusted sources for content to prevent XSS and malicious embedding
    const csp = [
      "default-src 'self'",
      // Allow scripts from trusted CDNs used in index.html
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://unpkg.com https://cdn.jsdelivr.net https://fonts.googleapis.com https://fonts.gstatic.com https://esm.sh https://aistudiocdn.com",
      // Allow styles from trusted CDNs
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
      // Allow images from data URIs and HTTPS sources (for Unsplash etc)
      "img-src 'self' data: https:",
      // Allow fonts
      "font-src 'self' https://fonts.gstatic.com data:",
      // Connections (API)
      "connect-src 'self' https:",
      // Media (Audio/Video)
      "media-src 'self' https: data:",
      // Frames: Only allow embedding YouTube for educational content
      "frame-src 'self' https://www.youtube.com", 
      // Framing: Don't allow this site to be embedded elsewhere
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'"
    ];
    
    res.setHeader('Content-Security-Policy', csp.join('; '));
    
    // Permissions Policy - Limit access to powerful browser features
    const permissions = [
      "camera=(self)", // Required for AI Tutor
      "microphone=(self)", // Required for AI Tutor
      "geolocation=()",
      "payment=()",
      "usb=()",
      "magnetometer=()",
      "accelerometer=()",
      "gyroscope=()"
    ];
    res.setHeader('Permissions-Policy', permissions.join(', '));

    next();
  }
}
