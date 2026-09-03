// src/pages/search/users/data.d.ts

/**
 * 日常搜索其他用户时对外可见的公开用户信息。
 * 对应后端 GET /api/users/search 返回的 PublicUserVO。
 */
export type PublicUserVO = {
  /** 登录账号（后端 user_account 表的 user_account 字段，JSON 字段名 userid） */
  userid: string;
  /** 昵称 */
  nickname: string;
  /** 头像地址 */
  avatarUrl: string;
};

/** 后端分页结果，ProList 会在页面中将其转换为标准列表数据。 */
export interface PageResult<T> {
  /** 当前页数据 */
  list: T[];
  /** 数据总数 */
  total: number;
}

/** 后端统一响应结构。 */
export interface BaseResponse<T> {
  code: string;
  message: string;
  data: T;
}

/** GET /api/users/search 的查询参数，与 ProList 表单字段保持一致。 */
export type UserSearchParams = {
  current?: number;
  pageSize?: number;
  /** 按登录账号精确查询 */
  userid?: string;
  /** 按昵称模糊查询 */
  nickname?: string;
};
