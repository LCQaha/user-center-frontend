import { describe, expect, it, vi } from 'vitest';
import { getLoginErrorMessage, showLoginError } from './loginError';

describe('login error feedback', () => {
  it('shows the backend message from an HTTP error response', () => {
    const error = {
      response: {
        status: 401,
        data: {
          code: 'A0210',
          message: '账号或密码错误',
          data: null,
        },
      },
    };
    const feedback = { error: vi.fn() };

    showLoginError(error, feedback);

    expect(feedback.error).toHaveBeenCalledOnce();
    expect(feedback.error).toHaveBeenCalledWith('账号或密码错误');
  });

  it('maps A0210 when the backend message is empty', () => {
    expect(
      getLoginErrorMessage({
        response: { data: { code: 'A0210', message: '', data: null } },
      }),
    ).toBe('账号或密码错误');
  });

  it('reads business errors thrown by a response interceptor', () => {
    expect(
      getLoginErrorMessage({
        name: 'BizError',
        info: { code: 'A0202', message: '账号已被禁用' },
      }),
    ).toBe('账号已被禁用');
  });

  it('shows the public reason and expiry for a banned account', () => {
    expect(
      getLoginErrorMessage({
        response: {
          data: {
            code: 'A0202',
            message: '账号已被禁用',
            data: {
              reason: '发布违规内容',
              startAt: '2026-09-06T08:00:00',
              endAt: '2026-09-13T08:00:00',
              permanent: false,
            },
          },
        },
      }),
    ).toBe('账号已被禁用：发布违规内容（封禁至 2026-09-13 08:00:00）');
  });

  it('labels a permanent ban without exposing internal fields', () => {
    expect(
      getLoginErrorMessage({
        info: {
          code: 'A0202',
          message: '账号已被禁用',
          data: {
            reason: '严重违规',
            endAt: null,
            permanent: true,
            internalRemark: '不可展示',
          },
        },
      }),
    ).toBe('账号已被禁用：严重违规（永久封禁）');
  });

  it('uses a safe fallback instead of exposing a technical error', () => {
    expect(
      getLoginErrorMessage(new Error('Request failed with status 401')),
    ).toBe('登录失败，请检查账号和密码后重试');
  });
});
