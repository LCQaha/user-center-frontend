import {
  ApiOutlined,
  CodeOutlined,
  DatabaseOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { Card, Col, Row, Space, Tag, Typography } from 'antd';
import React from 'react';
import './Welcome.css';

const { Paragraph, Text, Title } = Typography;

const featureCards = [
  {
    title: '账户体系',
    description: '支持注册、登录、退出，以及账号、昵称、性别和头像等资料维护。',
    icon: <UserOutlined />,
  },
  {
    title: '联系方式',
    description:
      '绑定邮箱可用于密码登录、找回密码和生成 Gravatar 头像。更换时需验证当前密码和新邮箱。',
    icon: <ApiOutlined />,
  },
  {
    title: '权限与封禁',
    description:
      '区分普通用户与管理员权限，提供用户封禁、手动解封和封禁记录查询。',
    icon: <SafetyCertificateOutlined />,
  },
  {
    title: '用户管理',
    description: '提供用户检索、账户资料查看，以及管理员侧的用户管理能力。',
    icon: <TeamOutlined />,
  },
] as const;

const Welcome: React.FC = () => {
  return (
    <PageContainer title={false}>
      <section className="welcome-hero">
        <Tag color="blue">USER CENTER</Tag>
        <Title level={1}>用户中心</Title>
        <Paragraph>
          一个前后端分离的账户与权限管理项目，围绕真实后端接口组织页面和业务流程。
        </Paragraph>
        <Space wrap size={[8, 8]}>
          <Tag>React 19</Tag>
          <Tag>TypeScript</Tag>
          <Tag>Umi Max</Tag>
          <Tag>Ant Design</Tag>
          <Tag>Spring Boot 2.6</Tag>
          <Tag>Spring Security</Tag>
          <Tag>MyBatis-Plus</Tag>
          <Tag>MySQL</Tag>
        </Space>
      </section>

      <Row gutter={[16, 16]}>
        {featureCards.map((feature) => (
          <Col key={feature.title} xs={24} md={12}>
            <Card className="welcome-feature-card">
              <Space align="start" size={16}>
                <span className="welcome-feature-icon">{feature.icon}</span>
                <div>
                  <Title level={4}>{feature.title}</Title>
                  <Paragraph type="secondary">{feature.description}</Paragraph>
                </div>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>

      <Card className="welcome-architecture" title="请求链路">
        <Space orientation="vertical" size={12}>
          <Space align="start">
            <CodeOutlined />
            <Text>
              前端统一请求 <Text code>/api/**</Text>
              ，开发代理和生产反向代理在转发时去除
              <Text code>/api</Text> 前缀。
            </Text>
          </Space>
          <Space align="start">
            <DatabaseOutlined />
            <Text>
              后端直接暴露业务路径，以 MySQL 保存账户和封禁记录，并以 Session
              维护登录状态。
            </Text>
          </Space>
          <Space align="start">
            <SafetyCertificateOutlined />
            <Text>写操作使用 CSRF 防护；权限与封禁状态在服务端统一校验。</Text>
          </Space>
        </Space>
      </Card>
    </PageContainer>
  );
};

export default Welcome;
