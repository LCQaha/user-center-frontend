import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useAccess, useModel } from '@umijs/max';
import {
  App,
  Alert,
  Button,
  Descriptions,
  Drawer,
  Image,
  Popconfirm,
  Space,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import React, { useRef, useState } from 'react';
import type { AdminRole, AdminUserQuery, AdminUserVO } from './data';
import { changeUserRole, listAdminUsers } from './service';
import { ensureCsrfToken } from '@/utils/csrf';
import {
  formatTime,
  genderText,
  roleText,
  statusText,
} from '@/utils/userMeta';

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

const AdminUsersPage: React.FC = () => {
  const { message } = App.useApp();
  const access = useAccess();
  const { initialState } = useModel('@@initialState');
  const actionRef = useRef<ActionType | undefined>(undefined);

  const [detail, setDetail] = useState<AdminUserVO | null>(null);
  const [acting, setActing] = useState(false);

  const currentAccount = initialState?.currentUser?.userid;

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
      width: 170,
      search: false,
      fixed: 'right',
      render: (_, row) => (
        <Space>
          <Button
            type="link"
            size="small"
            onClick={() => setDetail(row)}
          >
            查看
          </Button>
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
          ? '超级管理员可查看全部用户信息（隐私字段除外），并可授予 / 撤销任意普通用户的管理员权限。'
          : '管理员可查看全部用户信息（隐私字段除外）。'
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
    </PageContainer>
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
