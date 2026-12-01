import { getRequestInstance } from '@@/plugin-request/request';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { App, ConfigProvider } from 'antd';
import { expect, it, vi } from 'vitest';
import { innerProvider, rootContainer } from './app';
import EmailBindingDialog from './pages/account/settings/components/EmailBindingDialog';
import { errorConfig } from './requestErrorConfig';

vi.mock('umi', () => ({ ApplyPluginsType: { modify: 'modify' } }));
vi.mock('@@/core/plugin', () => ({
  getPluginManager: () => ({ applyPlugins: () => errorConfig }),
}));
vi.mock('@umijs/max', async () => ({
  request: (await import('@@/plugin-request/request')).request,
}));
vi.mock('@/components', () => ({
  OfflineBanner: () => null,
  ErrorBoundary: ({ children }: React.PropsWithChildren) => children,
}));

it('keeps the HTTP 400 response available to the binding form after global feedback', async () => {
  const server = createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-TOKEN');
    if (req.method === 'OPTIONS') {
      res.writeHead(204).end();
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/api/account/email') {
      res.writeHead(400).end(
        JSON.stringify({
          code: 'A0130',
          message: '验证码错误或已失效',
          data: null,
        }),
      );
      return;
    }
    const data =
      req.url === '/api/auth/csrf'
        ? { headerName: 'X-CSRF-TOKEN', token: 'fixture' }
        : {
            issueId: 'fixture',
            retryAfterSeconds: 60,
            expiresAt: Date.now() + 300_000,
          };
    res.end(JSON.stringify({ code: '00000', data }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const client = getRequestInstance();
  const baseURL = client.defaults.baseURL;
  client.defaults.baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    // Umi builds inner providers first, with the application's plugin before the antd plugin.
    render(
      rootContainer(
        <ConfigProvider theme={{ token: { motion: false } }}>
          <App>
            {innerProvider(
              <EmailBindingDialog
                replacing
                close={vi.fn()}
                onSuccess={vi.fn()}
              />,
            )}
          </App>
        </ConfigProvider>,
      ),
    );
    const dialog = within(screen.getByRole('dialog'));
    fireEvent.change(dialog.getByLabelText('当前密码'), {
      target: { value: 'test-password' },
    });
    fireEvent.change(dialog.getByLabelText('新邮箱'), {
      target: { value: 'new@example.test' },
    });
    fireEvent.click(dialog.getByRole('button', { name: '获取验证码' }));
    await dialog.findByText('请查看邮箱中的验证码，如未收到可检查垃圾邮件。');
    fireEvent.change(dialog.getByLabelText('邮箱验证码'), {
      target: { value: '111111' },
    });
    fireEvent.click(dialog.getByRole('button', { name: '更换邮箱' }));
    expect(
      await dialog.findByText('验证码错误或已失效，请核对或重新获取。'),
    ).toBeVisible();
  } finally {
    client.defaults.baseURL = baseURL;
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
