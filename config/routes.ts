/**
 * 应用路由只保留已经接入后端的业务页面、异常页与显式保留的测试页。
 */
export default [
  {
    path: '/user',
    layout: false,
    routes: [
      {
        path: '/user/login',
        name: 'login',
        component: './user/login',
      },
      {
        path: '/user',
        redirect: '/user/login',
      },
      {
        path: '/user/forgot-password',
        component: './user/forgot-password',
      },
      {
        path: '/user/register-result',
        name: 'register-result',
        icon: 'checkCircle',
        component: './user/register-result',
      },
      {
        path: '/user/register',
        name: 'register',
        icon: 'userAdd',
        component: './user/register',
      },
      {
        path: '/user/*',
        name: '404',
        component: './exception/404',
      },
    ],
  },
  {
    path: '/welcome',
    name: 'welcome',
    icon: 'home',
    component: './Welcome',
  },
  {
    path: '/admin',
    name: 'admin',
    icon: 'crown',
    access: 'canAdmin',
    routes: [
      {
        path: '/admin',
        redirect: '/admin/users',
      },
      {
        path: '/admin/users',
        name: 'users',
        icon: 'team',
        component: './admin/users',
      },
    ],
  },
  {
    path: '/account/settings',
    name: 'account-settings',
    icon: 'setting',
    component: './account/settings',
  },
  {
    path: '/account',
    redirect: '/account/settings',
    hideInMenu: true,
  },
  {
    path: '/search/users',
    name: 'user-search',
    icon: 'team',
    component: './search/users',
  },
  {
    path: '/exception',
    name: 'exception',
    icon: 'warning',
    hideInMenu: true,
    routes: [
      {
        path: '/exception',
        redirect: '/exception/403',
      },
      {
        path: '/exception/403',
        name: '403',
        icon: 'stop',
        component: './exception/403',
      },
      {
        path: '/exception/404',
        name: '404',
        icon: 'warning',
        component: './exception/404',
      },
      {
        path: '/exception/500',
        name: '500',
        icon: 'bug',
        component: './exception/500',
      },
    ],
  },
  {
    path: '/test/*',
    layout: false,
    component: './test',
  },
  {
    path: '/',
    redirect: '/welcome',
  },
  {
    path: '/*',
    component: './exception/404',
  },
];
