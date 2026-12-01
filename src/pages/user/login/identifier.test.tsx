import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { history } from '@umijs/max';
import { App } from 'antd';
import type { ReactNode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { login } from '@/services/ant-design-pro/api';
import { clearCsrfToken, ensureCsrfToken } from '@/utils/csrf';
import Login from './index';

vi.mock('@umijs/max', () => ({
  FormattedMessage: ({ defaultMessage }: { defaultMessage: string }) =>
    defaultMessage,
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage: string }) =>
      defaultMessage,
  }),
  useLocation: () => ({ search: '' }),
  history: { location: { search: '' }, replace: vi.fn() },
}));
vi.mock('../components/AuthPage', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@/services/ant-design-pro/api', () => ({ login: vi.fn() }));
vi.mock('@/utils/csrf', () => ({
  ensureCsrfToken: vi.fn(),
  clearCsrfToken: vi.fn(),
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it.each([
  '100001',
  'AccountName',
  'Reader+Work@Example.com',
])('logs in with %s and the existing password using the shared field', async (identifier) => {
  vi.spyOn(window.location, 'reload').mockImplementation(() => {});
  vi.mocked(login).mockResolvedValue({
    code: '00000',
    message: '',
    data: { status: 'ok', type: 'account', currentAuthority: 'user' },
  });
  render(
    <App>
      <Login />
    </App>,
  );
  fireEvent.change(screen.getByPlaceholderText('请输入账号或邮箱'), {
    target: { value: identifier },
  });
  fireEvent.change(screen.getByPlaceholderText('请输入密码'), {
    target: { value: 'UserPassword123' },
  });
  fireEvent.click(screen.getByRole('button', { name: /登\s*录|log\s*in/i }));
  await waitFor(() => expect(history.replace).toHaveBeenCalledWith('/'));
  expect(ensureCsrfToken).toHaveBeenCalledWith(true);
  expect(login).toHaveBeenCalledWith(
    { username: identifier, password: 'UserPassword123', type: 'account' },
    { skipErrorHandler: true },
  );
  expect(clearCsrfToken).toHaveBeenCalledOnce();
});
