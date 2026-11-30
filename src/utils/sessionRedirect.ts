import { history } from '@umijs/max';
import { clearCsrfToken } from './csrf';

const sessionNotices = new Map([
  ['A0202', '账号已被禁用'],
  ['A0207', '登录设备数已达上限，此会话已下线'],
]);

export const sessionNotice = (code: unknown): string | undefined =>
  typeof code === 'string' ? sessionNotices.get(code) : undefined;

export function redirectToLogin(error: unknown, reloadApp = false) {
  clearCsrfToken();
  if (typeof window === 'undefined') return;
  const e = error as {
    response?: { data?: { code?: string } };
    info?: { code?: string };
  } | null;
  const code = e?.response?.data?.code ?? e?.info?.code;
  const { pathname, search, hash } = history.location;
  const onLogin = pathname === '/user/login';
  const params = onLogin
    ? new URLSearchParams(search)
    : new URLSearchParams({ redirect: pathname + search + hash });

  if (code && sessionNotice(code) && !params.has('sessionReason')) {
    params.set('sessionReason', code);
  } else if (onLogin) {
    return;
  }
  history.replace(`/user/login?${params}`);
  // 已加载的页面仍有旧的 initialState；全局错误跳转时清除这份内存状态。
  if (reloadApp && !onLogin) window.location.reload();
}
