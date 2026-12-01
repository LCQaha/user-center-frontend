import { Form, Input } from 'antd';

const MAX_PASSWORD_BYTES = 72;

export default function NewPasswordFields({ disabled }: { disabled: boolean }) {
  return (
    <>
      <Form.Item
        label="新密码"
        name="newPassword"
        rules={[
          { required: true, message: '请输入新密码' },
          { min: 8, message: '密码长度不能少于 8 位' },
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
      >
        <Input.Password
          autoComplete="new-password"
          placeholder="至少 8 位"
          disabled={disabled}
        />
      </Form.Item>
      <Form.Item
        label="确认新密码"
        name="confirm"
        dependencies={['newPassword']}
        rules={[
          { required: true, message: '请再次输入新密码' },
          ({ getFieldValue }) => ({
            validator: (_, value?: string) => {
              if (!value || getFieldValue('newPassword') === value) {
                return Promise.resolve();
              }
              return Promise.reject(new Error('两次输入的密码不一致'));
            },
          }),
        ]}
      >
        <Input.Password
          autoComplete="new-password"
          placeholder="请再次输入新密码"
          disabled={disabled}
        />
      </Form.Item>
    </>
  );
}
