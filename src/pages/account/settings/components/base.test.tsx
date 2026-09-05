import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from 'antd';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountProfile } from '../data';
import * as service from '../service';
import BaseView from './base';

vi.mock('@umijs/max', () => ({
  useModel: () => ({
    initialState: { fetchUserInfo: vi.fn().mockResolvedValue(undefined) },
    setInitialState: vi.fn(),
  }),
}));

vi.mock('@/utils/csrf', () => ({
  ensureCsrfToken: vi.fn().mockResolvedValue(undefined),
  clearCsrfToken: vi.fn(),
}));

vi.mock('@/utils/gravatar', () => ({
  GRAVATAR_STYLES: [{ value: 'identicon', label: '几何方块' }],
  buildGravatarUrl: (options: { identifier: string }) =>
    `https://gravatar.test/${encodeURIComponent(options.identifier)}`,
}));

vi.mock('../service', () => ({
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
}));

const profile: AccountProfile = {
  userid: 'zhangsan',
  name: '张三',
  avatar: 'http://example.test/avatar.png',
  access: 'user',
  gender: 1,
  status: 0,
  phone: null,
  email: 'zhangsan@example.com',
  createdAt: '2026-01-01 10:00:00',
  lastLoginAt: null,
};

const renderView = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <App>
        <BaseView />
      </App>
    </QueryClientProvider>,
  );
};

describe('BaseView profile edit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(service.getProfile).mockResolvedValue({
      code: '00000',
      message: '成功',
      data: { ...profile },
    });
    vi.mocked(service.updateProfile).mockResolvedValue({
      code: '00000',
      message: '成功',
      data: null,
    });
  });

  it('loads and displays profile fields', async () => {
    renderView();

    expect(await screen.findByDisplayValue('张三')).toBeInTheDocument();
    expect(screen.getByDisplayValue('zhangsan')).toBeInTheDocument();
    expect(screen.getByText('未知')).toBeInTheDocument();
    expect(screen.getAllByText('男')).toHaveLength(2);
    expect(screen.getByText('女')).toBeInTheDocument();
    expect(screen.getByText('zhangsan@example.com')).toBeInTheDocument();
    expect(screen.getByText('2026-01-01 10:00')).toBeInTheDocument();
  });

  it('submits account, nickname and gender changes', async () => {
    renderView();
    await screen.findByDisplayValue('张三');

    const accountInput = screen.getByDisplayValue('zhangsan');
    fireEvent.change(accountInput, { target: { value: 'zhangsan_new' } });
    const nicknameInput = screen.getByDisplayValue('张三');
    fireEvent.change(nicknameInput, { target: { value: '张三丰' } });
    fireEvent.click(screen.getByRole('button', { name: '保存修改' }));

    await waitFor(() => {
      expect(service.updateProfile).toHaveBeenCalledWith({
        userid: 'zhangsan_new',
        nickname: '张三丰',
        gender: 1,
      });
    });
  });
});
