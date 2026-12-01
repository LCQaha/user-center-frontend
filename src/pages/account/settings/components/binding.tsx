import { MailOutlined, MobileOutlined } from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Input, List, Modal, Popconfirm, Typography } from 'antd';
import React, { useState } from 'react';
import { ensureCsrfToken } from '@/utils/csrf';
import { maskEmail, maskPhone } from '@/utils/userMeta';
import { bindPhone, getProfile, unbindPhone } from '../service';
import EmailBindingDialog from './EmailBindingDialog';

const PROFILE_KEY = ['account-profile'];

const BindingView: React.FC = () => {
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: PROFILE_KEY,
    queryFn: () => getProfile().then((res) => res.data),
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
  };

  const openPhoneModal = () => {
    setValue('');
    setModalOpen(true);
  };

  const handleBind = async () => {
    const input = value.trim();
    if (!/^1\d{10}$/.test(input)) {
      message.error('请输入 11 位大陆手机号');
      return;
    }
    setSubmitting(true);
    try {
      await ensureCsrfToken(true);
      await bindPhone(input);
      message.success('手机号绑定成功');
      setModalOpen(false);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnbindPhone = async () => {
    setSubmitting(true);
    try {
      await ensureCsrfToken(true);
      await unbindPhone();
      message.success('已解绑手机号');
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const listData = [
    {
      key: 'phone',
      title: '绑定手机号',
      icon: <MobileOutlined />,
      description: profile?.phone
        ? `已绑定：${maskPhone(profile.phone)}`
        : '当前未绑定手机号',
      actions: profile?.phone
        ? [
            <Button key="modify" type="link" onClick={openPhoneModal}>
              更换
            </Button>,
            <Popconfirm
              key="unbind"
              title="确定要解绑手机号吗？"
              onConfirm={handleUnbindPhone}
            >
              <Button type="link" danger>
                解绑
              </Button>
            </Popconfirm>,
          ]
        : [
            <Button key="bind" type="link" onClick={openPhoneModal}>
              绑定
            </Button>,
          ],
    },
    {
      key: 'email',
      title: '绑定邮箱',
      icon: <MailOutlined />,
      description: profile?.email
        ? `${maskEmail(profile.email)} · 可用于登录和找回密码`
        : '当前未绑定邮箱',
      actions: [
        <Button
          key="email"
          type="link"
          disabled={!profile}
          onClick={() => setEmailModalOpen(true)}
        >
          {profile?.email ? '更换邮箱' : '绑定'}
        </Button>,
      ],
    },
  ];

  return (
    <>
      <List
        loading={isLoading}
        itemLayout="horizontal"
        dataSource={listData}
        renderItem={(item) => (
          <List.Item actions={item.actions}>
            <List.Item.Meta
              avatar={item.icon}
              title={item.title}
              description={item.description}
            />
          </List.Item>
        )}
      />
      <Modal
        title="绑定 / 更换手机号"
        open={modalOpen}
        okText="保存"
        cancelText="取消"
        confirmLoading={submitting}
        onOk={handleBind}
        onCancel={() => setModalOpen(false)}
        destroyOnHidden
      >
        <Input
          autoFocus
          placeholder="请输入 11 位大陆手机号"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onPressEnter={handleBind}
        />
        <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>
          手机号将作为当前账号的联系方式。
        </Typography.Paragraph>
      </Modal>
      {emailModalOpen && (
        <EmailBindingDialog
          replacing={!!profile?.email}
          close={() => setEmailModalOpen(false)}
          onSuccess={refresh}
        />
      )}
    </>
  );
};

export default BindingView;
