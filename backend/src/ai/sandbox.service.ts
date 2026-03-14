
import { Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class SandboxService {
  
  validateToolCall(toolName: string, args: any): boolean {
    // strict allowlist of tools
    const ALLOWED_TOOLS = ['assessCompetency', 'updateCanvas', 'searchResource'];
    
    if (!ALLOWED_TOOLS.includes(toolName)) {
      throw new BadRequestException(`Security Alert: AI attempted to call unauthorized tool '${toolName}'`);
    }

    // Deep validation of arguments (Simple Sandboxing)
    if (toolName === 'assessCompetency') {
        if (typeof args.score !== 'number' || args.score < 0 || args.score > 1) {
            throw new BadRequestException('Sandbox: Invalid score range in assessment.');
        }
    }

    if (toolName === 'updateCanvas') {
        // Prevent XSS injection via SVG or HTML content in visual blocks
        if (args.studySVG && (args.studySVG.includes('<script') || args.studySVG.includes('javascript:'))) {
             throw new BadRequestException('Sandbox: Malicious content detected in visual generation.');
        }
    }

    return true;
  }
}
