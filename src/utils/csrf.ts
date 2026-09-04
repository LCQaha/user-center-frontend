/**
 * CSRF Token 客户端管理。
 *
 * 后端（Spring Security，HttpSessionCsrfTokenRepository）要求所有
 * 非安全方法（POST/PUT/DELETE/PATCH）携带 X-CSRF-TOKEN 头，令牌通过
 * GET /api/auth/csrf 获取，并在登录 / 退出 / 注销等会话身份变化后被
 * 服务端作废，需要重新获取。
 *
 * 用法：
 *  - 写请求发起前调用 `await ensureCsrfToken(true)`（强制刷新一次）；
 *  - request 拦截器会从模块缓存里自动带上令牌，兜底漏调的场景。
 */
import { request } from '@umijs/max';

export interface CsrfTokenInfo {
  headerName: string;
  parameterName: string;
  token: string;
}

let cachedToken: CsrfTokenInfo | null = null;
let inflight: Promise<CsrfTokenInfo | null> | null = null;
/** 后端不可达时的短退避：期间不再重复请求 /api/auth/csrf。 */
let failedUntil = 0;

/** request 拦截器同步读取用：有缓存返回 token，否则返回 undefined。 */
export function getCsrfToken(): string | undefined {
  return cachedToken?.token;
}

/** 强制丢弃已缓存令牌，下一次 ensureCsrfToken 会重新获取。 */
export function clearCsrfToken(): void {
  cachedToken = null;
  inflight = null;
  setReachability('unknown');
}

/**
 * 确保至少成功获取过一次 CSRF 令牌。
 * @param force 为 true 时总是向服务端重新获取（登录/退出/注销前后、写请求前）。
 */
export async function ensureCsrfToken(force = false): Promise<void> {
  // 后端未启动等场景下短暂退避，避免每个写请求前都等一次网关超时。
  if (Date.now() < failedUntil) return;
  if (force) {
    cachedToken = null;
    inflight = null;
  }
  if (cachedToken) return;

  if (!inflight) {
    inflight = request<{ code: string; message: string; data: CsrfTokenInfo }>(
      '/api/auth/csrf',
      { method: 'GET', skipErrorHandler: true },
    )
      .then((response) => {
        const data = response?.data;
        const hasToken = data && typeof data.token === 'string' && data.token;
        cachedToken = hasToken ? data : null;
        // 成功获取到令牌 → 后端可达；接口异常返回 → 一并视为不可用。
        setReachability(hasToken ? 'ok' : 'down');
        return cachedToken;
      })
      .catch(() => {
        // 拿不到令牌时静默降级：后续写请求不带 CSRF 头（mock 环境可正常工作）。
        cachedToken = null;
        // 后端不可达 → 通知页面展示“服务不可用”横幅。
        setReachability('down');
        // 3 秒内不再重试，避免连续点击每个请求都等一次网关超时。
        failedUntil = Date.now() + 3000;
        return null;
      })
      .finally(() => {
        inflight = null;
      });
  }

  await inflight;
}

/**
 * 后端可达性全局状态（供页面级“服务不可用”横幅订阅）。
 *  - unknown：尚未探测 / 已登出重置
 *  - ok：最近一次 CSRF 获取成功
 *  - down：最近一次 CSRF 获取失败或页面显式标记（后端未启动/网关错误）
 */
export type CsrfReachability = 'unknown' | 'ok' | 'down';

let reachability: CsrfReachability = 'unknown';
const reachabilityListeners = new Set<(state: CsrfReachability) => void>();

const setReachability = (next: CsrfReachability) => {
  if (reachability === next) return;
  reachability = next;
  reachabilityListeners.forEach((listener) => {
    listener(reachability);
  });
};

export const getCsrfReachability = (): CsrfReachability => reachability;

export const subscribeCsrfReachability = (
  listener: (state: CsrfReachability) => void,
): (() => void) => {
  reachabilityListeners.add(listener);
  return () => reachabilityListeners.delete(listener);
};

/** 页面在非 CSRF 请求（如登录 POST）上也检测到后端不可达时调用。 */
export const markBackendUnreachable = (): void => setReachability('down');
