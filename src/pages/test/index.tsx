import {
  ApartmentOutlined,
  ApiOutlined,
  AppstoreOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  AuditOutlined,
  BellOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CloudServerOutlined,
  DatabaseOutlined,
  DownloadOutlined,
  FileDoneOutlined,
  FilterOutlined,
  GlobalOutlined,
  KeyOutlined,
  LockOutlined,
  MenuOutlined,
  MoreOutlined,
  PlusOutlined,
  RightOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  SecurityScanOutlined,
  SettingOutlined,
  TeamOutlined,
  UserOutlined,
  WarningFilled,
} from '@ant-design/icons';
import { history, Link, useLocation, useModel } from '@umijs/max';
import React, { useCallback, useEffect, useState } from 'react';
import type { PublicUserVO } from '../search/users/data.d';
import { searchUsers } from '../search/users/service';
import './index.css';

type Tone = 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'cyan' | 'slate';

type StatusTagProps = React.PropsWithChildren<{
  tone?: Tone;
  dot?: boolean;
}>;

const StatusTag: React.FC<StatusTagProps> = ({
  children,
  tone = 'slate',
  dot = false,
}) => (
  <span className={`prototype-tag prototype-tag-${tone}`}>
    {dot && <span className="prototype-tag-dot" />}
    {children}
  </span>
);

const Avatar: React.FC<{
  name: string;
  src?: string;
  color?: 'blue' | 'green' | 'amber' | 'purple' | 'cyan';
}> = ({ name, src, color = 'blue' }) => (
  <span className={`prototype-avatar prototype-avatar-${color}`}>
    {src ? <img src={src} alt="" /> : name.slice(0, 1)}
  </span>
);

const navigation = [
  {
    label: '战略面板',
    items: [
      {
        path: '/test/overview',
        label: '系统总览',
        icon: <AppstoreOutlined />,
      },
    ],
  },
  {
    label: '组织与账号',
    items: [
      { path: '/test/users', label: '用户管理', icon: <TeamOutlined /> },
      {
        path: '/test/organizations',
        label: '组织架构',
        icon: <ApartmentOutlined />,
      },
    ],
  },
  {
    label: '权限与治理',
    items: [
      {
        path: '/test/roles',
        label: '角色权限',
        icon: <SafetyCertificateOutlined />,
      },
      { path: '/test/audit', label: '审计日志', icon: <AuditOutlined /> },
      {
        path: '/test/risk',
        label: '安全风控',
        icon: <SecurityScanOutlined />,
      },
    ],
  },
  {
    label: '业务协作',
    items: [
      {
        path: '/test/workflows',
        label: '流程审批',
        icon: <FileDoneOutlined />,
      },
    ],
  },
  {
    label: '平台配置',
    items: [
      {
        path: '/test/settings',
        label: '系统设置',
        icon: <SettingOutlined />,
      },
    ],
  },
];

const pageMeta: Record<string, { title: string; eyebrow: string }> = {
  '/test/overview': { title: '系统总览', eyebrow: '战略面板' },
  '/test/users': { title: '用户管理', eyebrow: '组织与账号' },
  '/test/organizations': { title: '组织架构', eyebrow: '组织与账号' },
  '/test/roles': { title: '角色权限', eyebrow: '权限与治理' },
  '/test/audit': { title: '审计日志', eyebrow: '权限与治理' },
  '/test/risk': { title: '安全风控', eyebrow: '权限与治理' },
  '/test/workflows': { title: '流程审批', eyebrow: '业务协作' },
  '/test/settings': { title: '系统设置', eyebrow: '平台配置' },
};

const PageHeader: React.FC<{
  title: string;
  description: string;
  children?: React.ReactNode;
}> = ({ title, description, children }) => (
  <div className="prototype-page-heading">
    <div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
    {children && <div className="prototype-page-actions">{children}</div>}
  </div>
);

const Button: React.FC<
  React.PropsWithChildren<{
    primary?: boolean;
    icon?: React.ReactNode;
  }>
> = ({ children, primary = false, icon }) => (
  <button
    type="button"
    className={`prototype-button${primary ? ' prototype-button-primary' : ''}`}
  >
    {icon}
    {children}
  </button>
);

const MetricCard: React.FC<{
  label: string;
  value: string;
  note: string;
  trend?: 'up' | 'down' | 'flat';
  tone: Tone;
  icon: React.ReactNode;
}> = ({ label, value, note, trend = 'up', tone, icon }) => (
  <article className="prototype-card prototype-metric-card">
    <div className={`prototype-metric-icon prototype-icon-${tone}`}>{icon}</div>
    <div className="prototype-metric-copy">
      <span>{label}</span>
      <strong>{value}</strong>
      <small className={`prototype-trend prototype-trend-${trend}`}>
        {trend === 'up' && <ArrowUpOutlined />}
        {trend === 'down' && <ArrowDownOutlined />}
        {note}
      </small>
    </div>
  </article>
);

const MiniBars: React.FC<{ values: number[] }> = ({ values }) => (
  <div className="prototype-mini-bars" aria-hidden="true">
    {values.map((value) => (
      <span key={value} style={{ height: `${value}%` }} />
    ))}
  </div>
);

