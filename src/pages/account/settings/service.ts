import { request } from '@umijs/max';
import type {
  AccountProfile,
  BaseResponse,
  ChangePasswordParams,
  UpdateProfileParams,
} from './data';

/** 获取当前登录用户的个人资料。GET /api/account/profile */
export async function getProfile(): Promise<BaseResponse<AccountProfile>> {
  return request('/api/account/profile', { method: 'GET' });
}

/** 更新账号 / 昵称 / 性别 / 头像。PATCH /api/account/profile */
export async function updateProfile(
  body: UpdateProfileParams,
): Promise<BaseResponse<null>> {
  return request('/api/account/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    data: body,
  });
}

/** 修改密码。POST /api/account/password */
export async function changePassword(
  body: ChangePasswordParams,
): Promise<BaseResponse<null>> {
  return request('/api/account/password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    data: body,
  });
}

/** 绑定手机号。POST /api/account/phone */
export async function bindPhone(phone: string): Promise<BaseResponse<null>> {
  return request('/api/account/phone', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    data: { phone },
  });
}

/** 解绑手机号。DELETE /api/account/phone */
export async function unbindPhone(): Promise<BaseResponse<null>> {
  return request('/api/account/phone', { method: 'DELETE' });
}

/** 绑定邮箱。POST /api/account/email */
export async function bindEmail(email: string): Promise<BaseResponse<null>> {
  return request('/api/account/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    data: { email },
  });
}

/** 解绑邮箱。DELETE /api/account/email */
export async function unbindEmail(): Promise<BaseResponse<null>> {
  return request('/api/account/email', { method: 'DELETE' });
}
