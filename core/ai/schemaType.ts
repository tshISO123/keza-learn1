/**
 * Schema type names for Gemini function declarations and response schemas.
 * Same string values as the `Type` enum in @google/genai, defined locally so the
 * browser bundle does not pull in the whole SDK just for these constants.
 * The type-only import below is erased at build time.
 */
import type { Type as SdkType } from '@google/genai';

export const Type = {
  TYPE_UNSPECIFIED: 'TYPE_UNSPECIFIED',
  STRING: 'STRING',
  NUMBER: 'NUMBER',
  INTEGER: 'INTEGER',
  BOOLEAN: 'BOOLEAN',
  ARRAY: 'ARRAY',
  OBJECT: 'OBJECT',
  NULL: 'NULL',
} as unknown as typeof SdkType;
export type Type = SdkType;
