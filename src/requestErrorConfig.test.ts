import { message, notification } from 'antd';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { errorConfig, shouldResetSessionForCode } from './requestErrorConfig';
import { sessionNotice } from './utils/sessionRedirect';

vi.mock('antd', () => ({
  message: {
    warning: vi.fn(),
    error: vi.fn(),
  },
  notification: {
    open: vi.fn(),
  },
}));

const mockHistory = vi.hoisted(() => ({
  location: { pathname: '/welcome', search: '', hash: '' },
  replace: vi.fn(),
}));

vi.mock('@umijs/max', () => ({
  history: mockHistory,
  getIntl: vi.fn(() => ({
    formatMessage: vi.fn(({ defaultMessage }) => defaultMessage),
  })),
}));

describe('requestErrorConfig', () => {
  // biome-ignore lint/style/noNonNullAssertion: config handlers are always defined
  const errorThrower = errorConfig.errorConfig!.errorThrower!;
  // biome-ignore lint/style/noNonNullAssertion: config handlers are always defined
  const errorHandler = errorConfig.errorConfig!.errorHandler!;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window.location, 'reload').mockImplementation(() => {});
    mockHistory.location = { pathname: '/welcome', search: '', hash: '' };
  });

  it('only resets the session for authentication and account-state errors', () => {
    expect(shouldResetSessionForCode('A0201')).toBe(true);
    expect(shouldResetSessionForCode('A0202')).toBe(true);
    expect(shouldResetSessionForCode('A0207')).toBe(true);
    expect(shouldResetSessionForCode('A0205')).toBe(false);
    expect(shouldResetSessionForCode('A0602')).toBe(false);
  });

  describe('errorThrower', () => {
    it('should throw error when backend code is not successful', () => {
      const response = {
        code: 'A0111',
        message: '账号已存在',
        data: null,
      };

      expect(() => {
        errorThrower(response);
      }).toThrow('账号已存在');
    });

    it('should not throw error when backend code is successful', () => {
      const response = {
        code: '00000',
        message: '成功',
        data: { id: 1 },
      };

      expect(() => {
        errorThrower(response);
      }).not.toThrow();
    });

    it('should throw BizError with correct info', () => {
      const response = {
        code: 'A0210',
        message: '账号或密码错误',
        data: { detail: 'more info' },
      };

      expect.assertions(4);
      try {
        errorThrower(response);
      } catch (error: any) {
        expect(error.name).toBe('BizError');
        expect(error.info.code).toBe('A0210');
        expect(error.info.message).toBe('账号或密码错误');
        expect(error.info.data).toEqual({ detail: 'more info' });
      }
    });

    it('should fall back to the frontend message mapped by business code', () => {
      const response = {
        code: 'A0210',
        message: '',
        data: null,
      };

      expect(() => {
        errorThrower(response);
      }).toThrow('账号或密码错误');
    });

    it('should continue to support legacy example responses', () => {
      const response = {
        success: false,
        data: null,
        errorCode: 400,
        errorMessage: 'Bad Request',
        showType: 2,
      };

      expect(() => {
        errorThrower(response);
      }).toThrow('Bad Request');
    });
  });

  describe('errorHandler', () => {
    it('should rethrow error when skipErrorHandler is true', () => {
      const error = new Error('Test error');
      const opts = { skipErrorHandler: true };

      expect(() => {
        errorHandler(error, opts);
      }).toThrow('Test error');
    });

    it('should handle SILENT showType', () => {
      const error: any = new Error('Silent error');
      error.name = 'BizError';
      error.info = {
        code: 1001,
        message: 'Silent error',
        showType: 0,
      };

      errorHandler(error, {});

      expect(message.warning).not.toHaveBeenCalled();
      expect(message.error).not.toHaveBeenCalled();
      expect(notification.open).not.toHaveBeenCalled();
    });

    it('should handle WARN_MESSAGE showType', () => {
      const error: any = new Error('Warning');
      error.name = 'BizError';
      error.info = {
        code: 1002,
        message: 'This is a warning',
        showType: 1,
      };

      errorHandler(error, {});

      expect(message.warning).toHaveBeenCalledWith('This is a warning');
    });

    it('should handle ERROR_MESSAGE showType', () => {
      const error: any = new Error('Error message');
      error.name = 'BizError';
      error.info = {
        code: 1003,
        message: 'This is an error',
        showType: 2,
      };

      errorHandler(error, {});

      expect(message.error).toHaveBeenCalledWith('This is an error');
    });

    it('should handle NOTIFICATION showType', () => {
      const error: any = new Error('Notification');
      error.name = 'BizError';
      error.info = {
        code: 1004,
        message: 'This is a notification',
        showType: 3,
      };

      errorHandler(error, {});

      expect(notification.open).toHaveBeenCalledWith({
        title: 1004,
        description: 'This is a notification',
      });
    });

    it('should handle REDIRECT showType', () => {
      const error: any = new Error('Redirect');
      error.name = 'BizError';
      error.info = {
        code: 401,
        message: 'Unauthorized',
        showType: 9,
      };

      errorHandler(error, {});

      // REDIRECT 分支不应触发任何消息/通知提示
      expect(message.warning).not.toHaveBeenCalled();
      expect(message.error).not.toHaveBeenCalled();
      expect(notification.open).not.toHaveBeenCalled();
    });

    it('should handle default case for unknown showType', () => {
      const error: any = new Error('Unknown type');
      error.name = 'BizError';
      error.info = {
        code: 1005,
        message: 'Unknown error type',
        showType: 99,
      };

      errorHandler(error, {});

      expect(message.error).toHaveBeenCalledWith('Unknown error type');
    });

    it.each([
      {
        error: { response: { status: 401, data: { code: 'A0207' } } },
        code: 'A0207',
        notice: '登录设备数已达上限，此会话已下线',
      },
      {
        error: { name: 'BizError', info: { code: 'A0202' } },
        code: 'A0202',
        notice: '账号已被禁用',
      },
    ])('forwards the $code notice to the login page', ({
      error,
      code,
      notice,
    }) => {
      errorHandler(Object.assign(new Error(), error), {});
      expect(mockHistory.replace).toHaveBeenCalledWith(
        `/user/login?redirect=%2Fwelcome&sessionReason=${code}`,
      );
      expect(sessionNotice(code)).toBe(notice);
      expect(message.error).not.toHaveBeenCalled();
    });

    it('preserves the reason when a later request also fails on the login route', () => {
      mockHistory.location = {
        pathname: '/user/login',
        search: '?redirect=%2Fwelcome&sessionReason=A0207',
        hash: '',
      };
      const error = Object.assign(new Error(), {
        response: { status: 401, data: { code: 'A0201' } },
      });
      errorHandler(error, {});
      expect(mockHistory.replace).not.toHaveBeenCalled();
      expect(message.error).not.toHaveBeenCalled();
      expect(window.location.reload).not.toHaveBeenCalled();
    });

    it('should handle axios response error', () => {
      const error: any = new Error('Axios error');
      error.response = {
        status: 500,
        data: {},
      };

      errorHandler(error, {});

      expect(message.error).toHaveBeenCalledWith('服务器异常，请稍后重试');
    });

    it('should display BaseResponse message for axios errors', () => {
      const error: any = new Error('Axios error');
      error.response = {
        status: 409,
        data: {
          code: 'A0111',
          message: '账号已存在',
          data: null,
        },
      };

      errorHandler(error, {});

      expect(message.error).toHaveBeenCalledWith('账号已存在');
    });

    it('should handle offline error', () => {
      const error: any = new Error('Network error');
      error.request = {};

      const originalOnLine = navigator.onLine;
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: false,
      });

      try {
        errorHandler(error, {});

        expect(message.error).toHaveBeenCalledWith(
          '网络不可用，请检查网络设置后重试',
        );
      } finally {
        Object.defineProperty(navigator, 'onLine', {
          writable: true,
          value: originalOnLine,
        });
      }
    });

    it('should handle request error with no response', () => {
      const error: any = new Error('Request error');
      error.request = {};

      errorHandler(error, {});

      expect(message.error).toHaveBeenCalledWith(
        '服务器连接失败，请检查网络设置或确认后端服务已启动',
      );
    });

    it('should handle request timeout', () => {
      const error: any = new Error('Timeout');
      error.code = 'ECONNABORTED';
      error.request = {};

      errorHandler(error, {});

      expect(message.error).toHaveBeenCalledWith(
        '请求超时，请检查网络设置后重试',
      );
    });

    it('should handle generic error', () => {
      const error: any = new Error('Generic error');

      errorHandler(error, {});

      expect(message.error).toHaveBeenCalledWith('请求处理失败，请稍后重试');
    });
  });

  describe('requestInterceptors', () => {
    // The interceptor is registered as a plain function (not a tuple),
    // so narrow the union type to a callable for the test.
    const interceptor = errorConfig.requestInterceptors?.[0] as (config: {
      url?: string;
      method?: string;
    }) => { url?: string };

    it('should pass through config without modification', () => {
      const config = {
        url: 'https://api.example.com/users',
        method: 'GET',
      };

      const result = interceptor(config);

      // Token attachment is intentionally commented out in the source;
      // interceptor currently returns config as-is
      expect(result.url).toBe('https://api.example.com/users');
    });

    it('should handle URL without config', () => {
      const config = {};

      const result = interceptor(config);

      expect(result.url).toBeUndefined();
    });
  });

  describe('responseInterceptors', () => {
    const interceptor = errorConfig
      .responseInterceptors?.[0] as unknown as (response: {
      data: unknown;
    }) => { data: unknown };

    it('should pass through a successful backend response', () => {
      const response = {
        data: {
          code: '00000',
          message: '成功',
          data: { id: 1 },
        },
      };

      expect(interceptor(response)).toBe(response);
    });

    it('should throw BizError for a failed backend response', () => {
      const response = {
        data: {
          code: 'A0210',
          message: '账号或密码错误',
          data: null,
        },
      };

      expect(() => interceptor(response)).toThrow('账号或密码错误');
    });

    it('should leave legacy responses for Umi errorThrower', () => {
      const response = {
        data: {
          success: false,
          errorMessage: 'Legacy error',
        },
      };

      expect(interceptor(response)).toBe(response);
    });
  });
});
