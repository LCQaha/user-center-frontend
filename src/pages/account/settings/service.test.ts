import { request } from '@umijs/max';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bindEmail,
  bindPhone,
  changePassword,
  getProfile,
  unbindEmail,
  unbindPhone,
  updateProfile,
} from './service';

vi.mock('@umijs/max', () => ({
  request: vi.fn(),
}));

describe('account settings service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(request).mockResolvedValue({
      code: '00000',
      message: '成功',
      data: null,
    });
  });

  it('getProfile requests GET /api/account/profile', async () => {
    await getProfile();
    expect(request).toHaveBeenCalledWith('/api/account/profile', {
      method: 'GET',
    });
  });

  it('updateProfile sends PATCH with json body', async () => {
    await updateProfile({
      userid: 'zhangsan',
      nickname: '张三',
      gender: 1,
      avatarUrl: 'http://a',
    });
    expect(request).toHaveBeenCalledWith('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      data: {
        userid: 'zhangsan',
        nickname: '张三',
        gender: 1,
        avatarUrl: 'http://a',
      },
    });
  });

  it('changePassword posts to /api/account/password', async () => {
    await changePassword({
      oldPassword: 'old-pass',
      newPassword: 'new-pass-123',
      confirm: 'new-pass-123',
    });
    expect(request).toHaveBeenCalledWith('/api/account/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: {
        oldPassword: 'old-pass',
        newPassword: 'new-pass-123',
        confirm: 'new-pass-123',
      },
    });
  });

  it('bindPhone posts to /api/account/phone', async () => {
    await bindPhone('13812345678');
    expect(request).toHaveBeenCalledWith('/api/account/phone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: { phone: '13812345678' },
    });
  });

  it('unbindPhone deletes /api/account/phone', async () => {
    await unbindPhone();
    expect(request).toHaveBeenCalledWith('/api/account/phone', {
      method: 'DELETE',
    });
  });

  it('bindEmail posts to /api/account/email', async () => {
    await bindEmail('a@b.com');
    expect(request).toHaveBeenCalledWith('/api/account/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: { email: 'a@b.com' },
    });
  });

  it('unbindEmail deletes /api/account/email', async () => {
    await unbindEmail();
    expect(request).toHaveBeenCalledWith('/api/account/email', {
      method: 'DELETE',
    });
  });
});
