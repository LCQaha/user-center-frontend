import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { LoginForm, ProFormText } from '@ant-design/pro-components';
import { FormattedMessage, history, useIntl, useLocation } from '@umijs/max';
import { Alert, App, Button } from 'antd';
import React from 'react';
import { login } from '@/services/ant-design-pro/api';
import {
  clearCsrfToken,
  ensureCsrfToken,
  markBackendUnreachable,
} from '@/utils/csrf';
import { isBackendUnreachableError } from '@/utils/requestError';
import { sessionNotice } from '@/utils/sessionRedirect';
import AuthPage from '../components/AuthPage';
import { showLoginError } from './loginError';

/**
 * Validate redirect URL to prevent open redirect attacks.
 * Only allow same-origin relative paths starting with '/'.
 */
const getSafeRedirectUrl = (redirect: string | null): string => {
  if (!redirect?.startsWith('/')) return '/';

  if (redirect.startsWith('//')) return '/';

  try {
    const parsed = new URL(redirect, window.location.origin);
    if (parsed.origin !== window.location.origin) return '/';
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/';
  }
};

const Login: React.FC = () => {
  const { message } = App.useApp();
  const intl = useIntl();
  const { search } = useLocation();
  const notice = sessionNotice(
    new URLSearchParams(search).get('sessionReason'),
  );

  const handleSubmit = async (values: API.LoginParams) => {
    try {
      // 登录属于写请求：先向后端取一次 CSRF 令牌
      await ensureCsrfToken(true);
      // 登录失败由当前页面统一展示，避免全局处理器与页面重复提示，
      // 同时确保后端以 HTTP 401 返回 A0210 时也一定有可见反馈。
      const response = await login(
        { ...values, type: 'account' },
        { skipErrorHandler: true },
      );
      const loginResult = response.data;
      if (response.code === '00000' && loginResult?.status === 'ok') {
        // 登录后服务端会作废旧令牌，清空缓存，后续写请求自动重新获取
        clearCsrfToken();
        const defaultLoginSuccessMessage = intl.formatMessage({
          id: 'pages.login.success',
          defaultMessage: '登录成功！',
        });
        message.success(defaultLoginSuccessMessage);
        const urlParams = new URLSearchParams(history.location.search);
        const redirectUrl = getSafeRedirectUrl(urlParams.get('redirect'));
        // 跳转后的应用初始化会查询一次 currentUser；跳转前不再重复预取。
        history.replace(redirectUrl);
        window.location.reload();
        return;
      }

      message.error('登录响应格式异常，请稍后重试');
    } catch (error) {
      // 业务错误、HTTP 错误和网络错误由全局请求拦截器统一提示；
      // 后端未启动/网关超时等场景，AuthPage 顶部横幅会持续展示。
      if (isBackendUnreachableError(error)) {
        markBackendUnreachable();
        return;
      }
      showLoginError(error, message);
    }
  };

  return (
    <AuthPage
      pageTitle={intl.formatMessage({
        id: 'menu.login',
        defaultMessage: '登录页',
      })}
    >
      <LoginForm
        contentStyle={{
          minWidth: 280,
          maxWidth: '75vw',
        }}
        logo={<img alt="logo" src="/logo.svg" />}
        title="User Center"
        subTitle="账户与权限管理"
        actions={[
          <Button
            key="forgot"
            type="link"
            onClick={() => history.push('/user/forgot-password')}
          >
            <FormattedMessage
              id="pages.login.forgotPassword"
              defaultMessage="忘记密码"
            />
          </Button>,
          <span key="register-prompt">还没有账号？</span>,
          <Button
            key="register"
            type="link"
            onClick={() => history.push('/user/register')}
          >
            <FormattedMessage
              id="pages.login.registerAccount"
              defaultMessage="立即注册"
            />
          </Button>,
        ]}
        onFinish={async (values) => {
          await handleSubmit(values as API.LoginParams);
        }}
      >
        {notice && <Alert type="warning" showIcon title={notice} />}
        <ProFormText
          name="username"
          fieldProps={{
            autoComplete: 'username',
            size: 'large',
            prefix: <UserOutlined />,
          }}
          placeholder={intl.formatMessage({
            id: 'pages.login.username.placeholder',
            defaultMessage: '请输入账号或邮箱',
          })}
          rules={[
            {
              required: true,
              message: (
                <FormattedMessage
                  id="pages.login.username.required"
                  defaultMessage="请输入账号或邮箱"
                />
              ),
            },
          ]}
        />
        <ProFormText.Password
          name="password"
          fieldProps={{
            autoComplete: 'current-password',
            size: 'large',
            prefix: <LockOutlined />,
          }}
          placeholder={intl.formatMessage({
            id: 'pages.login.password.placeholder',
            defaultMessage: '请输入密码',
          })}
          rules={[
            {
              required: true,
              message: (
                <FormattedMessage
                  id="pages.login.password.required"
                  defaultMessage="请输入密码！"
                />
              ),
            },
          ]}
        />
      </LoginForm>
    </AuthPage>
  );
};

export default Login;
