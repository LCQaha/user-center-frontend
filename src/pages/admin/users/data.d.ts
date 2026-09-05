// src/pages/admin/users/data.d.ts

export type AdminRole = 'user' | 'admin' | 'super_admin';

/** GET /api/admin/users 返回的管理视图用户行（不包含手机/邮箱等隐私字段）。 */
export interface AdminUserVO {
  /** 登录账号 */
  userid: string;
  nickname: string;
  avatarUrl: string;
  /** 0 未知，1 男，2 女 */
  gender: number;
  role: AdminRole;
  /** 0 正常，1 禁用，2 注销 */
  status: number;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminUserQuery {
  current?: number;
  pageSize?: number;
  /** 账号精确查询 */
  userid?: string;
  /** 昵称模糊查询 */
  nickname?: string;
  role?: AdminRole | '';
  status?: number | '';
}

export interface PageResult<T> {
  list: T[];
  total: number;
}

export interface BaseResponse<T> {
  code: string;
  message: string;
  data: T;
}
