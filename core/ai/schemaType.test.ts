import { describe, it, expect } from 'vitest';
import { Type as SdkType } from '@google/genai';
import { Type } from './schemaType';

describe('schemaType', () => {
  it('matches the @google/genai Type enum exactly', () => {
    expect({ ...Type }).toEqual({ ...SdkType });
  });
});
