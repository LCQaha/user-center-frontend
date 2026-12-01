import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendRegistrationEmailCode } from '@/services/ant-design-pro/api';
import { ensureCsrfToken } from '@/utils/csrf';
import { useEmailCode } from './useEmailCode';

vi.mock('@/services/ant-design-pro/api', () => ({
  sendRegistrationEmailCode: vi.fn(),
}));
vi.mock('@/utils/csrf', () => ({ ensureCsrfToken: vi.fn() }));

const sent = (
  issueId: string,
  retryAfterSeconds = 60,
  validForMs = 300_000,
) => ({
  code: '00000',
  message: 'ok',
  data: { issueId, retryAfterSeconds, expiresAt: Date.now() + validForMs },
});
const first = 'first@example.com';
const second = 'second@example.com';

describe('registration email code', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetAllMocks();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps an in-flight response bound to its original mailbox and deduplicates sends', async () => {
    let resolve!: (value: API.EmailCodeResponse) => void;
    vi.mocked(sendRegistrationEmailCode).mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const { result, rerender } = renderHook(
      (address) => useEmailCode(address, sendRegistrationEmailCode),
      { initialProps: first },
    );
    let pending!: Promise<boolean>;
    await act(async () => {
      pending = result.current.send(first);
      await result.current.send(first);
    });
    expect(sendRegistrationEmailCode).toHaveBeenCalledTimes(1);
    expect(ensureCsrfToken).toHaveBeenCalledWith(true);
    rerender(second);
    await act(async () => {
      resolve(sent('first-issue'));
      await pending;
    });
    expect(result.current.issueFor(second)).toBeUndefined();
    expect(result.current.retryAfter).toBe(0);
    rerender(first);
    expect(result.current.issueFor(first)).toBe('first-issue');
    expect(result.current.retryAfter).toBe(60);
    await act(async () => {
      await result.current.send(first);
    });
    expect(sendRegistrationEmailCode).toHaveBeenCalledTimes(1);
  });

  it('honors Retry-After without discarding an existing code and replaces it on successful resend', async () => {
    const send = vi
      .mocked(sendRegistrationEmailCode)
      .mockResolvedValueOnce(sent('original', 2))
      .mockRejectedValueOnce({
        response: { status: 429, headers: { 'retry-after': '21' } },
      })
      .mockResolvedValueOnce(sent('replacement'));
    const { result } = renderHook(() =>
      useEmailCode(first, sendRegistrationEmailCode),
    );
    await act(async () => {
      await result.current.send(first);
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    await act(async () => {
      await result.current.send(first);
    });
    expect(result.current.issueFor(first)).toBe('original');
    expect(result.current.retryAfter).toBe(21);
    act(() => {
      vi.advanceTimersByTime(21000);
    });
    expect(result.current.retryAfter).toBe(0);
    await act(async () => {
      await result.current.send(first);
    });
    expect(result.current.issueFor(first)).toBe('replacement');
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('keeps the code valid after cooldown, expires at the server deadline and renews on resend', async () => {
    const send = vi
      .mocked(sendRegistrationEmailCode)
      .mockResolvedValueOnce(sent('original', 60, 143_501))
      .mockImplementationOnce(async () => sent('renewed'));
    const { result, rerender } = renderHook(
      (address) => useEmailCode(address, sendRegistrationEmailCode),
      { initialProps: first },
    );
    await act(async () => {
      await result.current.send(first);
    });
    act(() => {
      vi.advanceTimersByTime(143_500);
    });
    expect(result.current.retryAfter).toBe(0);
    expect(result.current.expired).toBe(false);
    expect(result.current.issueFor(first)).toBe('original');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.expired).toBe(true);
    expect(result.current.issueFor(first)).toBeUndefined();
    rerender(second);
    expect(result.current.expired).toBe(false);
    rerender(first);
    await act(async () => {
      await result.current.send(first);
    });
    expect(result.current.expired).toBe(false);
    expect(result.current.issueFor(first)).toBe('renewed');
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('rejects an expired code even before a suspended tab runs its timers', async () => {
    const receipt = sent('sleeping-tab');
    vi.mocked(sendRegistrationEmailCode).mockResolvedValueOnce(receipt);
    const { result } = renderHook(() =>
      useEmailCode(first, sendRegistrationEmailCode),
    );
    await act(async () => {
      await result.current.send(first);
    });
    vi.setSystemTime(receipt.data.expiresAt);
    expect(result.current.expiredFor(first)).toBe(true);
    expect(result.current.issueFor(first)).toBeUndefined();
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current.expired).toBe(true);
  });

  it('accounts for mail delivery time when an older server omits the deadline', async () => {
    const start = Date.now();
    vi.mocked(sendRegistrationEmailCode).mockImplementationOnce(async () => {
      vi.setSystemTime(start + 20_000);
      return {
        code: '00000',
        message: 'ok',
        data: { issueId: 'legacy', retryAfterSeconds: 60 },
      } as API.EmailCodeResponse;
    });
    const { result } = renderHook(() =>
      useEmailCode(first, sendRegistrationEmailCode),
    );
    await act(async () => {
      await result.current.send(first);
    });
    expect(result.current.expiresAt).toBe(start + 300_000);
  });

  it('aborts a pending request when leaving the registration page', async () => {
    let resolve!: (value: API.EmailCodeResponse) => void;
    vi.mocked(sendRegistrationEmailCode).mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const { result, unmount } = renderHook(() =>
      useEmailCode(first, sendRegistrationEmailCode),
    );
    let pending!: Promise<boolean>;
    await act(async () => {
      pending = result.current.send(first);
    });
    const signal = vi.mocked(sendRegistrationEmailCode).mock.calls[0][1]
      ?.signal;
    unmount();
    expect(signal.aborted).toBe(true);
    resolve(sent('old'));
    expect(await pending).toBe(false);
  });
});
