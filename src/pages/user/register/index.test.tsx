import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from 'antd';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  register,
  sendRegistrationEmailCode,
} from '@/services/ant-design-pro/api';
import Register from './index';

vi.mock('@umijs/max', () => ({
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage: string }) =>
      defaultMessage,
  }),
  history: { push: vi.fn() },
}));
vi.mock('../components/AuthPage', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@/services/ant-design-pro/api', () => ({
  register: vi.fn(),
  sendRegistrationEmailCode: vi.fn(),
}));
vi.mock('@/utils/csrf', () => ({ ensureCsrfToken: vi.fn() }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it('registers with the challenge for the submitted email and preserves a leading zero', async () => {
  vi.mocked(sendRegistrationEmailCode).mockResolvedValue({
    code: '00000',
    message: '',
    data: {
      issueId: 'first-issue',
      retryAfterSeconds: 60,
      expiresAt: Date.now() + 300_000,
    },
  });
  vi.mocked(register).mockResolvedValue({
    code: '00000',
    message: '',
    data: {
      status: 'ok',
      currentAuthority: 'user',
      type: 'account',
      username: '100001',
    },
  });
  render(
    <App>
      <QueryClientProvider client={new QueryClient()}>
        <Register />
      </QueryClientProvider>
    </App>,
  );
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label, { exact: true }), {
      target: { value },
    });
  fill('邮箱', 'First@Example.com');
  fireEvent.click(screen.getByRole('button', { name: '获取验证码' }));
  await screen.findByText('请查看邮箱中的验证码，如未收到可检查垃圾邮件。');
  expect(sendRegistrationEmailCode).toHaveBeenCalledWith(
    { email: 'first@example.com' },
    expect.anything(),
  );
  fill('昵称', 'Test');
  fill('密码', 'Password123');
  fill('确认密码', 'Password123');
  fill('邮箱验证码', '012345');
  fill('邮箱', 'second@example.com');
  expect(screen.getByLabelText('邮箱验证码')).toHaveValue('');
  fill('邮箱验证码', '012345');
  const submit = screen.getByRole('button', { name: /注\s*册/ });
  fireEvent.click(submit);
  await screen.findByText('请先为当前邮箱获取验证码');
  expect(register).not.toHaveBeenCalled();
  fill('邮箱', 'First@Example.com');
  fill('邮箱验证码', '012345');
  fireEvent.click(submit);
  await waitFor(() =>
    expect(register).toHaveBeenCalledWith({
      email: 'first@example.com',
      issueId: 'first-issue',
      code: '012345',
      nickname: 'Test',
      username: undefined,
      password: 'Password123',
      confirm: 'Password123',
    }),
  );
});

it('warns on expiry, blocks submitting the old code, and allows registering after resend', async () => {
  const start = Date.now();
  const clock = vi.spyOn(Date, 'now').mockReturnValue(start);
  vi.mocked(sendRegistrationEmailCode)
    .mockResolvedValueOnce({
      code: '00000',
      message: '',
      data: {
        issueId: 'old',
        retryAfterSeconds: 0,
        expiresAt: start + 300_000,
      },
    })
    .mockResolvedValueOnce({
      code: '00000',
      message: '',
      data: {
        issueId: 'new',
        retryAfterSeconds: 60,
        expiresAt: start + 600_000,
      },
    });
  vi.mocked(register).mockResolvedValue({
    code: '00000',
    message: '',
    data: {
      status: 'ok',
      currentAuthority: 'user',
      type: 'account',
      username: '100002',
    },
  });
  render(
    <App>
      <QueryClientProvider client={new QueryClient()}>
        <Register />
      </QueryClientProvider>
    </App>,
  );
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label, { exact: true }), {
      target: { value },
    });
  fill('昵称', 'Test');
  fill('密码', 'Password123');
  fill('确认密码', 'Password123');
  fill('邮箱', 'expiry@example.com');
  fireEvent.click(screen.getByRole('button', { name: '获取验证码' }));
  await screen.findByText('请查看邮箱中的验证码，如未收到可检查垃圾邮件。');
  fill('邮箱验证码', '012345');
  clock.mockReturnValue(start + 300_000);
  const submit = screen.getByRole('button', { name: /注\s*册/ });
  fireEvent.click(submit);
  await screen.findByText('验证码已过期，请重新获取。');
  expect(register).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '获取验证码' }));
  await waitFor(() =>
    expect(screen.getByLabelText('邮箱验证码')).toHaveValue(''),
  );
  await waitFor(() =>
    expect(
      screen.queryByText('验证码已过期，请重新获取。'),
    ).not.toBeInTheDocument(),
  );
  fill('邮箱验证码', '051234');
  fireEvent.click(submit);
  await waitFor(() =>
    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'expiry@example.com',
        issueId: 'new',
        code: '051234',
      }),
    ),
  );
});