const OverviewPage = () => {
  const capabilities = [
    {
      icon: <TeamOutlined />,
      title: '用户与组织',
      description: '账号全生命周期、部门归属、批量导入与离职交接。',
      stage: 'P0 必做',
      tone: 'blue' as Tone,
      progress: 64,
      path: '/test/users',
    },
    {
      icon: <SafetyCertificateOutlined />,
      title: '权限治理',
      description: 'RBAC 角色、数据范围、临时授权与权限回收。',
      stage: 'P0 必做',
      tone: 'purple' as Tone,
      progress: 38,
      path: '/test/roles',
    },
    {
      icon: <AuditOutlined />,
      title: '审计与合规',
      description: '关键操作留痕、多维检索、日志导出与异常行为追溯。',
      stage: 'P1 建议',
      tone: 'cyan' as Tone,
      progress: 12,
      path: '/test/audit',
    },
    {
      icon: <SecurityScanOutlined />,
      title: '安全风控',
      description: '异地登录、暴力破解、高危操作与策略联动。',
      stage: 'P1 建议',
      tone: 'amber' as Tone,
      progress: 8,
      path: '/test/risk',
    },
    {
      icon: <FileDoneOutlined />,
      title: '流程与工单',
      description: '入离职、权限申请、资源开通和服务工单。',
      stage: 'P1 建议',
      tone: 'green' as Tone,
      progress: 4,
      path: '/test/workflows',
    },
    {
      icon: <ApiOutlined />,
      title: '开放集成',
      description: 'SSO、LDAP / AD、Webhook、OpenAPI 密钥与应用市场。',
      stage: 'P2 增强',
      tone: 'slate' as Tone,
      progress: 0,
      path: '/test/settings',
    },
  ];

  return (
    <>
      <PageHeader
        title="从账号系统，走向组织级身份中台"
        description="这不是功能堆叠，而是一条按价值、风险和实施成本排好的演进路线。"
      >
        <Button icon={<DownloadOutlined />}>导出蓝图</Button>
        <Button primary icon={<PlusOutlined />}>
          创建里程碑
        </Button>
      </PageHeader>

      <section className="prototype-vision-grid">
        <article className="prototype-vision-card">
          <div className="prototype-vision-orb prototype-vision-orb-one" />
          <div className="prototype-vision-orb prototype-vision-orb-two" />
          <div className="prototype-vision-content">
            <StatusTag tone="cyan" dot>
              2026 产品蓝图
            </StatusTag>
            <h2>让每个账号可管、每次授权可控、每个动作可追溯</h2>
            <p>
              先补齐用户、组织和权限三项底座，再建立审计与安全闭环，最后用流程和开放能力承接业务。
            </p>
            <div className="prototype-roadmap-line">
              <div className="prototype-roadmap-step is-current">
                <span>01</span>
                <div>
                  <strong>账号底座</strong>
                  <small>0–3 个月</small>
                </div>
              </div>
              <div className="prototype-roadmap-step">
                <span>02</span>
                <div>
                  <strong>治理闭环</strong>
                  <small>3–6 个月</small>
                </div>
              </div>
              <div className="prototype-roadmap-step">
                <span>03</span>
                <div>
                  <strong>平台化</strong>
                  <small>6–12 个月</small>
                </div>
              </div>
            </div>
          </div>
        </article>

        <article className="prototype-card prototype-priority-card">
          <div className="prototype-card-heading">
            <div>
              <span className="prototype-kicker">本季建议</span>
              <h3>优先做好 3 件事</h3>
            </div>
            <StatusTag tone="green">可落地</StatusTag>
          </div>
          <ol className="prototype-priority-list">
            <li>
              <span>1</span>
              <div>
                <strong>用户状态与生命周期</strong>
                <small>正常、冻结、离职与批量操作</small>
              </div>
              <StatusTag tone="blue">2 周</StatusTag>
            </li>
            <li>
              <span>2</span>
              <div>
                <strong>角色与数据权限</strong>
                <small>菜单、按钮、接口与数据范围</small>
              </div>
              <StatusTag tone="purple">3 周</StatusTag>
            </li>
            <li>
              <span>3</span>
              <div>
                <strong>关键操作审计</strong>
                <small>登录、授权、导出和配置变更</small>
              </div>
              <StatusTag tone="cyan">2 周</StatusTag>
            </li>
          </ol>
        </article>
      </section>

      <section className="prototype-metric-grid">
        <MetricCard
          label="总用户数"
          value="12,486"
          note="较上月 +8.2%"
          tone="blue"
          icon={<TeamOutlined />}
        />
        <MetricCard
          label="活跃率"
          value="78.6%"
          note="较上月 +3.4%"
          tone="green"
          icon={<ArrowUpOutlined />}
        />
        <MetricCard
          label="待处理风险"
          value="17"
          note="较昨日 -12.0%"
          trend="down"
          tone="amber"
          icon={<WarningFilled />}
        />
        <MetricCard
          label="平均审批时长"
          value="4.2h"
          note="SLA 内完成 94%"
          trend="flat"
          tone="purple"
          icon={<ClockCircleOutlined />}
        />
      </section>

      <section className="prototype-section-heading">
        <div>
          <span className="prototype-kicker">能力地图</span>
          <h2>你可以从这 6 组能力里挑选</h2>
        </div>
        <span className="prototype-section-note">点击卡片查看对应页面</span>
      </section>

      <section className="prototype-capability-grid">
        {capabilities.map((capability) => (
          <Link
            key={capability.title}
            to={capability.path}
            className="prototype-card prototype-capability-card"
          >
            <div
              className={`prototype-capability-icon prototype-icon-${capability.tone}`}
            >
              {capability.icon}
            </div>
            <div className="prototype-capability-copy">
              <div>
                <h3>{capability.title}</h3>
                <StatusTag tone={capability.tone}>{capability.stage}</StatusTag>
              </div>
              <p>{capability.description}</p>
              <div className="prototype-progress-row">
                <div className="prototype-progress-track">
                  <span style={{ width: `${capability.progress}%` }} />
                </div>
                <small>{capability.progress}%</small>
              </div>
            </div>
            <RightOutlined className="prototype-card-arrow" />
          </Link>
        ))}
      </section>

      <section className="prototype-two-column">
        <article className="prototype-card prototype-activity-card">
          <div className="prototype-card-heading">
            <div>
              <span className="prototype-kicker">运营趋势</span>
              <h3>7 日活跃用户</h3>
            </div>
            <StatusTag tone="blue">9,814 人</StatusTag>
          </div>
          <div className="prototype-chart-wrap">
            <div className="prototype-chart-total">
              <strong>78.6%</strong>
              <small>组织活跃率</small>
            </div>
            <MiniBars
              values={[42, 58, 49, 72, 66, 84, 77, 92, 80, 96, 88, 100]}
            />
          </div>
          <div className="prototype-chart-legend">
            <span>周一</span>
            <span>周三</span>
            <span>周五</span>
            <span>今日</span>
          </div>
        </article>
        <article className="prototype-card prototype-health-card">
          <div className="prototype-card-heading">
            <div>
              <span className="prototype-kicker">系统健康</span>
              <h3>核心服务状态</h3>
            </div>
            <StatusTag tone="green" dot>
              全部正常
            </StatusTag>
          </div>
          <div className="prototype-health-list">
            {[
              ['身份认证服务', '99.99%', '48 ms'],
              ['权限决策引擎', '99.98%', '32 ms'],
              ['审计日志管道', '99.97%', '86 ms'],
              ['消息通知服务', '99.95%', '112 ms'],
            ].map(([name, uptime, latency]) => (
              <div key={name}>
                <span className="prototype-health-dot" />
                <strong>{name}</strong>
                <small>{uptime}</small>
                <small>{latency}</small>
              </div>
            ))}
          </div>
        </article>
      </section>
    </>
  );
};

