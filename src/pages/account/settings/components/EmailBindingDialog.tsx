import { App, Form, Input, Modal } from 'antd';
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
import {
  confirmBindingEmail,
  sendBindingEmailCode,
} from '@/services/ant-design-pro/api';
import { ensureCsrfToken } from '@/utils/csrf';

type Values = Omit<API.ConfirmBindingEmailParams, 'issueId'>;
type Props = {
  replacing: boolean;
  close: () => void;
  onSuccess: () => Promise<void>;
};

export default function EmailBindingDialog({
  replacing,
  close,
  onSuccess,
}: Props) {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const email = normalizeEmail(Form.useWatch('email', form));
  const verification = useEmailCode(email, (body, options) =>
    sendBindingEmailCode(
      { ...body, password: form.getFieldValue('password') },
      options,
    ),
  );
  const [submitting, setSubmitting] = useState(false);
  const title = replacing ? '更换邮箱' : '绑定邮箱';

  async function submit(values: Values) {
    const address = normalizeEmail(values.email);
    const issueId = issueForSubmission(form, verification, address);
    if (!issueId) return;
    setSubmitting(true);
    try {
      await ensureCsrfToken(true);
      await confirmBindingEmail({
        email: address,
        password: values.password,
        code: values.code,
        issueId,
      });
      message.success(replacing ? '邮箱已更换' : '邮箱已绑定');
      await onSuccess();
      close();
    } catch (error) {
      showRejectedCode(form, error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open
      title={title}
      okText={title}
      cancelText="取消"
      confirmLoading={submitting}
      okButtonProps={{ disabled: verification.sending }}
      onOk={() => form.submit()}
      onCancel={() => {
        if (!submitting) close();
      }}
    >
      {replacing && (
        <p>
          更换成功后，请使用新邮箱登录或找回密码。原邮箱会释放，可用于注册其他账号。
        </p>
      )}
      <Form
        form={form}
        layout="vertical"
        onFinish={submit}
        onValuesChange={(changed) => {
          if ('email' in changed) form.setFieldValue('code', undefined);
        }}
      >
        <Form.Item
          name="password"
          label="当前密码"
          rules={[{ required: true, message: '请输入当前密码' }]}
        >
          <Input.Password
            autoComplete="current-password"
            disabled={submitting}
          />
        </Form.Item>
        <EmailCodeFields
          verification={verification}
          disabled={submitting}
          emailLabel={replacing ? '新邮箱' : '邮箱'}
          requirePassword
        />
      </Form>
    </Modal>
  );
}
