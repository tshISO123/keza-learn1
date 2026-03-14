
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request as ExpressRequest } from 'express';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RtStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get('RT_SECRET'),
      passReqToCallback: true,
    });
  }

  validate(req: ExpressRequest, payload: any) {
    // Standard access to headers in Express - cast to any to avoid TS errors in some envs
    const authHeader = (req as any).headers['authorization'];
    if (!authHeader) throw new UnauthorizedException('Refresh token missing');
    
    const refreshToken = authHeader.replace('Bearer', '').trim();
    // Return the full payload so we can check deviceHash in the service
    return { ...payload, refreshToken };
  }
}
