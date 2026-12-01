import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { history } from '@umijs/max';
import { App } from 'antd';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import {
  resetForgottenPassword,
  sendPasswordResetCode,
} from '@/services/ant-design-pro/api';
import { ensureCsrfToken } from '@/utils/csrf';
import ForgotPassword from './index';

vi.mock('@umijs/max', () => ({ history: { replace: vi.fn(), push: vi.fn() } }));
vi.mock('../components/AuthPage', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@/services/ant-design-pro/api', () => ({
  sendPasswordResetCode: vi.fn(),
  resetForgottenPassword: vi.fn(),
}));
vi.mock('@/utils/csrf', () => ({
  ensureCsrfToken: vi.fn(),
  clearCsrfToken: vi.fn(),
}));

it('requests a purpose-specific code and resets using only the normalized submitting mailbox', async () => {
  vi.mocked(sendPasswordResetCode).mockResolvedValue({
    code: '00000',
    message: '',
    data: {
      issueId: 'reset-issue',
      retryAfterSeconds: 60,
      expiresAt: Date.now() + 300_000,
    },
  });
  vi.mocked(resetForgottenPassword)
    .mockRejectedValueOnce({
      response: { status: 400, data: { code: 'A0130' } },
    })
    .mockResolvedValue({
      code: '00000',
      message: '',
    });
  render(
    <App>
      <ForgotPassword />
    </App>,
  );
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label, { exact: true }), {
      target: { value },
    });
  fill('邮箱', 'Member@Example.org');
  fireEvent.click(screen.getByRole('button', { name: '获取验证码' }));
  await screen.findByText(
    '如果该邮箱可用于找回密码，我们会发送验证码，请查看收件箱。',
  );
  expect(sendPasswordResetCode).toHaveBeenCalledWith(
    { email: 'member@example.org' },
    expect.anything(),
  );
  fill('新密码', 'Password-1234');
  fill('确认新密码', 'Password-1234');
  fill('邮箱', 'other@example.org');
  fill('邮箱验证码', '013456');
  fireEvent.click(screen.getByRole('button', { name: '重置密码' }));
  await screen.findByText('请先为当前邮箱获取验证码');
  expect(resetForgottenPassword).not.toHaveBeenCalled();
  fill('邮箱', 'member@example.org');
  fill('邮箱验证码', '111111');
  fireEvent.click(screen.getByRole('button', { name: '重置密码' }));
  await screen.findByText('验证码错误或已失效，请核对或重新获取。');
  expect(history.replace).not.toHaveBeenCalled();
  fill('邮箱验证码', '013456');
  fireEvent.click(screen.getByRole('button', { name: '重置密码' }));
  await waitFor(() =>
    expect(history.replace).toHaveBeenCalledWith('/user/login'),
  );
  expect(ensureCsrfToken).toHaveBeenCalledTimes(3);
  expect(sendPasswordResetCode).toHaveBeenCalledTimes(1);
  expect(resetForgottenPassword).toHaveBeenCalledWith({
    email: 'member@example.org',
    issueId: 'reset-issue',
    code: '013456',
    newPassword: 'Password-1234',
    confirm: 'Password-1234',
  });
});
