import type { RequestOptions } from '@@/plugin-request/request';
import type { RequestConfig } from '@umijs/max';
import { getIntl } from '@umijs/max';
import { message, notification } from 'antd';
import { clearCsrfToken, getCsrfToken } from './utils/csrf';

type RequestFeedbackApi = {
  message: Pick<typeof message, 'error' | 'warning'>;
  notification: Pick<typeof notification, 'open'>;
};

let requestFeedback: RequestFeedbackApi = { message, notification };

export const setRequestFeedback = (feedback: RequestFeedbackApi) => {
  requestFeedback = feedback;
};

// 错误处理方案： 错误类型
enum ErrorShowType {
  SILENT = 0,
  WARN_MESSAGE = 1,
  ERROR_MESSAGE = 2,
  NOTIFICATION = 3,
  REDIRECT = 9,
}
const SUCCESS_CODE = '00000';
const SESSION_INVALID_CODES = new Set(['A0201', 'A0202', 'A0203', 'A0204']);

export const shouldResetSessionForCode = (code: string | number): boolean =>
  SESSION_INVALID_CODES.has(String(code));

const redirectToLogin = () => {
  clearCsrfToken();
  if (
    typeof window === 'undefined' ||
    window.location.pathname === '/user/login'
  ) {
    return;
  }
  const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  window.location.href = `/user/login?redirect=${encodeURIComponent(currentPath)}`;
};

const BUSINESS_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  A0001: '请求参数错误',
  A0002: '请求方式错误',
  A0003: '请求体不能为空',
  A0110: '账号格式错误',
  A0111: '账号已存在',
  A0120: '昵称不能为空',
  A0121: '密码长度不能少于 8 位',
  A0122: '密码不能超过 72 个 UTF-8 字节',
  A0123: '两次输入的密码不一致',
  A0124: '昵称不能超过 30 个字符',
  A0201: '请先登录',
  A0202: '账号已被禁用',
  A0203: '账号已注销',
  A0204: '账号状态异常',
  A0210: '账号或密码错误',
  A0601: '不能封禁或解封自己的账号',
  A0602: '无权封禁或解封该账号',
  A0603: '该账号已处于封禁状态',
  A0604: '该账号没有生效中的封禁记录',
  A0605: '封禁截止时间必须晚于当前时间',
  A0606: '只能封禁正常状态的账号',
  A0301: '注销确认信息错误',
  A0310: '当前密码错误',
  B0001: '服务器执行异常，请稍后重试',
  B0002: '数据库操作失败，请稍后重试',
  B0101: '用户保存失败，请稍后重试',
  B0201: '登录信息更新失败，请稍后重试',
  B0301: '账号注销失败，请稍后重试',
  B0601: '用户封禁失败，请稍后重试',
  B0602: '用户解封失败，请稍后重试',
  C0001: '第三方服务暂时不可用，请稍后重试',
};

const getBusinessErrorMessage = (
  code: string | number,
  backendMessage?: string,
) => {
  const normalizedMessage = backendMessage?.trim();
  if (normalizedMessage) return normalizedMessage;

  return BUSINESS_ERROR_MESSAGES[String(code)] || '请求失败，请稍后重试';
};

const getHttpErrorMessage = (status: number) => {
  if (status === 401) return '登录状态已失效，请重新登录';
  if (status === 403) return '没有权限执行此操作';
  if (status === 404) return '请求的接口不存在，请联系管理员';
  if (status === 502 || status === 503 || status === 504)
    return '后端服务繁忙或未启动，请稍后重试';
  if (status >= 500) return '服务器异常，请稍后重试';
  return `请求失败（HTTP ${status}）`;
};

// 当前后端统一响应格式
interface BaseResponseStructure {
  code: string;
  message: string;
  data: unknown | null;
}

// Ant Design Pro 示例接口的旧格式，迁移期间保留兼容。
interface LegacyResponseStructure {
  success?: boolean;
  data?: unknown;
  errorCode?: string | number;
  errorMessage?: string;
  showType?: ErrorShowType;
}

interface BusinessErrorInfo {
  code: string | number;
  message: string;
  data?: unknown;
  showType?: ErrorShowType;
}

const throwBusinessError = (info: BusinessErrorInfo): never => {
  const error: any = new Error(info.message);
  error.name = 'BizError';
  error.info = info;
  throw error;
};

/**
 * @name 错误处理
 * pro 自带的错误处理， 可以在这里做自己的改动
 * @doc https://umijs.org/docs/max/request#配置
 */
