import { useEffect, useRef, useState } from 'react';
import { ensureCsrfToken } from '@/utils/csrf';

export const normalizeEmail = (email = '') => email.trim().toLowerCase();
export const EXPIRED_CODE_NOTICE = '验证码已过期，请重新获取。';

type EmailDelivery = {
  issueId?: string;
  expiresAt?: number;
  retryAt: number;
  notice: string;
};

export type SendEmailCode = (
  body: { email: string },
  options: { signal: AbortSignal; skipErrorHandler: true },
) => Promise<API.EmailCodeResponse>;

export function useEmailCode(
  email: string,
  requestCode: SendEmailCode,
  successNotice = '请查看邮箱中的验证码，如未收到可检查垃圾邮件。',
) {
  const [deliveries, setDeliveries] = useState<Record<string, EmailDelivery>>(
    {},
  );
  const [now, setNow] = useState(Date.now);
  const [sending, setSending] = useState(false);
  const inflight = useRef<AbortController | null>(null);
  const delivery = deliveries[email];
  const retryAt = delivery?.retryAt ?? 0;
  const expiresAt = delivery?.expiresAt ?? 0;
  const expired = expiresAt > 0 && now >= expiresAt;

  useEffect(() => () => inflight.current?.abort(), []);
  useEffect(() => {
    let timer: number;
    const sync = () => {
      window.clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      const next = Math.min(
        retryAt > time ? Math.min(retryAt, time + 1000) : Infinity,
        expiresAt > time ? expiresAt : Infinity,
      );
      if (Number.isFinite(next)) timer = window.setTimeout(sync, next - time);
    };
    sync();
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [retryAt, expiresAt]);

  async function send(recipient: string): Promise<boolean> {
    if (inflight.current || deliveries[recipient]?.retryAt > Date.now()) {
      return false;
    }
    const controller = new AbortController();
    inflight.current = controller;
    setSending(true);
    try {
      await ensureCsrfToken(true);
      if (controller.signal.aborted) return false;
      const requestedAt = Date.now();
      const response = await requestCode(
        { email: recipient },
        { signal: controller.signal, skipErrorHandler: true },
      );
      if (controller.signal.aborted) return false;
      const data = response.data;
      if (!data?.issueId || !Number.isFinite(data.retryAfterSeconds)) {
        throw new Error('验证码响应异常，请稍后重试');
      }
      // 旧版发码回执只有重发间隔，Redis 中的验证码自签发起有效 5 分钟。
      const deadline = data.expiresAt ?? requestedAt + 5 * 60_000;
      setDeliveries((previous) => ({
        ...previous,
        [recipient]: {
          issueId: data.issueId,
          expiresAt: deadline,
          retryAt: Date.now() + data.retryAfterSeconds * 1000,
          notice: successNotice,
        },
      }));
      return true;
    } catch (error) {
      if (controller.signal.aborted) return false;
      const failure = error as {
        name?: string;
        message?: string;
        response?: {
          status: number;
          headers?: Record<string, string>;
          data?: { message?: string };
        };
      };
      const response = failure.response;
      const delay = Number(response?.headers?.['retry-after']);
      const limited = response?.status === 429;
      const notice =
        response?.data?.message ||
        (failure.name === 'BizError' && failure.message) ||
        (limited
          ? '发送过于频繁，请稍后重试。'
          : '验证码发送失败，请稍后重试。');
      setDeliveries((previous) => ({
        ...previous,
        [recipient]: {
          ...previous[recipient],
          retryAt:
            limited && Number.isFinite(delay) ? Date.now() + delay * 1000 : 0,
          notice,
        },
      }));
      return false;
    } finally {
      inflight.current = null;
      if (!controller.signal.aborted) setSending(false);
    }
  }

  const expiredFor = (recipient: string) => {
    const deadline = deliveries[recipient]?.expiresAt;
    return deadline !== undefined && Date.now() >= deadline;
  };

  return {
    issueFor: (recipient: string) =>
      inflight.current || expiredFor(recipient)
        ? undefined
        : deliveries[recipient]?.issueId,
    expiredFor,
    expiresAt,
    expired,
    notice:
      expired && delivery?.notice === successNotice
        ? undefined
        : delivery?.notice,
    retryAfter: Math.max(0, Math.ceil((retryAt - now) / 1000)),
    sending,
    send,
  };
}
