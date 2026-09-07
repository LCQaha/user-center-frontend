import { request } from '@umijs/max';
import type {
  AdminBanRecord,
  AdminRole,
  AdminUserQuery,
  AdminUserVO,
  BanUserRequest,
  BaseResponse,
  PageResult,
  UnbanUserRequest,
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
      status:
        params.status === undefined || params.status === ''
          ? undefined
          : params.status,
    },
  });
}

/** 封禁目标账号；普通管理员只能封禁普通用户。 */
export async function banUser(
  userid: string,
  data: BanUserRequest,
): Promise<BaseResponse<null>> {
  return request(`/api/admin/users/${encodeURIComponent(userid)}/ban`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    data,
  });
}

/** 手动解除目标账号当前生效的封禁。 */
export async function unbanUser(
  userid: string,
  data: UnbanUserRequest,
): Promise<BaseResponse<null>> {
  return request(`/api/admin/users/${encodeURIComponent(userid)}/unban`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    data,
  });
}

/** 查询目标账号的全部封禁审计记录。 */
export async function listBanRecords(
  userid: string,
): Promise<BaseResponse<AdminBanRecord[]>> {
  return request(`/api/admin/users/${encodeURIComponent(userid)}/ban-records`, {
    method: 'GET',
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
