
import { Controller, Post, Body, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { QuadraticDto } from './dto/quadratic.dto';
import { AtGuard } from '../common/guards/at.guard';
import { MathService } from './math.service';

@Controller('math')
@UseGuards(AtGuard)
export class MathController {
  constructor(private mathService: MathService) {}

  /** Analyses y = ax^2 + bx + c with the Python pipeline (roots, turning point, SVG plot). */
  @Post('quadratic')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  async calculateQuadratic(@Body() dto: QuadraticDto) {
    return this.mathService.processQuadratic(dto.a, dto.b, dto.c);
  }
}
