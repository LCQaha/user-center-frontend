import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { App } from 'antd';
import { expect, it, vi } from 'vitest';
import BindingView from './binding';

vi.mock('../service', () => ({
  getProfile: vi.fn(),
  bindPhone: vi.fn(),
  unbindPhone: vi.fn(),
}));
vi.mock('@/services/ant-design-pro/api', () => ({}));

it.each([
  ['member@example.org', '更换邮箱'],
  [null, '绑定'],
] as const)('offers only the applicable mailbox action for %s', (email, label) => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  });
  client.setQueryData(['account-profile'], { email });
  render(
    <App>
      <QueryClientProvider client={client}>
        <BindingView />
      </QueryClientProvider>
    </App>,
  );
  const row = screen.getByText('绑定邮箱', { exact: true }).closest('li');
  if (!row) throw new Error('缺少邮箱绑定条目');
  const actions = within(row).getAllByRole('button');
  expect(actions).toHaveLength(1);
  expect(actions[0]).toHaveTextContent(label);
});
