import { request } from '@umijs/max';
import type {
  AdminRole,
  AdminUserQuery,
  AdminUserVO,
  BaseResponse,
  PageResult,
} from './data';

/** 管理端用户列表。GET /api/admin/users（仅管理员 / 超级管理员） */
export async function listAdminUsers(
  params: AdminUserQuery,
): Promise<BaseResponse<PageResult<AdminUserVO>>> {
  return request('/api/admin/users', {
    method: 'GET',
    params: {
      current: params.current,
      pageSize: params.pageSize,
      userid: params.userid?.trim() || undefined,
      nickname: params.nickname?.trim() || undefined,
      role: params.role || undefined,
      status: params.status === undefined || params.status === '' ? undefined : params.status,
    },
  });
}

/**
 * 变更目标用户角色（授予 / 撤销管理员）。
 * POST /api/admin/users/{userid}/role，仅超级管理员可调用。
 */
export async function changeUserRole(
  userid: string,
  role: AdminRole,
): Promise<BaseResponse<null>> {
  return request(`/api/admin/users/${encodeURIComponent(userid)}/role`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    data: { role },
  });
}
