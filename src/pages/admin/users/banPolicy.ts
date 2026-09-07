import type { AdminRole, AdminUserVO } from './data';

/** 前端仅用于禁用明显不合法的操作；最终权限仍由后端数据库角色判定。 */
export const getBanActionDisabledReason = (
  currentRole: AdminRole | undefined,
  currentAccount: string | undefined,
  target: AdminUserVO,
): string => {
  if (target.userid === currentAccount) return '不能操作自己的账号';
  if (target.role === 'super_admin') return '不能封禁或解封超级管理员';
  if (currentRole === 'admin' && target.role !== 'user') {
    return '普通管理员只能操作普通用户';
  }
  if (currentRole !== 'admin' && currentRole !== 'super_admin') {
    return '当前账号没有封禁管理权限';
  }
  if (target.status === 2) return '已注销账号不能执行封禁操作';
  if (target.status !== 0 && target.status !== 1) return '账号状态异常';
  return '';
};
