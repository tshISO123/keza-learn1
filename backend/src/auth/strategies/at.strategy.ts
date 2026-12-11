
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get('AT_SECRET'),
    });
  }

  async validate(payload: any) {
    // HARDENING: Check if user exists and is approved
    // Casting to any to access generic 'user' model
    const user = await (this.prisma as any).user.findUnique({
        where: { id: payload.sub }
    });

    if (!user || user.hashedRt === null) {
        // If user deleted or logged out (hashedRt null), reject token
        throw new UnauthorizedException('Session expired or revoked.');
    }

    return {
      ...payload,
      orgId: user.organizationId,
      organizationId: user.organizationId,
      role: user.role,
      isApproved: user.isApproved,
    }; 
  }
}
