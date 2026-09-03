import { request } from '@umijs/max';
import type {
  BaseResponse,
  PageResult,
  PublicUserVO,
  UserSearchParams,
} from './data.d';

/**
 * 日常搜索其他用户，仅返回公开字段（ID、昵称、头像）。
 * GET /api/users/search
 */
export async function searchUsers(params: UserSearchParams) {
  return request<BaseResponse<PageResult<PublicUserVO>>>('/api/users/search', {
    method: 'GET',
    params: {
      current: params.current,
      pageSize: params.pageSize,
      userid: params.userid,
      // 空白昵称不传参，避免后端收到空字符串。
      nickname: params.nickname?.trim() || undefined,
    },
  });
}
