import { describe, expect, it } from 'vitest';
import { getBanActionDisabledReason } from './banPolicy';
import type { AdminRole, AdminUserVO } from './data';

const user = (role: AdminRole, status = 0): AdminUserVO => ({
  userid: 'target',
  nickname: '目标用户',
  avatarUrl: '/avatar.png',
  gender: 0,
  role,
  status,
  createdAt: '2026-09-06 08:00:00',
  lastLoginAt: null,
});

describe('administrator ban policy', () => {
  it('allows an administrator to manage an ordinary user', () => {
    expect(getBanActionDisabledReason('admin', 'admin', user('user'))).toBe('');
  });

  it('prevents an administrator from managing another administrator', () => {
    expect(getBanActionDisabledReason('admin', 'admin', user('admin'))).toBe(
      '普通管理员只能操作普通用户',
    );
  });

  it('allows a super administrator to manage an administrator', () => {
    expect(
      getBanActionDisabledReason('super_admin', 'super', user('admin')),
    ).toBe('');
  });

  it('prevents all roles from managing a super administrator', () => {
    expect(
      getBanActionDisabledReason('super_admin', 'super', user('super_admin')),
    ).toBe('不能封禁或解封超级管理员');
  });

  it('prevents self-management and cancelled-account operations', () => {
    expect(getBanActionDisabledReason('admin', 'target', user('user'))).toBe(
      '不能操作自己的账号',
    );
    expect(getBanActionDisabledReason('admin', 'admin', user('user', 2))).toBe(
      '已注销账号不能执行封禁操作',
    );
  });
});