type PrototypeUser = {
  name: string;
  account: string;
  org: string;
  role: string;
  active: string;
  status: string;
  color: 'blue' | 'green' | 'amber' | 'purple' | 'cyan';
  avatarUrl?: string;
};

const previewUsers: PrototypeUser[] = [
  {
    name: '陈思远',
    account: 'chen.siyuan',
    org: '研发中心 / 平台组',
    role: '系统管理员',
    active: '2 分钟前',
    status: '正常',
    color: 'blue',
  },
  {
    name: '林夏',
    account: 'lin.xia',
    org: '产品中心 / 用户产品',
    role: '产品经理',
    active: '18 分钟前',
    status: '正常',
    color: 'purple',
  },
  {
    name: '宋明月',
    account: 'song.mingyue',
    org: '客户成功部',
    role: '运营主管',
    active: '1 小时前',
    status: '正常',
    color: 'green',
  },
  {
    name: '周晓宇',
    account: 'zhou.xiaoyu',
    org: '华东大区 / 上海',
    role: '区域销售',
    active: '3 天前',
    status: '需复核',
    color: 'amber',
  },
  {
    name: '赵可',
    account: 'zhao.ke',
    org: '外部协作者',
    role: '临时访客',
    active: '从未登录',
    status: '待激活',
    color: 'cyan',
  },
];

const toPrototypeUser = (user: PublicUserVO): PrototypeUser => ({
  name: user.nickname || user.userid,
  account: user.userid,
  org: '公开资料',
  role: '普通用户',
  active: '实时查询结果',
  status: '正常',
  color: 'blue',
  avatarUrl: user.avatarUrl,
});

const USER_PAGE_SIZE = 10;

