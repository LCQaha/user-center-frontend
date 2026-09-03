import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { LoginForm, ProFormText } from '@ant-design/pro-components';
import { FormattedMessage, history, useIntl, useModel } from '@umijs/max';
import { App, Button } from 'antd';
import React, { startTransition } from 'react';
import { login } from '@/services/ant-design-pro/api';
import AuthPage from '../components/AuthPage';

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
  const { initialState, setInitialState } = useModel('@@initialState');
  const { message } = App.useApp();
  const intl = useIntl();

  const fetchUserInfo = async () => {
    const userInfo = await initialState?.fetchUserInfo?.();
    if (userInfo) {
      startTransition(() => {
        setInitialState((s) => ({
          ...s,
          currentUser: userInfo,
        }));
      });
    }
  };

  const handleSubmit = async (values: API.LoginParams) => {
    try {
      const response = await login({ ...values, type: 'account' });
      const loginResult = response.data;
      if (response.code === '00000' && loginResult?.status === 'ok') {
        const defaultLoginSuccessMessage = intl.formatMessage({
          id: 'pages.login.success',
          defaultMessage: '登录成功！',
        });
        message.success(defaultLoginSuccessMessage);
        await fetchUserInfo();
        const urlParams = new URLSearchParams(history.location.search);
        const redirectUrl = getSafeRedirectUrl(urlParams.get('redirect'));
        window.location.href = redirectUrl;
        return;
      }

      message.error('登录响应格式异常，请稍后重试');
    } catch {
      // 业务错误、HTTP 错误和网络错误由全局请求拦截器统一提示。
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
        title="Ant Design"
        subTitle={intl.formatMessage({
          id: 'pages.layouts.userLayout.title',
        })}
        actions={[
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
        <ProFormText
          name="username"
          fieldProps={{
            autoComplete: 'username',
            size: 'large',
            prefix: <UserOutlined />,
          }}
          placeholder={intl.formatMessage({
            id: 'pages.login.username.placeholder',
            defaultMessage: '请输入账号',
          })}
          rules={[
            {
              required: true,
              message: (
                <FormattedMessage
                  id="pages.login.username.required"
                  defaultMessage="请输入账号！"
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
