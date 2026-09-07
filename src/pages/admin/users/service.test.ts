import { request } from '@umijs/max';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { banUser, listBanRecords, unbanUser } from './service';

vi.mock('@umijs/max', () => ({ request: vi.fn() }));

describe('administrator ban service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('posts a ban request to the encoded account path', async () => {
    vi.mocked(request).mockResolvedValue({ code: '00000', data: null });

    await banUser('user/name', {
      reason: '违规内容',
      endAt: '2026-09-13T08:00:00',
    });

    expect(request).toHaveBeenCalledWith('/api/admin/users/user%2Fname/ban', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: {
        reason: '违规内容',
        endAt: '2026-09-13T08:00:00',
      },
    });
  });

  it('posts an unban reason', async () => {
    vi.mocked(request).mockResolvedValue({ code: '00000', data: null });

    await unbanUser('target', { reason: '申诉通过' });

    expect(request).toHaveBeenCalledWith('/api/admin/users/target/unban', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: { reason: '申诉通过' },
    });
  });

  it('gets the complete ban history', async () => {
    vi.mocked(request).mockResolvedValue({ code: '00000', data: [] });

    await listBanRecords('target');

    expect(request).toHaveBeenCalledWith(
      '/api/admin/users/target/ban-records',
      { method: 'GET' },
    );
  });
});
