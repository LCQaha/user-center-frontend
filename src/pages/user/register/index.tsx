import { LockOutlined, SmileOutlined, UserOutlined } from '@ant-design/icons';
import { LoginForm, ProFormText } from '@ant-design/pro-components';
import { useMutation } from '@tanstack/react-query';
import { history, useIntl } from '@umijs/max';
import { App, Button, Form } from 'antd';
import type { FC } from 'react';
import {
  issueForSubmission,
  showRejectedCode,
} from '@/components/EmailVerification/codeFieldErrors';
import EmailCodeFields from '@/components/EmailVerification/EmailCodeFields';
import {
  normalizeEmail,
  useEmailCode,
} from '@/components/EmailVerification/useEmailCode';
import {
  register as registerUser,
  sendRegistrationEmailCode,
} from '@/services/ant-design-pro/api';
import { ensureCsrfToken, markBackendUnreachable } from '@/utils/csrf';
import { isBackendUnreachableError } from '@/utils/requestError';
import AuthPage from '../components/AuthPage';

type RegisterForm = Omit<API.RegisterParams, 'issueId'>;

const ACCOUNT_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]{3,19}$/;
const MAX_PASSWORD_BYTES = 72;
const MAX_NICKNAME_LENGTH = 30;

const Register: FC = () => {
  const { message } = App.useApp();
  const intl = useIntl();
  const [form] = Form.useForm<RegisterForm>();
  const email = normalizeEmail(Form.useWatch('email', form));
  const verification = useEmailCode(email, sendRegistrationEmailCode);

  const { isPending: submitting, mutateAsync: submitRegistration } =
    useMutation({
      mutationFn: async (values: API.RegisterParams) => {
        // 注册属于写请求：先取一次 CSRF 令牌
        await ensureCsrfToken(true);
        return registerUser({
          ...values,
          // 昵称与自定义账号均去除首尾空白后提交，由后端做最终校验。
          nickname: values.nickname.trim(),
          username: values.username?.trim() || undefined,
        });
      },
      onSuccess: (response) => {
        if (response.code !== '00000' || response.data?.status !== 'ok') {
          message.error('注册响应格式异常，请稍后重试');
          return;
        }

        const account = response.data.username;
        message.success('注册成功！');
        history.push({
          pathname: '/user/register-result',
          search: `?account=${encodeURIComponent(account)}`,
        });
      },
    });

  return (
    <AuthPage
      pageTitle={intl.formatMessage({
        id: 'menu.register',
        defaultMessage: '注册页',
      })}
    >
      <LoginForm<RegisterForm>
        form={form}
        onValuesChange={(changed) => {
          if ('email' in changed) form.setFieldValue('code', undefined);
        }}
        actions={[
          <span key="login-prompt">已有账号？</span>,
          <Button
            key="login"
            type="link"
            onClick={() => history.push('/user/login')}
          >
            返回登录
          </Button>,
        ]}
        contentStyle={{
          minWidth: 280,
          maxWidth: '75vw',
        }}
        loading={submitting}
        logo={<img alt="logo" src="/logo.svg" />}
        title="User Center"
        subTitle="创建你的 User Center 账号"
        submitter={{
          submitButtonProps: { disabled: verification.sending },
          searchConfig: {
            submitText: '注册',
          },
        }}
        onFinish={async (values) => {
          try {
            const recipient = normalizeEmail(values.email);
            const issueId = issueForSubmission(form, verification, recipient);
            if (!issueId) return false;
            const response = await submitRegistration({
              ...values,
              email: recipient,
              issueId,
            });
            return response.code === '00000' && response.data?.status === 'ok';
          } catch (error) {
            showRejectedCode(form, error);
            if (isBackendUnreachableError(error)) {
              markBackendUnreachable();
            }
            return false;
          }
        }}
      >
        <ProFormText
          fieldProps={{
            autoComplete: 'nickname',
            maxLength: MAX_NICKNAME_LENGTH,
            prefix: <SmileOutlined />,
            size: 'large',
          }}
          name="nickname"
          label="昵称"
          placeholder="昵称会展示给其他用户"
          rules={[
            {
              required: true,
              whitespace: true,
              message: '请输入昵称',
            },
            {
              max: MAX_NICKNAME_LENGTH,
              message: `昵称不能超过 ${MAX_NICKNAME_LENGTH} 个字符`,
            },
          ]}
        />
        <ProFormText
          fieldProps={{
            autoComplete: 'username',
            maxLength: 20,
            prefix: <UserOutlined />,
            size: 'large',
          }}
          name="username"
          label="账号"
          placeholder="选填，留空将自动生成"
          rules={[
            {
              validator: (_, value?: string) => {
                const account = value?.trim();
                if (!account || ACCOUNT_PATTERN.test(account)) {
                  return Promise.resolve();
                }
                return Promise.reject(
                  new Error(
                    '账号须以字母开头，且为 4～20 位字母、数字或下划线',
                  ),
                );
              },
            },
          ]}
        />
        <EmailCodeFields verification={verification} disabled={submitting} />
        <ProFormText.Password
          fieldProps={{
            autoComplete: 'new-password',
            prefix: <LockOutlined />,
            size: 'large',
          }}
          name="password"
          label="密码"
          placeholder="请输入至少 8 位密码"
          rules={[
            {
              required: true,
              message: '请输入密码',
            },
            {
              min: 8,
              message: '密码长度不能少于 8 位',
            },
            {
              validator: (_, value?: string) => {
                if (
                  value &&
                  new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES
                ) {
                  return Promise.reject(
                    new Error('密码不能超过 72 个 UTF-8 字节'),
                  );
                }
                return Promise.resolve();
              },
            },
          ]}
        />
        <ProFormText.Password
          dependencies={['password']}
          fieldProps={{
            autoComplete: 'new-password',
            prefix: <LockOutlined />,
            size: 'large',
          }}
          name="confirm"
          label="确认密码"
          placeholder="请再次输入密码"
          rules={[
            {
              required: true,
              message: '请再次输入密码',
            },
            ({ getFieldValue }) => ({
              validator: (_, value?: string) => {
                if (!value || getFieldValue('password') === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error('两次输入的密码不一致'));
              },
            }),
          ]}
        />
      </LoginForm>
    </AuthPage>
  );
};

export default Register;
