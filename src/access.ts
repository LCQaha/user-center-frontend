/**
 * @see https://umijs.org/docs/max/access#access
 *
 * 角色口径与后端保持一致：
 *  - user：普通用户，只有公开搜索界面；
 *  - admin：管理员，可访问管理后台；
 *  - super_admin：超级管理员，拥有全部管理权限（含角色授予）。
 * */
export default function access(
  initialState: { currentUser?: API.CurrentUser } | undefined,
) {
  const { currentUser } = initialState ?? {};
  const accessValue = currentUser?.access;
  return {
    canAdmin: accessValue === 'admin' || accessValue === 'super_admin',
    canSuper: accessValue === 'super_admin',
  };
}
