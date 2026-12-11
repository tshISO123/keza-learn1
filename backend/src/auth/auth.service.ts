
import { ForbiddenException, Injectable, BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthDto, RegisterDto, Role } from './dto/auth.dto';
import * as argon2 from 'argon2';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto, ip: string, userAgent: string) {
    // GUARD: Explicit validation of input data
    if (!dto.email || !dto.email.includes('@')) {
        throw new BadRequestException('Invalid email address provided.');
    }
    if (!dto.password || dto.password.length < 10) {
        throw new BadRequestException('Password does not meet complexity requirements.');
    }

    // FIX: Cast prisma to any to access 'user' property
    const exists = await (this.prisma as any).user.findUnique({ where: { email: dto.email } });
    if (exists) throw new BadRequestException('User already exists');

    const password = await argon2.hash(dto.password);

    // Organization Linking
    let organizationId = null;
    let isSchoolLinked = false;

    if (dto.schoolCode) {
        const org = await (this.prisma as any).organization.findUnique({ where: { schoolCode: dto.schoolCode } });
        if (org) {
            organizationId = org.id;
            isSchoolLinked = true;
        } else {
            // Optional: throw error if code is invalid, or just proceed without link
            // For better UX, we'll just ignore invalid codes in MVP but log it
            this.logger.warn('Signup used an unknown school code.');
        }
    }

    // ADMIN can never be self-assigned (also rejected by RegisterDto validation).
    if (dto.role === Role.ADMIN) {
        throw new BadRequestException('This role cannot be self-assigned.');
    }
    // Staff roles need approval before they can sign in.
    const needsApproval = dto.role === Role.TEACHER || dto.role === Role.HEADMASTER;
    const isApproved = !needsApproval;

    // FIX: Cast prisma to any to access 'user' property
    const user = await (this.prisma as any).user.create({
      data: {
        email: dto.email,
        password,
        name: dto.name,
        role: dto.role || Role.STUDENT,
        grade: dto.grade,
        subject: dto.subject,
        organizationId, // Link to school
        isSchoolLinked: isSchoolLinked || dto.isSchoolLinked || false,
        isApproved: isApproved,
      },
    });

    const tokens = await this.getTokens(user.id, user.email, user.role, ip, userAgent, user.organizationId);
    await this.updateRtHash(user.id, tokens.refresh_token);


    return tokens;
  }

  async login(dto: AuthDto, ip: string, userAgent: string) {
    // GUARD: Ensure minimal payload integrity
    if (!dto.email || !dto.password) {
        throw new BadRequestException('Missing login credentials.');
    }

    // FIX: Cast prisma to any to access 'user' property
    const user = await (this.prisma as any).user.findUnique({ where: { email: dto.email } });
    if (!user) throw new ForbiddenException('Access Denied');

    const passwordMatches = await argon2.verify(user.password, dto.password);
    if (!passwordMatches) throw new ForbiddenException('Access Denied');

    // Check Approval Status
    if (user.isApproved === false) {
       throw new ForbiddenException('Account pending approval from administration.');
    }

    const tokens = await this.getTokens(user.id, user.email, user.role, ip, userAgent, user.organizationId);
    await this.updateRtHash(user.id, tokens.refresh_token);
    return tokens;
  }

  async logout(userId: string) {
    if (!userId) return false;
    // FIX: Cast prisma to any to access 'user' property
    await (this.prisma as any).user.updateMany({
      where: { id: userId, hashedRt: { not: null } },
      data: { hashedRt: null },
    });
    return true;
  }

  async refreshTokens(userId: string, rt: string, payload: any, ip: string, userAgent: string) {
    if (!userId || !rt) throw new ForbiddenException('Invalid session data.');
    
    // FIX: Cast prisma to any to access 'user' property
    const user = await (this.prisma as any).user.findUnique({ where: { id: userId } });
    if (!user) throw new ForbiddenException('Access Denied');

    // 1. Device Binding Check
    const currentDeviceHash = this.generateDeviceHash(ip, userAgent);
    if (payload.deviceHash && payload.deviceHash !== currentDeviceHash) {
        throw new ForbiddenException('Access Denied - Device Mismatch');
    }

    // 2. Reuse Detection
    if (!user.hashedRt) throw new ForbiddenException('Access Denied');

    const rtMatches = await argon2.verify(user.hashedRt, rt);
    if (!rtMatches) {
        // REUSE DETECTED! Invalidate family
        // FIX: Cast prisma to any to access 'user' property
        await (this.prisma as any).user.update({
            where: { id: userId },
            data: { hashedRt: null }
        });
        throw new ForbiddenException('Access Denied - Token Reuse Detected');
    }

    const tokens = await this.getTokens(user.id, user.email, user.role, ip, userAgent, user.organizationId);
    await this.updateRtHash(user.id, tokens.refresh_token);
    return tokens;
  }

  // --- Helper Methods ---

  async updateRtHash(userId: string, rt: string) {
    const hash = await argon2.hash(rt);
    // FIX: Cast prisma to any to access 'user' property
    await (this.prisma as any).user.update({
      where: { id: userId },
      data: { hashedRt: hash },
    });
  }

  async getTokens(userId: string, email: string, role: string, ip: string, userAgent: string, orgId: string | null = null) {
    const deviceHash = this.generateDeviceHash(ip, userAgent);
    const payload = { sub: userId, email, role, deviceHash, orgId, organizationId: orgId };

    const [at, rt] = await Promise.all([
      this.jwtService.signAsync(
        payload,
        { secret: this.config.get('AT_SECRET'), expiresIn: '15m' },
      ),
      this.jwtService.signAsync(
        payload,
        { secret: this.config.get('RT_SECRET'), expiresIn: '7d' },
      ),
    ]);

    return { access_token: at, refresh_token: rt };
  }

  private generateDeviceHash(ip: string, userAgent: string): string {
      return crypto
          .createHash('sha256')
          .update(`${ip}::${userAgent}::${this.config.get('RT_SECRET')}`)
          .digest('hex');
  }

  /** Public profile for the signed-in user. Never returns password or token hashes. */
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, grade: true, subject: true, organizationId: true, isSchoolLinked: true, isApproved: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
