
import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { AtGuard } from '../common/guards/at.guard';
import { MathService } from './math.service';

@Controller('math')
@UseGuards(AtGuard)
export class MathController {
  constructor(private mathService: MathService) {}

  @Post('quadratic')
  async calculateQuadratic(@Body() dto: { a: number, b: number, c: number }) {
    return this.mathService.processQuadratic(dto.a, dto.b, dto.c);
  }
}