export const errorConfig: RequestConfig = {
  // 错误处理： umi@3 的错误处理方案。
  errorConfig: {
    // 错误抛出
    errorThrower: (res) => {
      const response = res as unknown as Partial<BaseResponseStructure> &
        LegacyResponseStructure;

      if (typeof response.code === 'string') {
        if (response.code !== SUCCESS_CODE) {
          throwBusinessError({
            code: response.code,
            message: getBusinessErrorMessage(response.code, response.message),
            data: response.data,
          });
        }
        return;
      }

      if (response.success === false) {
        throwBusinessError({
          code: response.errorCode ?? 'UNKNOWN',
          message: getBusinessErrorMessage(
            response.errorCode ?? 'UNKNOWN',
            response.errorMessage,
          ),
          data: response.data,
          showType: response.showType,
        });
      }
    },
    // 错误接收及处理
    errorHandler: (error: any, opts: any) => {
      if (opts?.skipErrorHandler) throw error;
      // 我们的 errorThrower 抛出的错误。
      if (error.name === 'BizError') {
        const errorInfo: BusinessErrorInfo | undefined = error.info;
        if (errorInfo) {
          const { message: errorMessage, code: errorCode } = errorInfo;
          if (shouldResetSessionForCode(errorCode)) {
            redirectToLogin();
            return;
          }
          switch (errorInfo.showType) {
            case ErrorShowType.SILENT:
              // do nothing
              break;
            case ErrorShowType.WARN_MESSAGE:
              requestFeedback.message.warning(errorMessage);
              break;
            case ErrorShowType.ERROR_MESSAGE:
              requestFeedback.message.error(errorMessage);
              break;
            case ErrorShowType.NOTIFICATION:
              requestFeedback.notification.open({
                title: errorCode,
                description: errorMessage,
              });
              break;
            case ErrorShowType.REDIRECT:
              window.location.href = '/user/login';
              break;
            default:
              requestFeedback.message.error(errorMessage);
          }
        }
      } else if (error.response) {
        // Axios 的错误
        // 请求成功发出且服务器也响应了状态码，但状态代码超出了 2xx 的范围
        const responseData = error.response.data as
          | Partial<BaseResponseStructure>
          | undefined;
        if (
          responseData?.code &&
          shouldResetSessionForCode(responseData.code)
        ) {
          redirectToLogin();
          return;
        }
        requestFeedback.message.error(
          responseData?.code
            ? getBusinessErrorMessage(responseData.code, responseData.message)
            : responseData?.message ||
                getHttpErrorMessage(error.response.status),
        );
      } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
        requestFeedback.message.error(
          getIntl().formatMessage({
            id: 'app.request.offline',
            defaultMessage: '网络不可用，请检查网络设置后重试',
          }),
        );
      } else if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        requestFeedback.message.error('请求超时，请检查网络设置后重试');
      } else if (error.request) {
        requestFeedback.message.error(
          '服务器连接失败，请检查网络设置或确认后端服务已启动',
        );
      } else {
        requestFeedback.message.error('请求处理失败，请稍后重试');
      }
    },
  },

  // 请求拦截器
  requestInterceptors: [
    (config: RequestOptions) => {
      // 拦截请求配置，进行个性化处理。
      // 示例：为请求附加 token（按需启用）
      // const token = localStorage.getItem('token');
      // if (token) {
      //   config.headers = { ...config.headers, Authorization: `Bearer ${token}` };
      // }
      return config;
    },
    // 后端对所有写请求强制校验 CSRF（X-CSRF-TOKEN），
    // 令牌由 utils/csrf 缓存，写请求前请调用 ensureCsrfToken(true)。
    (config: RequestOptions) => {
      const method = (config.method ?? 'get').toLowerCase();
      if (method !== 'get' && method !== 'head' && method !== 'options') {
        const token = getCsrfToken();
        if (token) {
          config.headers = {
            ...(config.headers ?? {}),
            'X-CSRF-TOKEN': token,
          };
        }
      }
      return config;
    },
  ],

  // Umi 内置逻辑只会在 success === false 时调用 errorThrower，
  // 因此后端的 code/message/data 协议需要在这里主动校验。
  responseInterceptors: [
    (response) => {
      const responseData = response.data as Partial<BaseResponseStructure>;
      if (
        typeof responseData?.code === 'string' &&
        responseData.code !== SUCCESS_CODE
      ) {
        throwBusinessError({
          code: responseData.code,
          message: getBusinessErrorMessage(
            responseData.code,
            responseData.message,
          ),
          data: responseData.data,
        });
      }
      return response;
    },
  ],
};
