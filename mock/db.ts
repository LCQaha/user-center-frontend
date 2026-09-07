/**
 * User Center 演示用内存数据层（仅 umi mock / 开发环境）。
 *
 * 重要：这是“前端先行”阶段的契约模拟，接口路径、字段与错误码按
 * 将来后端要实现的规范设计；后端就绪后删除本目录对应端点即可。
 * 状态保存在 mock 模块内存里，刷新 dev server 后重置。
 */

export type MockRole = 'user' | 'admin' | 'super_admin';
export type MockGender = 0 | 1 | 2; // 0 未知，1 男，2 女
export type MockStatus = 0 | 1 | 2; // 0 正常，1 禁用，2 注销

export interface MockUser {
  id: number;
  userAccount: string;
  /** mock 专用明文密码，真实后端为 BCrypt 哈希 */
  password: string;
  nickname: string;
  avatarUrl: string;
  gender: MockGender;
  role: MockRole;
  status: MockStatus;
  phone: string | null;
  email: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export type MockBanRecordStatus = 'active' | 'revoked' | 'expired';

export interface MockBanRecord {
  id: number;
  userId: number;
  reason: string;
  internalRemark: string | null;
  startAt: string;
  endAt: string | null;
  recordStatus: MockBanRecordStatus;
  operatorId: number;
  revokedBy: number | null;
  revokedReason: string | null;
  revokedAt: string | null;
  createdAt: string;
}

const diceBear = (seed: string) =>
  `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(seed)}`;

let nextId = 1000;

const buildUser = (
  partial: Omit<MockUser, 'id' | 'avatarUrl' | 'createdAt' | 'lastLoginAt'> & {
    createdAt?: string;
    lastLoginAt?: string | null;
  },
): MockUser => {
  const id = nextId;
  nextId += 1;
  return {
    id,
    userAccount: partial.userAccount,
    password: partial.password,
    nickname: partial.nickname,
    avatarUrl: diceBear(partial.nickname || partial.userAccount),
    gender: partial.gender,
    role: partial.role,
    status: partial.status,
    phone: partial.phone,
    email: partial.email,
    createdAt: partial.createdAt ?? '2026-05-20 10:00:00',
    lastLoginAt: partial.lastLoginAt ?? null,
  };
};

export const users: MockUser[] = [
  buildUser({
    userAccount: 'super',
    password: 'ant.design',
    nickname: '超级管理员',
    gender: 0,
    role: 'super_admin',
    status: 0,
    phone: null,
    email: 'super@example.com',
    createdAt: '2026-01-08 09:00:00',
    lastLoginAt: '2026-08-30 08:30:00',
  }),
  buildUser({
    userAccount: 'admin',
    password: 'ant.design',
    nickname: '管理员甲',
    gender: 1,
    role: 'admin',
    status: 0,
    phone: '13800000001',
    email: 'admin@example.com',
    createdAt: '2026-01-12 09:30:00',
    lastLoginAt: '2026-08-29 18:20:00',
  }),
  buildUser({
    userAccount: 'admin02',
    password: 'Passw0rd!',
    nickname: '管理员乙',
    gender: 2,
    role: 'admin',
    status: 0,
    phone: null,
    email: null,
    createdAt: '2026-02-01 11:00:00',
    lastLoginAt: '2026-08-28 09:00:00',
  }),
  buildUser({
    userAccount: 'user',
    password: 'ant.design',
    nickname: '普通用户',
    gender: 0,
    role: 'user',
    status: 0,
    phone: null,
    email: null,
    createdAt: '2026-03-15 14:00:00',
    lastLoginAt: '2026-08-30 07:45:00',
  }),
  buildUser({
    userAccount: 'zhangsan',
    password: 'Passw0rd!',
    nickname: '张三',
    gender: 1,
    role: 'user',
    status: 0,
    phone: '13912345678',
    email: 'zhangsan@example.com',
    createdAt: '2026-04-02 10:10:00',
    lastLoginAt: '2026-08-27 16:30:00',
  }),
  buildUser({
    userAccount: 'lisi',
    password: 'Passw0rd!',
    nickname: '李四',
    gender: 2,
    role: 'user',
    status: 0,
    phone: null,
    email: 'lisi@example.com',
    createdAt: '2026-04-18 09:20:00',
    lastLoginAt: '2026-08-26 11:05:00',
  }),
  buildUser({
    userAccount: 'wangwu',
    password: 'Passw0rd!',
    nickname: '王五',
    gender: 1,
    role: 'user',
    status: 0,
    phone: null,
    email: null,
    createdAt: '2026-05-06 15:40:00',
    lastLoginAt: null,
  }),
  buildUser({
    userAccount: 'banned01',
    password: 'Passw0rd!',
    nickname: '封禁示例用户',
    gender: 0,
    role: 'user',
    status: 1,
    phone: null,
    email: null,
    createdAt: '2026-05-22 08:00:00',
    lastLoginAt: '2026-06-01 08:00:00',
  }),
];

let nextBanId = 2;
const bannedExample = users.find((user) => user.userAccount === 'banned01');
const superAdministrator = users.find((user) => user.role === 'super_admin');

export const banRecords: MockBanRecord[] =
  bannedExample && superAdministrator
    ? [
        {
          id: 1,
          userId: bannedExample.id,
          reason: '多次发布违规内容',
          internalRemark: '演示用永久封禁记录',
          startAt: '2026-06-01T08:00:00',
          endAt: null,
          recordStatus: 'active',
          operatorId: superAdministrator.id,
          revokedBy: null,
          revokedReason: null,
          revokedAt: null,
          createdAt: '2026-06-01T08:00:00',
        },
      ]
    : [];

export const nextBanRecordId = (): number => {
  const id = nextBanId;
  nextBanId += 1;
  return id;
};

/** 当前登录账号（Session 的模拟）。 */
let currentAccount: string | null = null;

export const setCurrentAccount = (account: string | null) => {
  currentAccount = account;
};

export const getCurrentAccount = (): string | null => currentAccount;

export const findUser = (userAccount: string): MockUser | undefined =>
  users.find((u) => u.userAccount === userAccount);

export const getCurrentUser = (): MockUser | undefined =>
  currentAccount ? findUser(currentAccount) : undefined;

export const requireLogin = (): MockUser | undefined => {
  const user = getCurrentUser();
  if (!user || user.status !== 0) return undefined;
  return user;
};

/** 统一响应包装（与后端 BaseResponse 一致）。 */
export const ok = <T>(data: T) => ({ code: '00000', message: '成功', data });

export const fail = <T = null>(code: string, message: string, data: T = null as T) => ({
  code,
  message,
  data,
});

// 本文件只提供数据与工具，不注册任何路由端点。
export default {};
