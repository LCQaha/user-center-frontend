import { LoginForm } from '@ant-design/pro-components';
import { history } from '@umijs/max';
import { App, Button, Form } from 'antd';
import { useState } from 'react';
import {
  issueForSubmission,
  showRejectedCode,
} from '@/components/EmailVerification/codeFieldErrors';
import EmailCodeFields from '@/components/EmailVerification/EmailCodeFields';
import {
  normalizeEmail,
  useEmailCode,
} from '@/components/EmailVerification/useEmailCode';
import NewPasswordFields from '@/components/NewPasswordFields';
import {
  resetForgottenPassword,
  sendPasswordResetCode,
} from '@/services/ant-design-pro/api';
import { clearCsrfToken, ensureCsrfToken } from '@/utils/csrf';
import AuthPage from '../components/AuthPage';

type ResetForm = Omit<API.ResetPasswordParams, 'issueId'>;

export default function ForgotPassword() {
  const { message } = App.useApp();
  const [form] = Form.useForm<ResetForm>();
  const [submitting, setSubmitting] = useState(false);
  const email = normalizeEmail(Form.useWatch('email', form));
  const verification = useEmailCode(
    email,
    sendPasswordResetCode,
    '如果该邮箱可用于找回密码，我们会发送验证码，请查看收件箱。',
  );

  async function reset(values: ResetForm) {
    const address = normalizeEmail(values.email);
    const issueId = issueForSubmission(form, verification, address);
    if (!issueId) return false;
    setSubmitting(true);
    try {
      await ensureCsrfToken(true);
      await resetForgottenPassword({ ...values, email: address, issueId });
      clearCsrfToken();
      message.success('密码已重置，请使用新密码登录');
      history.replace('/user/login');
      return true;
    } catch (error) {
      showRejectedCode(form, error);
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthPage pageTitle="找回密码">
      <LoginForm<ResetForm>
        form={form}
        title="找回密码"
        subTitle="使用绑定邮箱重置密码"
        logo={<img alt="logo" src="/logo.svg" />}
        loading={submitting}
        onFinish={reset}
        contentStyle={{ minWidth: 280, maxWidth: '75vw' }}
        onValuesChange={(changed) => {
          if ('email' in changed) form.setFieldValue('code', undefined);
        }}
        submitter={{
          searchConfig: { submitText: '重置密码' },
          submitButtonProps: { disabled: verification.sending },
        }}
        actions={
          <Button type="link" onClick={() => history.push('/user/login')}>
            返回登录
          </Button>
        }
      >
        <EmailCodeFields verification={verification} disabled={submitting} />
        <NewPasswordFields disabled={submitting} />
      </LoginForm>
    </AuthPage>
  );
}
