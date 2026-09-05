import { describe, expect, it } from 'vitest';
import proxy from '../../config/proxy';

describe('API proxy path rewrite', () => {
  it.each([
    'dev',
    'test',
    'pre',
  ] as const)('%s strips the browser-facing /api prefix before forwarding', (environment) => {
    const rule = proxy[environment]['/api'];
    const replacement = rule.pathRewrite['^/api'];

    expect('/api/currentUser'.replace(/^\/api/, replacement)).toBe(
      '/currentUser',
    );
    expect('/api/account/profile'.replace(/^\/api/, replacement)).toBe(
      '/account/profile',
    );
    expect('/api'.replace(/^\/api/, replacement)).toBe('');
  });
});
