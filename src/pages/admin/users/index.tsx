import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useAccess, useModel } from '@umijs/max';
import {
  Alert,
  App,
  Button,
  DatePicker,
  Descriptions,
  Drawer,
  Form,
  Image,
  Input,
  List,
  Modal,
  Popconfirm,
  Space,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import React, { useRef, useState } from 'react';
import { ensureCsrfToken } from '@/utils/csrf';
import { formatTime, genderText, roleText, statusText } from '@/utils/userMeta';
import { getBanActionDisabledReason } from './banPolicy';
import type {
  AdminBanRecord,
  AdminRole,
  AdminUserQuery,
  AdminUserVO,
} from './data';
import {
  banUser,
  changeUserRole,
  listAdminUsers,
  listBanRecords,
  unbanUser,
} from './service';

const roleColor: Record<string, string> = {
  user: 'default',
  admin: 'blue',
  super_admin: 'gold',
};

const statusColor: Record<number, string> = {
  0: 'green',
  1: 'red',
  2: 'default',
};

const banRecordStatus: Record<
  AdminBanRecord['recordStatus'],
  { color: string; text: string }
> = {
  active: { color: 'red', text: '生效中' },
  revoked: { color: 'blue', text: '已解除' },
  expired: { color: 'default', text: '已到期' },
  unknown: { color: 'default', text: '未知' },
};

interface BanFormValues {
  reason: string;
  internalRemark?: string;
  endAt?: Dayjs;
}

interface UnbanFormValues {
  reason: string;
}

const AdminUsersPage: React.FC = () => {
  const { message } = App.useApp();
  const access = useAccess();
  const { initialState } = useModel('@@initialState');
  const actionRef = useRef<ActionType | undefined>(undefined);

  const [detail, setDetail] = useState<AdminUserVO | null>(null);
  const [acting, setActing] = useState(false);
  const [banTarget, setBanTarget] = useState<AdminUserVO | null>(null);
  const [unbanTarget, setUnbanTarget] = useState<AdminUserVO | null>(null);
  const [historyTarget, setHistoryTarget] = useState<AdminUserVO | null>(null);
  const [banRecords, setBanRecords] = useState<AdminBanRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [banForm] = Form.useForm<BanFormValues>();
  const [unbanForm] = Form.useForm<UnbanFormValues>();

  const currentAccount = initialState?.currentUser?.userid;
  const currentRole = initialState?.currentUser?.access as
    | AdminRole
    | undefined;

  const handleChangeRole = async (row: AdminUserVO, next: AdminRole) => {
    setActing(true);
    try {
      await ensureCsrfToken(true);
      await changeUserRole(row.userid, next);
      message.success(
        next === 'admin' ? '已授予管理员权限' : '已撤销管理员权限',
      );
      actionRef.current?.reload();
    } finally {
      setActing(false);
    }
  };

  const handleBan = async (values: BanFormValues) => {
    if (!banTarget) return;
    setActing(true);
    try {
      await ensureCsrfToken(true);
      await banUser(banTarget.userid, {
        reason: values.reason.trim(),
        internalRemark: values.internalRemark?.trim() || undefined,
        endAt: values.endAt?.format('YYYY-MM-DDTHH:mm:ss'),
      });
      message.success(`已封禁账号 ${banTarget.userid}`);
      setBanTarget(null);
      banForm.resetFields();
      actionRef.current?.reload();
    } finally {
      setActing(false);
    }
  };

  const handleUnban = async (values: UnbanFormValues) => {
    if (!unbanTarget) return;
    setActing(true);
    try {
      await ensureCsrfToken(true);
      await unbanUser(unbanTarget.userid, { reason: values.reason.trim() });
      message.success(`已解除账号 ${unbanTarget.userid} 的封禁`);
      setUnbanTarget(null);
      unbanForm.resetFields();
      actionRef.current?.reload();
    } finally {
      setActing(false);
    }
  };

  const openBanHistory = async (row: AdminUserVO) => {
    setHistoryTarget(row);
    setBanRecords([]);
    setHistoryLoading(true);
    try {
      const response = await listBanRecords(row.userid);
      setBanRecords(response.data ?? []);
    } finally {
      setHistoryLoading(false);
    }
  };

  const columns: ProColumns<AdminUserVO>[] = [
    {
      title: '用户',
      dataIndex: 'nickname',
      width: 200,
      render: (_, row) => (
        <Space>
          <Image
            src={row.avatarUrl}
            width={28}
            height={28}
            style={{ borderRadius: '50%', objectFit: 'cover' }}
            preview={false}
            alt={row.nickname}
          />
          <Typography.Text>{row.nickname}</Typography.Text>
        </Space>
      ),
      fieldProps: {
        placeholder: '输入昵称模糊搜索',
      },
    },
    {
      title: '账号',
      dataIndex: 'userid',
      width: 140,
      copyable: true,
      fieldProps: {
        placeholder: '输入账号精确查询',
      },
    },
    {
      title: '性别',
      dataIndex: 'gender',
      width: 70,
      search: false,
      render: (_, row) => genderText(row.gender),
    },
    {
      title: '角色',
      dataIndex: 'role',
      width: 120,
      valueType: 'select',
      valueEnum: {
        user: { text: '普通用户' },
        admin: { text: '管理员' },
        super_admin: { text: '超级管理员' },
      },
      render: (_, row) => (
        <Tag color={roleColor[row.role]}>{roleText(row.role)}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      valueType: 'select',
      valueEnum: {
        0: { text: '正常' },
        1: { text: '已禁用' },
      },
      render: (_, row) => (
        <Tag color={statusColor[row.status] ?? 'default'}>
          {statusText(row.status)}
        </Tag>
      ),
    },
    {
      title: '注册时间',
      dataIndex: 'createdAt',
      width: 130,
      search: false,
      render: (_, row) => formatTime(row.createdAt),
    },
    {
      title: '最近登录',
      dataIndex: 'lastLoginAt',
      width: 130,
      search: false,
      render: (_, row) => formatTime(row.lastLoginAt),
    },
    {
      title: '操作',
      key: 'action',
      width: 280,
      search: false,
      fixed: 'right',
      render: (_, row) => (
        <Space>
          <Button type="link" size="small" onClick={() => setDetail(row)}>
            查看
          </Button>
          <BanHistoryButton
            row={row}
            currentAccount={currentAccount}
            currentRole={currentRole}
            onOpen={openBanHistory}
          />
          <BanActionButton
            row={row}
            currentAccount={currentAccount}
            currentRole={currentRole}
            acting={acting}
            onBan={setBanTarget}
            onUnban={setUnbanTarget}
          />
          {access.canSuper && (
            <RoleActionButton
              row={row}
              currentAccount={currentAccount}
              acting={acting}
              onChangeRole={handleChangeRole}
            />
          )}
        </Space>
      ),
    },
  ];

  return (
    <PageContainer
      title="用户管理"
      content={
        access.canSuper
          ? '超级管理员可管理普通用户和管理员的封禁，并可授予或撤销管理员权限。'
          : '管理员可查看用户并封禁或解封普通用户。'
      }
    >
      {access.canSuper && (
        <Alert
          style={{ marginBottom: 16 }}
          type="info"
          showIcon
          message="授权规则"
          description="只能授予或撤销“管理员”角色；不能修改超级管理员；不能操作自己的角色；被禁用的账号不能变更角色。"
        />
      )}
      <ProTable<AdminUserVO>
        headerTitle="用户列表"
        actionRef={actionRef}
        rowKey="userid"
        search={{
          labelWidth: 72,
        }}
        pagination={{
          defaultPageSize: 10,
          pageSizeOptions: ['10', '20'],
          showSizeChanger: true,
        }}
        request={async (params) => {
          const { current, pageSize, userid, nickname, role, status } =
            params as unknown as AdminUserQuery;
          const response = await listAdminUsers({
            current,
            pageSize,
            userid,
            nickname,
            role,
            status,
          });
          return {
            data: response.data?.list ?? [],
            total: response.data?.total ?? 0,
            success: true,
          };
        }}
        columns={columns}
      />
      <Drawer
        title={`用户详情：${detail?.nickname ?? ''}`}
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        width={400}
      >
        {detail && (
          <>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <Image
                src={detail.avatarUrl}
                width={96}
                height={96}
                style={{ borderRadius: '50%', objectFit: 'cover' }}
                alt={detail.nickname}
              />
            </div>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="账号">
                {detail.userid}
              </Descriptions.Item>
              <Descriptions.Item label="昵称">
                {detail.nickname}
              </Descriptions.Item>
              <Descriptions.Item label="性别">
                {genderText(detail.gender)}
              </Descriptions.Item>
              <Descriptions.Item label="角色">
                <Tag color={roleColor[detail.role]}>
                  {roleText(detail.role)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={statusColor[detail.status] ?? 'default'}>
                  {statusText(detail.status)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="注册时间">
                {formatTime(detail.createdAt)}
              </Descriptions.Item>
              <Descriptions.Item label="最近登录">
                {formatTime(detail.lastLoginAt)}
              </Descriptions.Item>
            </Descriptions>
            <Typography.Paragraph type="secondary" style={{ marginTop: 16 }}>
              出于隐私保护，手机号、邮箱等个人私密信息不在此界面展示。
            </Typography.Paragraph>
          </>
        )}
      </Drawer>
      <Modal
        title={`封禁账号：${banTarget?.userid ?? ''}`}
        open={Boolean(banTarget)}
        okText="确认封禁"
        okButtonProps={{ danger: true }}
        confirmLoading={acting}
        onOk={() => banForm.submit()}
        onCancel={() => {
          setBanTarget(null);
          banForm.resetFields();
        }}
        destroyOnHidden
      >
        <Alert
          type="warning"
          showIcon
          message="封禁成功后，该账号现有登录会话会立即失效。"
          style={{ marginBottom: 16 }}
        />
        <Form form={banForm} layout="vertical" onFinish={handleBan}>
          <Form.Item
            name="reason"
            label="用户可见原因"
            rules={[
              { required: true, whitespace: true, message: '请输入封禁原因' },
              { max: 500, message: '封禁原因不能超过 500 个字符' },
            ]}
          >
            <Input.TextArea rows={3} showCount maxLength={500} />
          </Form.Item>
          <Form.Item
            name="endAt"
            label="封禁截止时间"
            extra="不填写表示永久封禁"
            rules={[
              {
                validator: (_, value: Dayjs | undefined) =>
                  !value || value.isAfter(dayjs())
                    ? Promise.resolve()
                    : Promise.reject(new Error('截止时间必须晚于当前时间')),
              },
            ]}
          >
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="internalRemark"
            label="内部备注"
            extra="仅管理员可见"
            rules={[{ max: 1000, message: '内部备注不能超过 1000 个字符' }]}
          >
            <Input.TextArea rows={2} showCount maxLength={1000} />
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title={`解除封禁：${unbanTarget?.userid ?? ''}`}
        open={Boolean(unbanTarget)}
        okText="确认解封"
        confirmLoading={acting}
        onOk={() => unbanForm.submit()}
        onCancel={() => {
          setUnbanTarget(null);
          unbanForm.resetFields();
        }}
        destroyOnHidden
      >
        <Form form={unbanForm} layout="vertical" onFinish={handleUnban}>
          <Form.Item
            name="reason"
            label="解封原因"
            rules={[
              { required: true, whitespace: true, message: '请输入解封原因' },
              { max: 500, message: '解封原因不能超过 500 个字符' },
            ]}
          >
            <Input.TextArea rows={3} showCount maxLength={500} />
          </Form.Item>
        </Form>
      </Modal>
      <Drawer
        title={`封禁记录：${historyTarget?.userid ?? ''}`}
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        width={560}
      >
        <List
          loading={historyLoading}
          dataSource={banRecords}
          locale={{ emptyText: '暂无封禁记录' }}
          renderItem={(record) => {
            const status = banRecordStatus[record.recordStatus];
            return (
              <List.Item>
                <List.Item.Meta
                  title={
                    <Space>
                      <Tag color={status.color}>{status.text}</Tag>
                      <Typography.Text>{record.reason}</Typography.Text>
                    </Space>
                  }
                  description={
                    <Space direction="vertical" size={2}>
                      <span>开始：{formatTime(record.startAt)}</span>
                      <span>
                        截止：
                        {record.endAt ? formatTime(record.endAt) : '永久封禁'}
                      </span>
                      <span>执行管理员 ID：{record.operatorId}</span>
                      {record.internalRemark && (
                        <span>内部备注：{record.internalRemark}</span>
                      )}
                      {record.revokedAt && (
                        <span>
                          解封：{formatTime(record.revokedAt)}；原因：
                          {record.revokedReason || '未填写'}
                        </span>
                      )}
                    </Space>
                  }
                />
              </List.Item>
            );
          }}
        />
      </Drawer>
    </PageContainer>
  );
};

const BanHistoryButton: React.FC<{
  row: AdminUserVO;
  currentAccount?: string;
  currentRole?: AdminRole;
  onOpen: (row: AdminUserVO) => void;
}> = ({ row, currentAccount, currentRole, onOpen }) => {
  const disabledReason = getBanActionDisabledReason(
    currentRole,
    currentAccount,
    row,
  );
  return (
    <Tooltip title={disabledReason || undefined}>
      <Button
        type="link"
        size="small"
        disabled={Boolean(disabledReason)}
        onClick={() => onOpen(row)}
      >
        封禁记录
      </Button>
    </Tooltip>
  );
};

const BanActionButton: React.FC<{
  row: AdminUserVO;
  currentAccount?: string;
  currentRole?: AdminRole;
  acting: boolean;
  onBan: (row: AdminUserVO) => void;
  onUnban: (row: AdminUserVO) => void;
}> = ({ row, currentAccount, currentRole, acting, onBan, onUnban }) => {
  const disabledReason = getBanActionDisabledReason(
    currentRole,
    currentAccount,
    row,
  );
  const banned = row.status === 1;
  return (
    <Tooltip title={disabledReason || undefined}>
      <Button
        type="link"
        size="small"
        danger={!banned}
        disabled={Boolean(disabledReason)}
        loading={acting}
        onClick={() => (banned ? onUnban(row) : onBan(row))}
      >
        {banned ? '解封' : '封禁'}
      </Button>
    </Tooltip>
  );
};

const RoleActionButton: React.FC<{
  row: AdminUserVO;
  currentAccount?: string;
  acting: boolean;
  onChangeRole: (row: AdminUserVO, next: AdminRole) => Promise<void>;
}> = ({ row, currentAccount, acting, onChangeRole }) => {
  const isSuperRow = row.role === 'super_admin';
  const isSelf = row.userid === currentAccount;
  const disabledReason = isSuperRow
    ? '不能修改超级管理员的角色'
    : isSelf
      ? '不能修改自己的角色'
      : row.status !== 0
        ? '仅对正常状态的账号操作'
        : '';

  if (disabledReason) {
    return (
      <Tooltip title={disabledReason}>
        <Button type="link" size="small" disabled>
          {row.role === 'admin' ? '取消管理员' : '设为管理员'}
        </Button>
      </Tooltip>
    );
  }

  if (row.role === 'admin') {
    return (
      <Popconfirm
        title={`确定取消 ${row.userid} 的管理员权限吗？`}
        okText="取消管理员"
        okButtonProps={{ danger: true }}
        onConfirm={() => onChangeRole(row, 'user')}
      >
        <Button type="link" size="small" danger loading={acting}>
          取消管理员
        </Button>
      </Popconfirm>
    );
  }

  return (
    <Popconfirm
      title={`确定将 ${row.userid} 设为管理员吗？`}
      okText="设为管理员"
      onConfirm={() => onChangeRole(row, 'admin')}
    >
      <Button type="link" size="small" loading={acting}>
        设为管理员
      </Button>
    </Popconfirm>
  );
};

export default AdminUsersPage;
