import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useModel } from '@umijs/max';
import {
  App,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Form,
  Image,
  Input,
  Modal,
  Radio,
  Row,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd';
import React, { useState } from 'react';
import { ensureCsrfToken } from '@/utils/csrf';
import { buildGravatarUrl, GRAVATAR_STYLES } from '@/utils/gravatar';
import { formatTime, genderText, roleText, statusText } from '@/utils/userMeta';
import { getProfile, updateProfile } from '../service';

export const PROFILE_QUERY_KEY = ['account-profile'] as const;

const GENDER_OPTIONS = [
  { label: '未知', value: 0 },
  { label: '男', value: 1 },
  { label: '女', value: 2 },
];

const CUSTOM_ACCOUNT_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]{3,19}$/;

const DEFAULT_AVATAR = (seed: string) =>
  `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(seed)}`;

type AvatarMode = 'gravatar' | 'url';

const BaseView: React.FC = () => {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const { initialState, setInitialState } = useModel('@@initialState');

  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarMode, setAvatarMode] = useState<AvatarMode>('gravatar');
  const [identitySource, setIdentitySource] = useState<'email' | 'account'>(
    'account',
  );
  const [gravatarStyle, setGravatarStyle] = useState('identicon');
  const [customUrl, setCustomUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: profile, isLoading } = useQuery({
    queryKey: PROFILE_QUERY_KEY,
    queryFn: () => getProfile().then((res) => res.data),
  });

  const [form] = Form.useForm<{
    userid: string;
    nickname: string;
    gender: 0 | 1 | 2;
  }>();

  const syncHeaderUser = async () => {
    const fresh = await initialState?.fetchUserInfo?.();
    if (fresh) {
      setInitialState((s) => ({ ...s, currentUser: fresh }));
    }
  };

  const avatarPreview = (): string => {
    if (!profile) return '';
    if (avatarMode === 'url') {
      return customUrl.trim();
    }
    const identifier =
      identitySource === 'email' && profile.email
        ? profile.email
        : profile.userid;
    return buildGravatarUrl({
      identifier,
      style: gravatarStyle,
      size: 200,
    });
  };

  const applyAvatar = async (url: string) => {
    if (!profile) return;
    await ensureCsrfToken(true);
    await updateProfile({ avatarUrl: url });
    message.success('头像已更新');
    await queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
    await syncHeaderUser();
  };

  const handleApplyAvatar = async () => {
    const url = avatarPreview().trim();
    if (!url) {
      message.error('请先生成头像地址');
      return;
    }
    if (avatarMode === 'url' && !/^https?:\/\/.+/.test(url)) {
      message.error('请输入合法的 http(s) 图片地址');
      return;
    }
    setSubmitting(true);
    try {
      await applyAvatar(url);
      setAvatarModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestoreDefault = async () => {
    if (!profile) return;
    setSubmitting(true);
    try {
      await applyAvatar(DEFAULT_AVATAR(profile.userid));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async () => {
    const values = await form.validateFields();
    setSubmitting(true);
    try {
      await ensureCsrfToken(true);
      await updateProfile({
        userid: values.userid.trim(),
        nickname: values.nickname.trim(),
        gender: values.gender,
      });
      message.success('基本资料已更新');
      await queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY });
      await syncHeaderUser();
    } finally {
      setSubmitting(false);
    }
  };

  const openAvatarModal = (mode: AvatarMode) => {
    setAvatarMode(mode);
    setCustomUrl('');
    setAvatarModalOpen(true);
  };

  if (isLoading || !profile) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin />
      </div>
    );
  }

  return (
    <Row gutter={24}>
      <Col xs={24} md={15}>
        <Card
          title="基本资料"
          extra={<Tag color="default">账号 {profile.userid}</Tag>}
        >
          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={{
              userid: profile.userid,
              nickname: profile.name,
              gender: profile.gender,
            }}
          >
            <Form.Item
              label="登录账号"
              name="userid"
              extra="修改后请使用新账号登录"
              rules={[
                { required: true, message: '请输入登录账号' },
                {
                  validator: (_, value: string) => {
                    const account = value?.trim();
                    if (
                      !account ||
                      account === profile.userid ||
                      CUSTOM_ACCOUNT_PATTERN.test(account)
                    ) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error(
                        '账号须以字母开头，只包含字母、数字或下划线，长度 4～20 位',
                      ),
                    );
                  },
                },
              ]}
            >
              <Input
                placeholder="用于登录和公开展示"
                maxLength={20}
                showCount
              />
            </Form.Item>
            <Form.Item
              label="昵称"
              name="nickname"
              rules={[
                { required: true, message: '请输入昵称' },
                { max: 30, message: '昵称不能超过 30 个字符' },
              ]}
            >
              <Input
                placeholder="昵称会展示给其他用户"
                maxLength={30}
                showCount
              />
            </Form.Item>
            <Form.Item label="性别" name="gender">
              <Radio.Group options={GENDER_OPTIONS} />
            </Form.Item>
            <Button
              type="primary"
              loading={submitting}
              onClick={handleSaveProfile}
            >
              保存修改
            </Button>
          </Form>
          <Divider />
          <Descriptions title="账号信息" column={2} size="small" bordered>
            <Descriptions.Item label="登录账号">
              {profile.userid}
            </Descriptions.Item>
            <Descriptions.Item label="角色">
              <Tag
                color={
                  profile.access === 'super_admin'
                    ? 'gold'
                    : profile.access === 'admin'
                      ? 'blue'
                      : 'default'
                }
              >
                {roleText(profile.access)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="账号状态">
              <Tag color={profile.status === 0 ? 'green' : 'red'}>
                {statusText(profile.status)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="当前性别">
              {genderText(profile.gender)}
            </Descriptions.Item>
            <Descriptions.Item label="注册时间">
              {formatTime(profile.createdAt)}
            </Descriptions.Item>
            <Descriptions.Item label="最后登录">
              {formatTime(profile.lastLoginAt)}
            </Descriptions.Item>
            <Descriptions.Item label="绑定手机">
              {profile.phone ? profile.phone : '未绑定'}
            </Descriptions.Item>
            <Descriptions.Item label="绑定邮箱">
              {profile.email ? profile.email : '未绑定'}
            </Descriptions.Item>
          </Descriptions>
          <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
            手机号与邮箱的绑定 / 解绑请在「账号绑定」页操作。
          </Typography.Paragraph>
        </Card>
      </Col>
      <Col xs={24} md={9}>
        <Card title="头像">
          <div style={{ textAlign: 'center' }}>
            <Image
              src={profile.avatar}
              width={120}
              height={120}
              style={{ borderRadius: '50%', objectFit: 'cover' }}
              fallback={DEFAULT_AVATAR(profile.userid)}
              alt="头像"
            />
          </div>
          <Space direction="vertical" style={{ width: '100%', marginTop: 16 }}>
            <Button block onClick={() => openAvatarModal('gravatar')}>
              使用 Gravatar 生成头像
            </Button>
            <Button block onClick={() => openAvatarModal('url')}>
              填写自定义图片 URL
            </Button>
            <Button block onClick={handleRestoreDefault} loading={submitting}>
              恢复默认头像
            </Button>
          </Space>
          <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
            本项目不支持上传文件；头像以 URL 形式保存（支持 Gravatar 邮箱头像
            或任意 http(s) 图片地址）。
          </Typography.Paragraph>
        </Card>
      </Col>

      <Modal
        title={
          avatarMode === 'gravatar'
            ? '使用 Gravatar 生成头像'
            : '自定义头像 URL'
        }
        open={avatarModalOpen}
        okText="保存头像"
        cancelText="取消"
        confirmLoading={submitting}
        onOk={handleApplyAvatar}
        onCancel={() => setAvatarModalOpen(false)}
        destroyOnHidden
      >
        {avatarMode === 'gravatar' ? (
          <>
            <Radio.Group
              value={identitySource}
              onChange={(e) => setIdentitySource(e.target.value)}
              style={{ marginBottom: 16 }}
            >
              <Radio.Button value="account">用登录账号生成</Radio.Button>
              <Radio.Button value="email" disabled={!profile.email}>
                用绑定邮箱生成{profile.email ? '' : '（先绑定邮箱）'}
              </Radio.Button>
            </Radio.Group>
            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8 }}>
                无 Gravatar 头像时的默认风格
              </div>
              <Select
                style={{ width: '100%' }}
                value={gravatarStyle}
                options={GRAVATAR_STYLES}
                onChange={setGravatarStyle}
              />
            </div>
            <AvatarPreview url={avatarPreview()} />
            <Typography.Paragraph type="secondary">
              使用 {identitySource === 'email' ? profile.email : profile.userid}{' '}
              生成的 Gravatar 头像地址，保存后对所有用户可见。
            </Typography.Paragraph>
          </>
        ) : (
          <>
            <Input
              placeholder="https://example.com/avatar.png"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              style={{ marginBottom: 16 }}
            />
            <AvatarPreview url={customUrl.trim()} />
          </>
        )}
      </Modal>
    </Row>
  );
};

const AvatarPreview: React.FC<{ url: string }> = ({ url }) => (
  <div style={{ textAlign: 'center', marginBottom: 8 }}>
    {url ? (
      <Image
        src={url}
        width={96}
        height={96}
        style={{ borderRadius: 8, objectFit: 'cover' }}
        alt="头像预览"
      />
    ) : (
      <div
        style={{
          width: 96,
          height: 96,
          borderRadius: 8,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f5f5f5',
          color: '#999',
        }}
      >
        预览
      </div>
    )}
  </div>
);

export default BaseView;
