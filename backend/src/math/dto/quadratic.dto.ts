import { IsNumber, Max, Min, NotEquals } from 'class-validator';

/** y = ax^2 + bx + c. Bounds match pipeline.py (|value| <= 1e6, a != 0). */
export class QuadraticDto {
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-1e6)
  @Max(1e6)
  @NotEquals(0, { message: 'a must not be 0' })
  a: number;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-1e6)
  @Max(1e6)
  b: number;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-1e6)
  @Max(1e6)
  c: number;
}
