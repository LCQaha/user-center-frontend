import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { App } from 'antd';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  confirmBindingEmail,
  sendBindingEmailCode,
} from '@/services/ant-design-pro/api';
import EmailBindingDialog from './EmailBindingDialog';

vi.mock('@/services/ant-design-pro/api', () => ({
  sendBindingEmailCode: vi.fn(),
  confirmBindingEmail: vi.fn(),
}));
vi.mock('@/utils/csrf', () => ({ ensureCsrfToken: vi.fn() }));
beforeEach(() => vi.resetAllMocks());
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label, { exact: true }), {
    target: { value },
  });

it.each([
  { replacing: false, emailLabel: '邮箱', action: '绑定邮箱' },
  { replacing: true, emailLabel: '新邮箱', action: '更换邮箱' },
])('$action requires the password and the code sent to the new address', async ({
  replacing,
  emailLabel,
  action,
}) => {
  const close = vi.fn();
  const refresh = vi.fn().mockResolvedValue(undefined);
  const recipient = 'new@example.org';
  vi.mocked(sendBindingEmailCode).mockResolvedValue({
    code: '00000',
    message: '',
    data: {
      issueId: 'bind-issue',
      retryAfterSeconds: 60,
      expiresAt: Date.now() + 300_000,
    },
  });
  vi.mocked(confirmBindingEmail)
    .mockRejectedValueOnce({
      name: 'BizError',
      info: { code: 'A0130' },
    })
    .mockResolvedValue({
      code: '00000',
      message: '',
    });
  render(
    <App>
      <EmailBindingDialog
        replacing={replacing}
        close={close}
        onSuccess={refresh}
      />
    </App>,
  );
  fill(emailLabel, recipient);
  const send = screen.getByRole('button', { name: '获取验证码' });
  fireEvent.click(send);
  await screen.findByText('请输入当前密码');
  expect(sendBindingEmailCode).not.toHaveBeenCalled();
  fill('当前密码', 'Current-Pass');
  fireEvent.click(send);
  await screen.findByText('请查看邮箱中的验证码，如未收到可检查垃圾邮件。');
  expect(sendBindingEmailCode).toHaveBeenCalledWith(
    { email: recipient, password: 'Current-Pass' },
    expect.anything(),
  );
  const confirm = within(screen.getByRole('dialog')).getByRole('button', {
    name: action,
  });
  fill('邮箱验证码', '111111');
  fireEvent.click(confirm);
  await screen.findByText('验证码错误或已失效，请核对或重新获取。');
  expect(close).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
  fill('邮箱验证码', '012345');
  fireEvent.click(confirm);
  await waitFor(() => expect(close).toHaveBeenCalled());
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(confirmBindingEmail).toHaveBeenCalledWith({
    email: recipient,
    password: 'Current-Pass',
    issueId: 'bind-issue',
    code: '012345',
  });
});