const UsersPage = () => {
  const location = useLocation();
  const urlKeyword = new URLSearchParams(location.search).get('keyword') ?? '';
  const [keyword, setKeyword] = useState(urlKeyword);
  const [activeKeyword, setActiveKeyword] = useState('');
  const [users, setUsers] = useState<PrototypeUser[]>(previewUsers);
  const [total, setTotal] = useState(12486);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);

  const executeSearch = useCallback(async (rawKeyword: string, page = 1) => {
    const normalizedKeyword = rawKeyword.trim();
    setActiveKeyword(normalizedKeyword);
    setCurrentPage(page);
    setSearchFailed(false);

    if (!normalizedKeyword) {
      setUsers(previewUsers);
      setTotal(12486);
      return;
    }

    const accountKeyword = normalizedKeyword.startsWith('@')
      ? normalizedKeyword.slice(1)
      : normalizedKeyword;
    const isAccountSearch = /^[a-z][\w.-]{2,}$/i.test(accountKeyword);

    setLoading(true);
    try {
      const response = await searchUsers({
        current: page,
        pageSize: USER_PAGE_SIZE,
        userid: isAccountSearch ? accountKeyword : undefined,
        nickname: isAccountSearch ? undefined : normalizedKeyword,
      });
      const result = response.data;
      setUsers((result?.list ?? []).map(toPrototypeUser));
      setTotal(result?.total ?? 0);
    } catch {
      setSearchFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setKeyword(urlKeyword);
    void executeSearch(urlKeyword, 1);
  }, [executeSearch, urlKeyword]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedKeyword = keyword.trim();
    const nextSearch = normalizedKeyword
      ? `?keyword=${encodeURIComponent(normalizedKeyword)}`
      : '';

    if (location.search === nextSearch) {
      void executeSearch(normalizedKeyword, 1);
      return;
    }
    history.replace(`/test/users${nextSearch}`);
  };

  const pageCount = Math.max(1, Math.ceil(total / USER_PAGE_SIZE));
  const firstVisiblePage = Math.min(
    Math.max(1, currentPage - 1),
    Math.max(1, pageCount - 2),
  );
  const visiblePages = Array.from(
    { length: Math.min(3, pageCount) },
    (_, index) => firstVisiblePage + index,
  );

  return (
    <>
      <PageHeader
        title="用户管理"
        description="统一管理账号、身份、组织归属和整个用户生命周期。"
      >
        <Button icon={<DownloadOutlined />}>批量导入</Button>
        <Button primary icon={<PlusOutlined />}>
          新增用户
        </Button>
      </PageHeader>
      <section className="prototype-metric-grid prototype-metric-grid-compact">
        <MetricCard
          label="全部用户"
          value="12,486"
          note="本月新增 164"
          tone="blue"
          icon={<TeamOutlined />}
        />
        <MetricCard
          label="今日活跃"
          value="6,281"
          note="活跃率 50.3%"
          tone="green"
          icon={<CheckCircleFilled />}
        />
        <MetricCard
          label="待激活"
          value="38"
          note="7 天内即将过期"
          trend="flat"
          tone="amber"
          icon={<ClockCircleOutlined />}
        />
        <MetricCard
          label="已停用"
          value="126"
          note="离职账号已回收"
          trend="flat"
          tone="slate"
          icon={<LockOutlined />}
        />
      </section>

      <article className="prototype-card prototype-table-card">
        <div className="prototype-table-toolbar">
          <div className="prototype-segmented">
            <button type="button" className="is-active">
              全部用户
            </button>
            <button type="button">内部员工</button>
            <button type="button">外部协作者</button>
            <button type="button">已停用</button>
          </div>
          <div className="prototype-toolbar-actions">
            <form className="prototype-inline-search" onSubmit={handleSearch}>
              <button
                type="submit"
                className="prototype-search-submit"
                aria-label="搜索用户"
              >
                <SearchOutlined />
              </button>
              <input
                aria-label="搜索用户"
                placeholder="搜索昵称或账号"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
              />
            </form>
            <Button icon={<FilterOutlined />}>筛选</Button>
          </div>
        </div>
        <div className="prototype-table-scroll">
          <table className="prototype-table">
            <thead>
              <tr>
                <th>
                  <input type="checkbox" aria-label="全选用户" />
                </th>
                <th>用户</th>
                <th>组织归属</th>
                <th>角色</th>
                <th>最近活跃</th>
                <th>状态</th>
                <th aria-label="操作" />
              </tr>
            </thead>
            <tbody className={loading ? 'is-loading' : undefined}>
              {users.map(
                ({
                  name,
                  account,
                  org,
                  role,
                  active,
                  status,
                  color,
                  avatarUrl,
                }) => (
                  <tr key={account}>
                    <td>
                      <input type="checkbox" aria-label={`选择 ${name}`} />
                    </td>
                    <td>
                      <div className="prototype-user-cell">
                        <Avatar name={name} src={avatarUrl} color={color} />
                        <div>
                          <strong>{name}</strong>
                          <small>{account}</small>
                        </div>
                      </div>
                    </td>
                    <td>{org}</td>
                    <td>
                      <StatusTag tone="slate">{role}</StatusTag>
                    </td>
                    <td>{active}</td>
                    <td>
                      <StatusTag
                        tone={
                          status === '正常'
                            ? 'green'
                            : status === '需复核'
                              ? 'amber'
                              : 'cyan'
                        }
                        dot
                      >
                        {status}
                      </StatusTag>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="prototype-icon-button"
                        aria-label={`更多 ${name}`}
                      >
                        <MoreOutlined />
                      </button>
                    </td>
                  </tr>
                ),
              )}
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={7} className="prototype-empty-cell">
                    没有找到匹配用户，请尝试其他昵称或完整账号。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="prototype-pagination">
          <span>
            {loading
              ? '正在搜索…'
              : searchFailed
                ? '搜索失败，请稍后重试'
                : activeKeyword
                  ? `找到 ${total.toLocaleString()} 名用户`
                  : '共 12,486 名用户'}
          </span>
          <div>
            <button
              type="button"
              disabled={!activeKeyword || loading || currentPage === 1}
              onClick={() => void executeSearch(activeKeyword, currentPage - 1)}
            >
              上一页
            </button>
            {visiblePages.map((page) => (
              <button
                type="button"
                key={page}
                disabled={!activeKeyword || loading}
                className={currentPage === page ? 'is-active' : undefined}
                onClick={() => void executeSearch(activeKeyword, page)}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              disabled={!activeKeyword || loading || currentPage === pageCount}
              onClick={() => void executeSearch(activeKeyword, currentPage + 1)}
            >
              下一页
            </button>
          </div>
        </div>
      </article>
    </>
  );
};

const OrganizationsPage = () => (
  <>
    <PageHeader
      title="组织架构"
      description="把用户从“一张账号表”组织成可管理、可授权、可统计的业务单元。"
    >
      <Button icon={<DownloadOutlined />}>导出组织树</Button>
      <Button primary icon={<PlusOutlined />}>
        新增部门
      </Button>
    </PageHeader>
    <section className="prototype-org-layout">
      <article className="prototype-card prototype-org-tree">
        <div className="prototype-card-heading">
          <div>
            <span className="prototype-kicker">组织树</span>
            <h3>有道科技</h3>
          </div>
          <button
            type="button"
            className="prototype-icon-button"
            aria-label="组织树更多操作"
          >
            <MoreOutlined />
          </button>
        </div>
        <label className="prototype-inline-search prototype-inline-search-wide">
          <SearchOutlined />
          <input aria-label="搜索部门" placeholder="搜索部门或负责人" />
        </label>
        <div className="prototype-tree-list">
          <div className="prototype-tree-root">
            <span>有道科技</span>
            <small>12,486</small>
          </div>
          <div className="prototype-tree-branch is-expanded">
            <div className="prototype-tree-row is-selected">
              <span>
                <RightOutlined /> 研发中心
              </span>
              <small>3,842</small>
            </div>
            <div className="prototype-tree-child">
              <span>平台技术部</span>
              <small>986</small>
            </div>
            <div className="prototype-tree-child">
              <span>应用研发部</span>
              <small>1,428</small>
            </div>
            <div className="prototype-tree-child">
              <span>测试与质量部</span>
              <small>638</small>
            </div>
          </div>
          {[
            ['产品中心', '1,286'],
            ['客户成功部', '2,108'],
            ['市场与品牌部', '864'],
            ['销售中心', '3,112'],
            ['职能平台', '1,274'],
          ].map(([name, total]) => (
            <div className="prototype-tree-row" key={name}>
              <span>
                <RightOutlined /> {name}
              </span>
              <small>{total}</small>
            </div>
          ))}
        </div>
      </article>
      <div className="prototype-org-main">
        <article className="prototype-card prototype-org-hero">
          <div className="prototype-org-identity">
            <span className="prototype-org-mark">
              <ApartmentOutlined />
            </span>
            <div>
              <span className="prototype-kicker">部门详情</span>
              <h2>研发中心</h2>
              <p>ORG-RD-001 · 一级部门</p>
            </div>
          </div>
          <div className="prototype-org-owner">
            <small>部门负责人</small>
            <div>
              <Avatar name="陈思远" color="blue" />
              <span>
                <strong>陈思远</strong>
                <small>技术副总裁</small>
              </span>
            </div>
          </div>
        </article>
        <section className="prototype-stat-strip">
          <div>
            <small>在职人数</small>
            <strong>3,842</strong>
            <StatusTag tone="green">+6.8%</StatusTag>
          </div>
          <div>
            <small>子部门</small>
            <strong>12</strong>
            <span>其中 3 个二级部门</span>
          </div>
          <div>
            <small>管理幅度</small>
            <strong>8.4</strong>
            <span>平均直属成员</span>
          </div>
          <div>
            <small>本月净增</small>
            <strong>+48</strong>
            <span>入职 63 / 离职 15</span>
          </div>
        </section>
        <article className="prototype-card prototype-org-members">
          <div className="prototype-card-heading">
            <div>
              <span className="prototype-kicker">核心团队</span>
              <h3>二级部门分布</h3>
            </div>
            <StatusTag tone="blue">12 个部门</StatusTag>
          </div>
          {[
            ['平台技术部', '张一鸣', 986, 82],
            ['应用研发部', '许云川', 1428, 96],
            ['测试与质量部', '赵青青', 638, 61],
            ['数据与智能部', '周海', 524, 48],
          ].map(([name, owner, total, width]) => (
            <div className="prototype-department-row" key={name as string}>
              <div>
                <span className="prototype-department-icon">
                  <ApartmentOutlined />
                </span>
                <span>
                  <strong>{name}</strong>
                  <small>负责人：{owner}</small>
                </span>
              </div>
              <div className="prototype-department-bar">
                <span style={{ width: `${width}%` }} />
              </div>
              <strong>{total} 人</strong>
            </div>
          ))}
        </article>
      </div>
    </section>
  </>
);

const RolesPage = () => {
  const permissions = [
    {
      module: '用户管理',
      values: {
        superAdmin: '全部',
        orgAdmin: '查看',
        auditor: '查看',
        guest: '无',
      },
    },
    {
      module: '组织架构',
      values: {
        superAdmin: '全部',
        orgAdmin: '编辑',
        auditor: '查看',
        guest: '无',
      },
    },
    {
      module: '角色权限',
      values: {
        superAdmin: '全部',
        orgAdmin: '无',
        auditor: '无',
        guest: '无',
      },
    },
    {
      module: '审计日志',
      values: {
        superAdmin: '查看 / 导出',
        orgAdmin: '查看',
        auditor: '无',
        guest: '无',
      },
    },
    {
      module: '流程审批',
      values: {
        superAdmin: '管理',
        orgAdmin: '审批',
        auditor: '审批',
        guest: '申请',
      },
    },
  ];
  return (
    <>
      <PageHeader
        title="角色与权限"
        description="用可解释的 RBAC 模型管好菜单、按钮、接口与数据范围。"
      >
        <Button icon={<DownloadOutlined />}>权限快照</Button>
        <Button primary icon={<PlusOutlined />}>
          新建角色
        </Button>
      </PageHeader>
      <section className="prototype-role-grid">
        {[
          [
            '超级管理员',
            '全平台配置与审计权限',
            '8',
            '2',
            'purple',
            <KeyOutlined key="icon" />,
          ],
          [
            '组织管理员',
            '人员、部门与入离职管理',
            '36',
            '8',
            'blue',
            <TeamOutlined key="icon" />,
          ],
          [
            '安全审计员',
            '风险事件查看与审计导出',
            '12',
            '4',
            'amber',
            <SecurityScanOutlined key="icon" />,
          ],
          [
            '业务审批员',
            '处理指定业务的权限申请',
            '164',
            '12',
            'green',
            <FileDoneOutlined key="icon" />,
          ],
        ].map(([name, description, users, permissionsCount, tone, icon]) => (
          <article
            className="prototype-card prototype-role-card"
            key={name as string}
          >
            <div className={`prototype-role-icon prototype-icon-${tone}`}>
              {icon as React.ReactNode}
            </div>
            <button
              type="button"
              className="prototype-icon-button prototype-role-more"
              aria-label={`${name} 更多操作`}
            >
              <MoreOutlined />
            </button>
            <h3>{name}</h3>
            <p>{description}</p>
            <div className="prototype-role-stats">
              <span>
                <strong>{users}</strong>
                <small>成员</small>
              </span>
              <span>
                <strong>{permissionsCount}</strong>
                <small>权限组</small>
              </span>
            </div>
            <div className="prototype-role-avatars">
              <Avatar name="陈" color="blue" />
              <Avatar name="林" color="purple" />
              <Avatar name="宋" color="green" />
              <span>+{Number(users) - 3}</span>
            </div>
          </article>
        ))}
      </section>
      <article className="prototype-card prototype-table-card prototype-permission-card">
        <div className="prototype-card-heading prototype-card-heading-padded">
          <div>
            <span className="prototype-kicker">权限矩阵</span>
            <h3>角色对比</h3>
          </div>
          <div className="prototype-toolbar-actions">
            <label className="prototype-inline-search">
              <SearchOutlined />
              <input aria-label="搜索权限" placeholder="搜索权限点" />
            </label>
            <Button icon={<FilterOutlined />}>范围</Button>
          </div>
        </div>
        <div className="prototype-table-scroll">
          <table className="prototype-table prototype-permission-table">
            <thead>
              <tr>
                <th>功能模块</th>
                <th>超级管理员</th>
                <th>组织管理员</th>
                <th>安全审计员</th>
                <th>临时访客</th>
              </tr>
            </thead>
            <tbody>
              {permissions.map(({ module, values }) => (
                <tr key={module}>
                  <td>
                    <strong>{module}</strong>
                  </td>
                  {Object.entries(values).map(([role, value]) => (
                    <td key={`${module}-${role}`}>
                      <StatusTag
                        tone={
                          value === '无'
                            ? 'slate'
                            : value === '全部' || value === '管理'
                              ? 'purple'
                              : 'blue'
                        }
                      >
                        {value}
                      </StatusTag>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
};

const AuditPage = () => (
  <>
    <PageHeader
      title="审计日志"
      description="记录谁在什么时间、从哪里、对什么做了什么，并保留可追溯证据。"
    >
      <Button icon={<DownloadOutlined />}>导出日志</Button>
      <Button icon={<BellOutlined />}>新建告警规则</Button>
    </PageHeader>
    <section className="prototype-metric-grid prototype-metric-grid-compact">
      <MetricCard
        label="今日操作"
        value="28,649"
        note="较昨日 +12.4%"
        tone="blue"
        icon={<AuditOutlined />}
      />
      <MetricCard
        label="高风险操作"
        value="23"
        note="18 条已复核"
        trend="flat"
        tone="red"
        icon={<WarningFilled />}
      />
      <MetricCard
        label="导出与下载"
        value="164"
        note="全部已水印"
        trend="flat"
        tone="cyan"
        icon={<DownloadOutlined />}
      />
      <MetricCard
        label="日志完整度"
        value="99.98%"
        note="签名校验正常"
        tone="green"
        icon={<CheckCircleFilled />}
      />
    </section>
    <article className="prototype-card prototype-audit-feed">
      <div className="prototype-table-toolbar">
        <div className="prototype-segmented">
          <button type="button" className="is-active">
            全部事件
          </button>
          <button type="button">登录认证</button>
          <button type="button">权限变更</button>
          <button type="button">数据导出</button>
          <button type="button">系统配置</button>
        </div>
        <div className="prototype-toolbar-actions">
          <label className="prototype-inline-search">
            <SearchOutlined />
            <input aria-label="搜索审计事件" placeholder="用户、IP 或对象 ID" />
          </label>
          <Button icon={<FilterOutlined />}>高级筛选</Button>
        </div>
      </div>
      <div className="prototype-audit-list">
        {[
          [
            '权限变更',
            '陈思远 将“财务报表查看”授予 林夏',
            '角色：产品经理 · 对象 ID：ROLE-028',
            '10:42:16',
            '116.232.21.84',
            'purple',
            <KeyOutlined key="i" />,
          ],
          [
            '敏感数据导出',
            '宋明月 导出了 2,486 条客户联系人数据',
            '文件：customer_contacts_0831.xlsx · 已添加水印',
            '10:18:04',
            '10.24.8.16',
            'amber',
            <DownloadOutlined key="i" />,
          ],
          [
            '登录成功',
            '赵可 通过企业微信 SSO 首次登录',
            '设备：Chrome 139 / macOS · 地点：杭州',
            '09:56:31',
            '115.195.34.22',
            'green',
            <CheckCircleFilled key="i" />,
          ],
          [
            '系统配置',
            '王维 修改了“密码过期周期”',
            '变更：180 天 → 90 天 · 配置版本：v2.8',
            '09:32:48',
            '10.24.2.11',
            'blue',
            <SettingOutlined key="i" />,
          ],
          [
            '登录失败',
            '账号 zhou.xiaoyu 在 5 分钟内连续失败 8 次',
            '已触发策略：账号临时锁定 30 分钟',
            '09:14:22',
            '45.77.13.206',
            'red',
            <WarningFilled key="i" />,
          ],
        ].map(([type, title, detail, time, ip, tone, icon]) => (
          <div className="prototype-audit-row" key={`${type}-${time}`}>
            <div className={`prototype-audit-icon prototype-icon-${tone}`}>
              {icon as React.ReactNode}
            </div>
            <div className="prototype-audit-copy">
              <div>
                <StatusTag tone={tone as Tone}>{type}</StatusTag>
                <strong>{title}</strong>
              </div>
              <small>{detail}</small>
            </div>
            <div className="prototype-audit-meta">
              <strong>{time}</strong>
              <small>{ip}</small>
            </div>
            <button
              type="button"
              className="prototype-icon-button"
              aria-label="查看详情"
            >
              <RightOutlined />
            </button>
          </div>
        ))}
      </div>
    </article>
  </>
);

const RiskPage = () => (
  <>
    <PageHeader
      title="安全风控"
      description="把登录、设备、行为和权限数据串起来，优先处理真正值得关注的风险。"
    >
      <Button icon={<SettingOutlined />}>策略配置</Button>
      <Button primary icon={<PlusOutlined />}>
        新建规则
      </Button>
    </PageHeader>
    <section className="prototype-risk-layout">
      <article className="prototype-risk-score-card">
        <div className="prototype-risk-score-copy">
          <StatusTag tone="green" dot>
            系统整体安全
          </StatusTag>
          <h2>86</h2>
          <p>安全健康分</p>
          <small>较上周提升 4 分</small>
        </div>
        <div className="prototype-risk-ring">
          <span>86</span>
        </div>
      </article>
      <div className="prototype-risk-kpis">
        <div>
          <span className="prototype-icon-red">
            <WarningFilled />
          </span>
          <small>高风险事件</small>
          <strong>7</strong>
          <StatusTag tone="red">2 件逾期</StatusTag>
        </div>
        <div>
          <span className="prototype-icon-amber">
            <SecurityScanOutlined />
          </span>
          <small>待复核事件</small>
          <strong>18</strong>
          <StatusTag tone="amber">今日 +6</StatusTag>
        </div>
        <div>
          <span className="prototype-icon-blue">
            <LockOutlined />
          </span>
          <small>已拦截请求</small>
          <strong>1,284</strong>
          <StatusTag tone="blue">99.4% 自动处置</StatusTag>
        </div>
      </div>
    </section>
    <section className="prototype-two-column prototype-risk-columns">
      <article className="prototype-card prototype-risk-events">
        <div className="prototype-card-heading">
          <div>
            <span className="prototype-kicker">优先处理</span>
            <h3>高风险事件</h3>
          </div>
          <button type="button" className="prototype-text-button">
            查看全部 <RightOutlined />
          </button>
        </div>
        {[
          [
            '异常地理位置登录',
            '账号 zhou.xiaoyu 在 24 分钟内分别从上海与法兰克福登录',
            '紧急',
            'red',
          ],
          [
            '高权限角色变更',
            '用户 wang.wei 获得了超级管理员角色',
            '高',
            'amber',
          ],
          [
            '批量导出超阈值',
            '客户联系人数据在非工作时间被批量导出',
            '高',
            'amber',
          ],
          ['长期未使用特权账号', '3 个服务账号超过 90 天未使用', '中', 'blue'],
        ].map(([title, detail, level, tone]) => (
          <div className="prototype-risk-event" key={title}>
            <span
              className={`prototype-risk-event-mark prototype-bg-${tone}`}
            />
            <div>
              <strong>{title}</strong>
              <small>{detail}</small>
            </div>
            <StatusTag tone={tone as Tone}>{level}</StatusTag>
            <button
              type="button"
              className="prototype-icon-button"
              aria-label="查看风险事件"
            >
              <RightOutlined />
            </button>
          </div>
        ))}
      </article>
      <article className="prototype-card prototype-policy-card">
        <div className="prototype-card-heading">
          <div>
            <span className="prototype-kicker">自动化</span>
            <h3>风控策略</h3>
          </div>
          <StatusTag tone="green">12 条已启用</StatusTag>
        </div>
        {[
          ['暴力破解防护', '连续 5 次失败后触发', '1,128 次'],
          ['异地登录二次验证', '跨国家 / 地区时触发', '86 次'],
          ['高权限双人复核', '特权角色变更时触发', '24 次'],
          ['敏感数据导出水印', '导出字段命中敏感级别时', '164 次'],
        ].map(([name, trigger, count]) => (
          <div className="prototype-policy-row" key={name}>
            <span className="prototype-policy-switch is-on" />
            <div>
              <strong>{name}</strong>
              <small>{trigger}</small>
            </div>
            <span>
              <strong>{count}</strong>
              <small>近 30 天触发</small>
            </span>
          </div>
        ))}
      </article>
    </section>
  </>
);

const WorkflowsPage = () => (
  <>
    <PageHeader
      title="流程审批"
      description="把入离职、权限申请和资源开通从人治变成可度量的线上流程。"
    >
      <Button icon={<SettingOutlined />}>流程设计器</Button>
      <Button primary icon={<PlusOutlined />}>
        发起申请
      </Button>
    </PageHeader>
    <section className="prototype-workflow-summary">
      <article className="prototype-card prototype-workflow-main">
        <div>
          <StatusTag tone="amber" dot>
            我的待办
          </StatusTag>
          <h2>12</h2>
          <p>有 3 项将在 2 小时内超时</p>
          <div className="prototype-workflow-actions">
            <Button primary>立即处理</Button>
            <Button>查看全部</Button>
          </div>
        </div>
        <div className="prototype-workflow-visual">
          <span>
            <FileDoneOutlined />
          </span>
          <small>SLA 94%</small>
        </div>
      </article>
      {[
        ['本周已完成', '186', '+18.4%', 'green'],
        ['平均审批时长', '4.2h', '-0.8h', 'blue'],
        ['退回率', '6.8%', '-1.2%', 'purple'],
      ].map(([label, value, change, tone]) => (
        <article className="prototype-card prototype-workflow-kpi" key={label}>
          <span className={`prototype-workflow-dot prototype-bg-${tone}`} />
          <small>{label}</small>
          <strong>{value}</strong>
          <StatusTag tone={tone as Tone}>{change}</StatusTag>
        </article>
      ))}
    </section>
    <section className="prototype-workflow-layout">
      <article className="prototype-card prototype-template-card">
        <div className="prototype-card-heading">
          <div>
            <span className="prototype-kicker">快速发起</span>
            <h3>常用流程</h3>
          </div>
          <button type="button" className="prototype-text-button">
            全部模板 <RightOutlined />
          </button>
        </div>
        <div className="prototype-template-grid">
          {[
            [
              '权限申请',
              '申请菜单、数据或管理权限',
              'purple',
              <KeyOutlined key="i" />,
            ],
            [
              '新员工入职',
              '账号开通、组织归属与资源初始化',
              'blue',
              <UserOutlined key="i" />,
            ],
            [
              '离职交接',
              '权限回收、数据移交与设备退还',
              'amber',
              <LockOutlined key="i" />,
            ],
            [
              'API 密钥申请',
              '创建应用凭证并设定调用范围',
              'green',
              <ApiOutlined key="i" />,
            ],
          ].map(([name, description, tone, icon]) => (
            <button
              type="button"
              className="prototype-template-item"
              key={name as string}
            >
              <span
                className={`prototype-capability-icon prototype-icon-${tone}`}
              >
                {icon as React.ReactNode}
              </span>
              <span>
                <strong>{name}</strong>
                <small>{description}</small>
              </span>
              <RightOutlined />
            </button>
          ))}
        </div>
      </article>
      <article className="prototype-card prototype-todo-card">
        <div className="prototype-card-heading">
          <div>
            <span className="prototype-kicker">待处理</span>
            <h3>最新审批</h3>
          </div>
          <StatusTag tone="amber">12 项</StatusTag>
        </div>
        {[
          ['宋明月', '客户数据导出权限', '还剩 38 分钟', 'amber'],
          ['林夏', '产品分析看板管理权限', '还剩 1.4 小时', 'blue'],
          ['赵可', '外部协作者账号延期', '今天 18:00 前', 'green'],
        ].map(([name, title, due, tone]) => (
          <div className="prototype-todo-row" key={title}>
            <Avatar
              name={name}
              color={
                tone === 'amber' ? 'amber' : tone === 'green' ? 'green' : 'blue'
              }
            />
            <div>
              <strong>{title}</strong>
              <small>
                {name} 提交 · {due}
              </small>
            </div>
            <button type="button" className="prototype-text-button">
              处理
            </button>
          </div>
        ))}
      </article>
    </section>
  </>
);

const SettingsPage = () => (
  <>
    <PageHeader
      title="系统设置"
      description="统一管理平台品牌、安全基线、消息渠道和对外集成。"
    >
      <Button>放弃更改</Button>
      <Button primary>保存设置</Button>
    </PageHeader>
    <section className="prototype-settings-layout">
      <aside className="prototype-card prototype-settings-nav">
        <button type="button" className="is-active">
          <AppstoreOutlined />
          基础信息
        </button>
        <button type="button">
          <LockOutlined />
          登录与安全
        </button>
        <button type="button">
          <BellOutlined />
          消息通知
        </button>
        <button type="button">
          <GlobalOutlined />
          国际化
        </button>
        <button type="button">
          <ApiOutlined />
          开放集成
        </button>
        <button type="button">
          <CloudServerOutlined />
          数据与存储
        </button>
      </aside>
      <div className="prototype-settings-main">
        <article className="prototype-card prototype-settings-section">
          <div className="prototype-settings-heading">
            <div>
              <h3>平台信息</h3>
              <p>展示在登录页、导航栏和通知邮件中的基础信息。</p>
            </div>
            <StatusTag tone="green" dot>
              已启用
            </StatusTag>
          </div>
          <div className="prototype-form-grid">
            <label>
              <span>平台名称</span>
              <input value="UserCenter 组织中台" readOnly />
            </label>
            <label>
              <span>管理员邮箱</span>
              <input value="admin@company.com" readOnly />
            </label>
            <label className="prototype-form-full">
              <span>平台简介</span>
              <textarea
                value="面向内部员工与外部协作者的统一身份与权限管理平台。"
                readOnly
              />
            </label>
          </div>
        </article>
        <article className="prototype-card prototype-settings-section">
          <div className="prototype-settings-heading">
            <div>
              <h3>登录入口</h3>
              <p>决定用户可以通过哪些方式访问平台。</p>
            </div>
          </div>
          <div className="prototype-integration-list">
            {[
              [
                '账号密码',
                '使用内置账号与密码登录',
                '已启用',
                'green',
                <LockOutlined key="i" />,
              ],
              [
                '企业微信 SSO',
                '内部员工使用企业微信扫码登录',
                '已启用',
                'green',
                <TeamOutlined key="i" />,
              ],
              [
                'LDAP / Active Directory',
                '同步企业目录用户与组织架构',
                '待配置',
                'amber',
                <DatabaseOutlined key="i" />,
              ],
              [
                'SAML 2.0',
                '与外部身份提供商建立企业单点登录',
                '未启用',
                'slate',
                <GlobalOutlined key="i" />,
              ],
            ].map(([name, description, status, tone, icon]) => (
              <div className="prototype-integration-row" key={name as string}>
                <span
                  className={`prototype-integration-icon prototype-icon-${tone}`}
                >
                  {icon as React.ReactNode}
                </span>
                <div>
                  <strong>{name}</strong>
                  <small>{description}</small>
                </div>
                <StatusTag tone={tone as Tone}>{status}</StatusTag>
                <button type="button" className="prototype-text-button">
                  配置 <RightOutlined />
                </button>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  </>
);

const pages: Record<string, React.ReactNode> = {
  '/test/overview': <OverviewPage />,
  '/test/users': <UsersPage />,
  '/test/organizations': <OrganizationsPage />,
  '/test/roles': <RolesPage />,
  '/test/audit': <AuditPage />,
  '/test/risk': <RiskPage />,
  '/test/workflows': <WorkflowsPage />,
  '/test/settings': <SettingsPage />,
};

const PrototypePage: React.FC = () => {
  const location = useLocation();
  const { initialState } = useModel('@@initialState');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalKeyword, setGlobalKeyword] = useState('');
  const currentPath = pageMeta[location.pathname]
    ? location.pathname
    : '/test/overview';
  const currentMeta = pageMeta[currentPath];

  const handleGlobalSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedKeyword = globalKeyword.trim();
    const nextSearch = normalizedKeyword
      ? `?keyword=${encodeURIComponent(normalizedKeyword)}`
      : '';
    history.push(`/test/users${nextSearch}`);
  };

  return (
    <div className="prototype-shell">
      <aside
        className={`prototype-sidebar${mobileNavOpen ? ' is-mobile-open' : ''}`}
      >
        <div className="prototype-brand">
          <span className="prototype-brand-mark">UC</span>
          <span>
            <strong>UserCenter</strong>
            <small>组织身份中台</small>
          </span>
        </div>
        <div className="prototype-demo-notice">
          <span>
            <WarningFilled />
          </span>
          <div>
            <strong>演示原型</strong>
            <small>正式功能上线后删除</small>
          </div>
        </div>
        <nav className="prototype-nav" aria-label="原型页面导航">
          {navigation.map((group) => (
            <div className="prototype-nav-group" key={group.label}>
              <span className="prototype-nav-label">{group.label}</span>
              {group.items.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={currentPath === item.path ? 'is-active' : ''}
                  aria-current={currentPath === item.path ? 'page' : undefined}
                  onClick={() => setMobileNavOpen(false)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.path === '/test/workflows' && <em>12</em>}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="prototype-sidebar-footer">
          <div className="prototype-completeness">
            <span>
              <small>蓝图完整度</small>
              <strong>42%</strong>
            </span>
            <div>
              <span />
            </div>
          </div>
          <span>Prototype v0.2 · 已接入登录与搜索</span>
        </div>
      </aside>
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="关闭导航"
          className="prototype-sidebar-backdrop"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <div className="prototype-workspace">
        <header className="prototype-topbar">
          <div className="prototype-topbar-left">
            <button
              type="button"
              className="prototype-mobile-menu"
              aria-label="打开导航"
              onClick={() => setMobileNavOpen(true)}
            >
              <MenuOutlined />
            </button>
            <span>{currentMeta.eyebrow}</span>
            <RightOutlined />
            <strong>{currentMeta.title}</strong>
          </div>
          <div className="prototype-topbar-right">
            <form
              className="prototype-global-search"
              aria-label="全局用户搜索"
              onSubmit={handleGlobalSearch}
            >
              <SearchOutlined />
              <input
                aria-label="全局搜索"
                placeholder="搜索用户昵称或账号"
                value={globalKeyword}
                onChange={(event) => setGlobalKeyword(event.target.value)}
              />
              <kbd>Enter</kbd>
            </form>
            <button
              type="button"
              className="prototype-notification-button"
              aria-label="通知"
            >
              <BellOutlined />
              <span />
            </button>
            <div className="prototype-account">
              <Avatar
                name={
                  initialState?.currentUser?.name ||
                  initialState?.currentUser?.userid ||
                  '管理员'
                }
                src={initialState?.currentUser?.avatar}
                color="blue"
              />
              <span>
                <strong>
                  {initialState?.currentUser?.name ||
                    initialState?.currentUser?.userid ||
                    '管理员'}
                </strong>
                <small>
                  {initialState?.currentUser?.title ||
                    (initialState?.currentUser?.access === 'admin'
                      ? '超级管理员'
                      : '普通用户')}
                </small>
              </span>
            </div>
          </div>
        </header>
        <main className="prototype-content">{pages[currentPath]}</main>
      </div>
    </div>
  );
};

export default PrototypePage;
