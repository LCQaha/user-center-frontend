import { MailOutlined, MobileOutlined } from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Input, List, Modal, Popconfirm, Typography } from 'antd';
import React, { useState } from 'react';
import { ensureCsrfToken } from '@/utils/csrf';
import { formatTime, maskEmail, maskPhone } from '@/utils/userMeta';
import {
  bindEmail,
  bindPhone,
  getProfile,
  unbindEmail,
  unbindPhone,
} from '../service';

const PROFILE_KEY = ['account-profile'];

type BindingTarget = 'phone' | 'email';

const BindingView: React.FC = () => {
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: PROFILE_KEY,
    queryFn: () => getProfile().then((res) => res.data),
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [target, setTarget] = useState<BindingTarget>('phone');
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
  };

  const openBindModal = (next: BindingTarget) => {
    setTarget(next);
    setValue('');
    setModalOpen(true);
  };

  const handleBind = async () => {
    const input = value.trim();
    if (target === 'phone') {
      if (!/^1\d{10}$/.test(input)) {
        message.error('请输入 11 位大陆手机号');
        return;
      }
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input)) {
      message.error('请输入正确的邮箱地址');
      return;
    }
    setSubmitting(true);
    try {
      await ensureCsrfToken(true);
      if (target === 'phone') {
        await bindPhone(input);
      } else {
        await bindEmail(input);
      }
      message.success(target === 'phone' ? '手机号绑定成功' : '邮箱绑定成功');
      setModalOpen(false);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnbind = async (next: BindingTarget) => {
    setSubmitting(true);
    try {
      await ensureCsrfToken(true);
      if (next === 'phone') {
        await unbindPhone();
      } else {
        await unbindEmail();
      }
      message.success(next === 'phone' ? '已解绑手机号' : '已解绑邮箱');
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const listData = [
    {
      key: 'phone' as BindingTarget,
      title: '绑定手机号',
      icon: <MobileOutlined />,
      description: profile?.phone
        ? `已绑定：${maskPhone(profile.phone)}`
        : '当前未绑定手机号',
      actions: profile?.phone
        ? [
            <Button
              key="modify"
              type="link"
              onClick={() => openBindModal('phone')}
            >
              更换
            </Button>,
            <Popconfirm
              key="unbind"
              title="确定要解绑手机号吗？"
              onConfirm={() => handleUnbind('phone')}
            >
              <Button type="link" danger>
                解绑
              </Button>
            </Popconfirm>,
          ]
        : [
            <Button
              key="bind"
              type="link"
              onClick={() => openBindModal('phone')}
            >
              绑定
            </Button>,
          ],
    },
    {
      key: 'email' as BindingTarget,
      title: '绑定邮箱',
      icon: <MailOutlined />,
      description: profile?.email
        ? `已绑定：${maskEmail(profile.email)}`
        : '当前未绑定邮箱',
      actions: profile?.email
        ? [
            <Button
              key="modify"
              type="link"
              onClick={() => openBindModal('email')}
            >
              更换
            </Button>,
            <Popconfirm
              key="unbind"
              title="确定要解绑邮箱吗？"
              onConfirm={() => handleUnbind('email')}
            >
              <Button type="link" danger>
                解绑
              </Button>
            </Popconfirm>,
          ]
        : [
            <Button
              key="bind"
              type="link"
              onClick={() => openBindModal('email')}
            >
              绑定
            </Button>,
          ],
    },
  ];

  return (
    <>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
        手机号和邮箱作为账户联系方式；邮箱也可用于生成 Gravatar 头像
        {profile?.createdAt
          ? `（账号注册于 ${formatTime(profile.createdAt)}）`
          : ''}
      </Typography.Paragraph>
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
        title={target === 'phone' ? '绑定 / 更换手机号' : '绑定 / 更换邮箱'}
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
          placeholder={
            target === 'phone' ? '请输入 11 位大陆手机号' : '请输入邮箱地址'
          }
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onPressEnter={handleBind}
        />
        <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>
          当前版本直接保存联系方式，不发送短信或邮件验证码。
        </Typography.Paragraph>
      </Modal>
    </>
  );
};

export default BindingView;
