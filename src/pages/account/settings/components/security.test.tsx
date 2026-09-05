import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from 'antd';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteAccount } from '@/services/ant-design-pro/api';
import SecurityView from './security';

const mocks = vi.hoisted(() => ({
  historyReplace: vi.fn(),
  setInitialState: vi.fn(),
}));

vi.mock('@umijs/max', () => ({
  history: {
    replace: mocks.historyReplace,
  },
  useModel: () => ({
    setInitialState: mocks.setInitialState,
  }),
}));

vi.mock('@/services/ant-design-pro/api', () => ({
  deleteAccount: vi.fn(),
}));

vi.mock('@/utils/csrf', () => ({
  ensureCsrfToken: vi.fn().mockResolvedValue(undefined),
  clearCsrfToken: vi.fn(),
}));

vi.mock('../service', () => ({
  changePassword: vi.fn(),
}));

describe('SecurityView account deletion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(deleteAccount).mockResolvedValue({
      code: '00000',
      message: '成功',
      data: {},
    });
  });

  it('requires password and the DELETE confirmation word', async () => {
    render(
      <App>
        <SecurityView />
      </App>,
    );

    fireEvent.click(screen.getByRole('button', { name: '注销账号' }));
    expect(await screen.findByText('该操作不可撤销')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('用于验证账号所有权'), {
      target: { value: 'password123' },
    });
    fireEvent.change(screen.getByPlaceholderText('DELETE'), {
      target: { value: 'delete' },
    });
    fireEvent.click(screen.getByRole('button', { name: '永久注销' }));

    expect(await screen.findByText('确认词必须为 DELETE')).toBeInTheDocument();
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it('submits the current password and confirmation then returns to login', async () => {
    render(
      <App>
        <SecurityView />
      </App>,
    );

    fireEvent.click(screen.getByRole('button', { name: '注销账号' }));
    fireEvent.change(screen.getByPlaceholderText('用于验证账号所有权'), {
      target: { value: 'password123' },
    });
    fireEvent.change(screen.getByPlaceholderText('DELETE'), {
      target: { value: 'DELETE' },
    });
    fireEvent.click(screen.getByRole('button', { name: '永久注销' }));

    await waitFor(() => {
      expect(deleteAccount).toHaveBeenCalledWith({
        password: 'password123',
        confirmation: 'DELETE',
      });
    });
    expect(mocks.setInitialState).toHaveBeenCalledOnce();
    expect(mocks.historyReplace).toHaveBeenCalledWith('/user/login');
  });
});
