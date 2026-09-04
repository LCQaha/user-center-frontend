/**
 * 请求错误的“后端不可达 / 服务器繁忙”判定与提示文案。
 *
 * 覆盖两类场景：
 *  - dev 代理转发到后端失败（502/503/504、连接被拒、代理无响应）；
 *  - 后端服务未启动 / 正在重启。
 * 供登录、注册等入口页在全局 Toast 之外再展示持久化提示条。
 */

const GATEWAY_STATUSES = new Set([502, 503, 504]);

export const BACKEND_DOWN_COPY = {
  title: '暂时无法连接后端服务',
  description:
    '未检测到后端服务（usercenter-backend，默认 http://localhost:8080）或服务正忙。请先启动后端，再点击“重试”。',
  retry: '重试',
} as const;

interface RequestLikeError {
  response?: {
    status?: number;
  };
  code?: string;
  request?: unknown;
}

export function isBackendUnreachableError(error: unknown): boolean {
  if (!error) return false;
  const e = error as RequestLikeError;
  const status = e.response?.status;
  if (typeof status === 'number' && GATEWAY_STATUSES.has(status)) {
    return true;
  }
  const code = e.code;
  if (
    code === 'ECONNREFUSED' ||
    code === 'ECONNRESET' ||
    code === 'ENOTFOUND' ||
    code === 'EAI_AGAIN' ||
    code === 'ETIMEDOUT'
  ) {
    return true;
  }
  // 请求已发出但没有任何响应（且当前在线）→ 多半是后端未启动或代理超时。
  if (
    e.request &&
    !e.response &&
    typeof navigator !== 'undefined' &&
    navigator.onLine
  ) {
    return true;
  }
  return false;
}
