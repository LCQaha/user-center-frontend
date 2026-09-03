import { UserOutlined } from '@ant-design/icons';
import {
  PageContainer,
  ProList,
  type ProColumns,
} from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { Avatar, Card, Image, Typography } from 'antd';
import React from 'react';
import type { PublicUserVO, UserSearchParams } from './data.d';
import { searchUsers } from './service';

/**
 * 员工信息查询页：日常搜索其他用户。
 * 搜索结果以卡片展示：左侧头像，右侧上方昵称、下方 ID。
 * 搜索表单只保留昵称和 ID，头像仅出现在结果卡片中。
 */
const UserSearchPage: React.FC = () => {
  const intl = useIntl();
  const t = (id: string, defaultMessage: string) =>
    intl.formatMessage({ id, defaultMessage });

  // columns 只负责搜索表单；卡片内容由 itemRender 完全自定义。
  const columns: ProColumns<PublicUserVO>[] = [
    {
      title: t('pages.userSearch.nickname', '昵称'),
      dataIndex: 'nickname',
      fieldProps: {
        placeholder: t('pages.userSearch.nicknamePlaceholder', '输入昵称模糊搜索'),
      },
    },
    {
      title: t('pages.userSearch.userAccount', '账号'),
      dataIndex: 'userid',
      fieldProps: {
        placeholder: t(
          'pages.userSearch.userAccountPlaceholder',
          '输入账号精确查询',
        ),
      },
    },
  ];

  return (
    <PageContainer>
      <ProList<PublicUserVO, UserSearchParams>
        headerTitle={t('pages.userSearch.headerTitle', '用户搜索')}
        rowKey="userid"
        search={{ labelWidth: 96 }}
        columns={columns}
        grid={{ gutter: 16, xs: 1, sm: 2, md: 3, lg: 4 }}
        pagination={{
          defaultPageSize: 10,
          pageSizeOptions: ['10', '20'],
          showSizeChanger: true,
          // 分页右侧出现"跳至第 n 页"输入框
          showQuickJumper: true,
        }}
        request={async (params) => {
          const { current, pageSize, userid, nickname } = params;
          // 方案A：搜索必须至少提供一个条件（账号或昵称），空条件直接返回空结果，
          // 不发请求——后端对空条件同样返回空页，这里拦截是为了省一次网络往返。
          if (!userid?.trim() && !nickname?.trim()) {
            return { data: [], total: 0, success: true };
          }
          const response = await searchUsers({
            current,
            pageSize,
            userid,
            nickname,
          });
          return {
            data: response.data?.list ?? [],
            total: response.data?.total ?? 0,
            success: true,
          };
        }}
        itemRender={(item) => (
          <Card hoverable className="w-full">
            <div className="flex items-center gap-3">
              {item.avatarUrl ? (
                <Image
                  src={item.avatarUrl}
                  alt={item.nickname}
                  width={48}
                  height={48}
                  preview={false}
                  style={{ borderRadius: '50%' }}
                />
              ) : (
                <Avatar size={48} icon={<UserOutlined />} />
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-semibold">
                  {item.nickname}
                </div>
                <Typography.Text type="secondary" className="text-xs">
                  userid: {item.userid}
                </Typography.Text>
              </div>
            </div>
          </Card>
        )}
      />
    </PageContainer>
  );
};

export default UserSearchPage;
