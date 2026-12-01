import { MailOutlined } from '@ant-design/icons';
import { Button, Form, Input } from 'antd';
import {
  EXPIRED_CODE_NOTICE,
  normalizeEmail,
  type useEmailCode,
} from './useEmailCode';

type Props = {
  verification: ReturnType<typeof useEmailCode>;
  disabled?: boolean;
  emailLabel?: string;
  requirePassword?: boolean;
};

export default function EmailCodeFields({
  verification,
  disabled,
  emailLabel = '邮箱',
  requirePassword,
}: Props) {
  const form = Form.useFormInstance();

  async function requestCode() {
    try {
      await form.validateFields(
        requirePassword ? ['email', 'password'] : ['email'],
      );
    } catch {
      return;
    }
    const address = normalizeEmail(form.getFieldValue('email'));
    if (
      (await verification.send(address)) &&
      normalizeEmail(form.getFieldValue('email')) === address
    ) {
      form.setFieldValue('code', undefined);
    }
  }

  return (
    <>
      <Form.Item
        name="email"
        label={emailLabel}
        rules={[
          { required: true, message: '请输入邮箱' },
          {
            type: 'email',
            max: 254,
            transform: normalizeEmail,
            message: '请输入有效的邮箱地址',
          },
        ]}
      >
        <Input
          size="large"
          prefix={<MailOutlined />}
          type="email"
          autoComplete="email"
          maxLength={254}
          disabled={disabled}
        />
      </Form.Item>
      <Form.Item
        name="code"
        label="邮箱验证码"
        validateStatus={verification.expired ? 'error' : undefined}
        help={
          verification.expired ? (
            <span role="alert">{EXPIRED_CODE_NOTICE}</span>
          ) : undefined
        }
        extra={
          <span role="status">
            {verification.notice && <span>{verification.notice}</span>}
            {!!verification.expiresAt && !verification.expired && (
              <span>
                验证码有效至{' '}
                {new Date(verification.expiresAt).toLocaleTimeString('zh-CN', {
                  hour12: false,
                })}
                。
              </span>
            )}
          </span>
        }
        rules={[
          { required: true, message: '请输入邮箱验证码' },
          { pattern: /^[0-9]{6}$/, message: '请输入 6 位数字验证码' },
        ]}
      >
        <Input
          size="large"
          autoComplete="one-time-code"
          inputMode="numeric"
          maxLength={6}
          placeholder="6 位数字"
          disabled={disabled}
          suffix={
            <Button
              type="link"
              htmlType="button"
              loading={verification.sending}
              disabled={disabled || verification.retryAfter > 0}
              onClick={requestCode}
            >
              {verification.retryAfter > 0
                ? `${verification.retryAfter} 秒后重发`
                : '获取验证码'}
            </Button>
          }
        />
      </Form.Item>
    </>
  );
}
