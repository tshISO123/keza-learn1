import { BadRequestException, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { execFile } from 'child_process';
import * as path from 'path';

export interface QuadraticResult {
  equation: string;
  discriminant: number;
  nature: string;
  real_roots: number[];
  roots: string[];
  vertex: [number, number];
  axis_of_symmetry: string;
  y_intercept: number;
  opens: 'up' | 'down';
  turning_point_type: 'minimum' | 'maximum';
  svg: string;
}

/** Path to pipeline.py: env override, else next to this file (the build copies it into dist). */
export const pipelinePath = () => process.env.MATH_PIPELINE_PATH || path.join(__dirname, 'pipeline.py');
const pythonBin = () => process.env.PYTHON_BIN || (process.platform === 'win32' ? 'python' : 'python3');

@Injectable()
export class MathService {
  private readonly logger = new Logger(MathService.name);

  /**
   * Runs the Python quadratic pipeline. execFile passes the numbers as separate
   * argv entries (no shell), with a timeout and an output cap.
   */
  processQuadratic(a: number, b: number, c: number): Promise<QuadraticResult> {
    const args = [pipelinePath(), String(a), String(b), String(c)];
    return new Promise((resolve, reject) => {
      execFile(pythonBin(), args, { timeout: 5000, maxBuffer: 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
        if (err) {
          if ((err as any).code === 2) return reject(new BadRequestException(String(stderr).trim() || 'Invalid coefficients'));
          this.logger.error(`Math pipeline failed: ${err.message}`);
          return reject(new InternalServerErrorException('Maths pipeline is unavailable.'));
        }
        try {
          resolve(JSON.parse(stdout));
        } catch {
          this.logger.error('Math pipeline returned invalid JSON');
          reject(new InternalServerErrorException('Maths pipeline returned an invalid result.'));
        }
      });
    });
  }
}
