import { DeleteOutlined } from '@ant-design/icons';
import { history, useModel } from '@umijs/max';
import { Alert, App, Button, Form, Input, List, Modal } from 'antd';
import React, { startTransition, useState } from 'react';
import { deleteAccount } from '@/services/ant-design-pro/api';
import { clearCsrfToken, ensureCsrfToken } from '@/utils/csrf';
import { changePassword } from '../service';

type Unpacked<T> = T extends (infer U)[] ? U : T;

const passwordStrength = {
  strong: <span className="strong">强</span>,
  medium: <span className="medium">中</span>,
  weak: <span className="weak">弱 Weak</span>,
};

/** 模板占位项：手机 / 密保 / 邮箱 / MFA（暂无后端能力，按钮未接线）。 */
const placeholderSecurityData = [
  {
    title: '密保手机',
    description: `已绑定手机：138****8293`,
    actions: [
      <Button key="Modify" type="link">
        修改
      </Button>,
    ],
  },
  {
    title: '密保问题',
    description: '未设置密保问题，密保问题可有效保护账户安全',
    actions: [
      <Button key="Set" type="link">
        设置
      </Button>,
    ],
  },
  {
    title: '备用邮箱',
    description: `已绑定邮箱：ant***sign.com`,
    actions: [
      <Button key="Modify" type="link">
        修改
      </Button>,
    ],
  },
  {
    title: 'MFA 设备',
    description: '未绑定 MFA 设备，绑定后，可以进行二次确认',
    actions: [
      <Button key="bind" type="link">
        绑定
      </Button>,
    ],
  },
];

interface ChangePasswordForm {
  oldPassword: string;
  newPassword: string;
  confirm: string;
}

const MAX_PASSWORD_BYTES = 72;

const SecurityView: React.FC = () => {
  const { message } = App.useApp();
  const { setInitialState } = useModel('@@initialState');
  const [deleteForm] = Form.useForm<API.DeleteAccountParams>();
  const [passwordForm] = Form.useForm<ChangePasswordForm>();

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteModalOpen(false);
    deleteForm.resetFields();
  };

  const handleDeleteAccount = async (values: API.DeleteAccountParams) => {
    setDeleting(true);

    try {
      await ensureCsrfToken(true);
      await deleteAccount(values);
      clearCsrfToken();
      deleteForm.resetFields();
      setDeleteModalOpen(false);
      startTransition(() => {
        setInitialState((state) => ({
          ...state,
          currentUser: undefined,
        }));
      });
      message.success('账号已永久注销');
      history.replace('/user/login');
    } catch {
      // 业务错误、HTTP 错误和网络错误由全局请求拦截器统一提示。
      setDeleting(false);
    }
  };

  const closePasswordModal = () => {
    if (changingPassword) return;
    setPasswordModalOpen(false);
    passwordForm.resetFields();
  };

  const handleChangePassword = async (values: ChangePasswordForm) => {
    setChangingPassword(true);
    try {
      await ensureCsrfToken(true);
      await changePassword(values);
      message.success('密码修改成功');
      passwordForm.resetFields();
      setPasswordModalOpen(false);
    } catch {
      // 错误提示由全局请求拦截器统一处理。
    } finally {
      setChangingPassword(false);
    }
  };

  const data = [
    {
      title: '账户密码',
      description: (
        <>
          当前密码强度：
          {passwordStrength.strong}
        </>
      ),
      actions: [
        <Button
          key="change-password"
          type="link"
          onClick={() => setPasswordModalOpen(true)}
        >
          修改
        </Button>,
      ],
    },
    ...placeholderSecurityData,
    {
      title: '永久注销账号',
      description: '删除账号及其关联数据，此操作不可撤销',
      actions: [
        <Button
          key="delete-account"
          danger
          type="link"
          icon={<DeleteOutlined />}
          aria-label="注销账号"
          onClick={() => setDeleteModalOpen(true)}
        >
          注销账号
        </Button>,
      ],
    },
  ];

  return (
    <>
      <List<Unpacked<typeof data>>
        itemLayout="horizontal"
        dataSource={data}
        renderItem={(item) => (
          <List.Item actions={item.actions}>
            <List.Item.Meta title={item.title} description={item.description} />
          </List.Item>
        )}
      />

      {/* 修改密码 */}
      <Modal
        title="修改密码"
        open={passwordModalOpen}
        okText="确认修改"
        cancelText="取消"
        confirmLoading={changingPassword}
        closable={!changingPassword}
        mask={{ closable: !changingPassword }}
        destroyOnHidden
        onCancel={closePasswordModal}
        onOk={() => passwordForm.submit()}
      >
        <Form<ChangePasswordForm>
          form={passwordForm}
          layout="vertical"
          preserve={false}
          requiredMark={false}
          onFinish={handleChangePassword}
        >
          <Form.Item
            label="当前密码"
            name="oldPassword"
            rules={[{ required: true, message: '请输入当前密码' }]}
          >
            <Input.Password
              autoComplete="current-password"
              placeholder="请输入当前密码"
              disabled={changingPassword}
            />
          </Form.Item>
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
              disabled={changingPassword}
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
              disabled={changingPassword}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* 永久注销账号 */}
      <Modal
        title="永久注销账号"
        open={deleteModalOpen}
        okText="永久注销"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        confirmLoading={deleting}
        closable={!deleting}
        mask={{ closable: !deleting }}
        destroyOnHidden
        onCancel={closeDeleteModal}
        onOk={() => deleteForm.submit()}
      >
        <Alert
          showIcon
          type="error"
          title="该操作不可撤销"
          description="账号、个人资料及后端关联数据将被永久删除。请确认重要数据已完成备份。"
          style={{ marginBottom: 24 }}
        />
        <Form<API.DeleteAccountParams>
          form={deleteForm}
          layout="vertical"
          preserve={false}
          requiredMark={false}
          onFinish={handleDeleteAccount}
        >
          <Form.Item
            label="当前密码"
            name="password"
            rules={[
              { required: true, message: '请输入当前密码' },
              { min: 8, message: '密码长度不能少于 8 位' },
            ]}
          >
            <Input.Password
              autoComplete="current-password"
              placeholder="用于验证账号所有权"
              disabled={deleting}
            />
          </Form.Item>
          <Form.Item
            label={
              <span>
                请输入 <strong>DELETE</strong> 确认永久注销
              </span>
            }
            name="confirmation"
            rules={[
              { required: true, message: '请输入 DELETE' },
              {
                validator: (_, value?: string) =>
                  value === 'DELETE'
                    ? Promise.resolve()
                    : Promise.reject(new Error('确认词必须为 DELETE')),
              },
            ]}
          >
            <Input
              autoComplete="off"
              placeholder="DELETE"
              disabled={deleting}
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default SecurityView;
