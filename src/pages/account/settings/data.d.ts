// src/pages/account/settings/data.d.ts

/** 性别：0 未知，1 男，2 女 */
export type Gender = 0 | 1 | 2;

/** 账号状态：0 正常，1 禁用，2 注销 */
export type AccountStatus = 0 | 1 | 2;

/** 角色（access，与后端 /api/currentUser 一致） */
export type RoleAccess = 'user' | 'admin' | 'super_admin';

/** GET /api/account/profile 返回的个人资料。 */
export interface AccountProfile {
  /** 登录账号 */
  userid: string;
  /** 昵称 */
  name: string;
  /** 头像 URL */
  avatar: string;
  access: RoleAccess;
  gender: Gender;
  status: AccountStatus;
  phone: string | null;
  email: string | null;
  /** 注册时间，YYYY-MM-DD HH:mm:ss */
  createdAt: string;
  /** 最后登录时间，YYYY-MM-DD HH:mm:ss 或 null */
  lastLoginAt: string | null;
}

/** PATCH /api/account/profile 请求体（至少一项）。 */
export interface UpdateProfileParams {
  userid?: string;
  nickname?: string;
  gender?: Gender;
  avatarUrl?: string;
}

/** POST /api/account/password 请求体。 */
export interface ChangePasswordParams {
  oldPassword: string;
  newPassword: string;
  confirm: string;
}

/** 统一响应结构。 */
export interface BaseResponse<T> {
  code: string;
  message: string;
  data: T;
}
