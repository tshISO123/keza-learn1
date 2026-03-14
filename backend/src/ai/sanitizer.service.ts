import { Injectable } from '@nestjs/common';

@Injectable()
export class SanitizerService {
  
  /**
   * Redacts Personal Identifiable Information (PII) from the input string.
   * Focuses on South African specific formats.
   */
  redact(text: string): string {
    if (!text) return '';
    let redacted = text;

    // 1. South African ID Numbers (13 digits)
    // Format: YYMMDD SSSS CAZ
    redacted = redacted.replace(/\b\d{13}\b/g, '[REDACTED_SA_ID]');

    // 2. Email Addresses
    redacted = redacted.replace(
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, 
      '[REDACTED_EMAIL]'
    );

    // 3. South African Phone Numbers
    // Matches: 082 123 4567, +27 82 123 4567, 0821234567
    redacted = redacted.replace(
      /(\+27|0)[6-8][0-9][\s-]?\d{3}[\s-]?\d{4}\b/g, 
      '[REDACTED_PHONE]'
    );

    return redacted;
  }

  /**
   * Sanitizes input to prevent Prompt Injection attacks.
   * Removes distinct delimiters often used to confuse LLMs.
   */
  sanitizeInput(text: string): string {
    if (!text) return '';
    let clean = text;

    // Remove potential system instruction overrides
    const injectionPatterns = [
        /ignore previous instructions/gi,
        /system prompt/gi,
        /you are not/gi,
        /jailbreak/gi
    ];

    injectionPatterns.forEach(pattern => {
        clean = clean.replace(pattern, '[BLOCKED_PHRASE]');
    });

    // Escape logical delimiters that might confuse the XML parser in the prompt
    clean = clean.replace(/<\|endoftext\|>/g, '');
    
    return clean;
  }
}