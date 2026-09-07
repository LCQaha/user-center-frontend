import type { Request, Response } from 'express';
import {
  banRecords,
  fail,
  findUser,
  nextBanRecordId,
  ok,
  requireLogin,
  setCurrentAccount,
  users,
} from './db';
import type { MockBanRecord, MockRole, MockUser } from './db';
import { waitTime } from './utils';

/**
 * User Center 用户域 mock 端点（登录态由内存库模拟 Session）。
 * 契约与后端（usercenter-backend，Spring Security + BaseResponse）保持一致：
 * 成功 code = 00000；业务失败返回 {code, message, data}。
 */

const safeGetString = (value: unknown): string | undefined => {
  if (Array.isArray(value)) return String(value[0] ?? '');
  if (typeof value === 'string') return value;
  return undefined;
};

const nowText = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const nowIsoText = () => nowText().replace(' ', 'T');

const findActiveBan = (userId: number): MockBanRecord | undefined =>
  banRecords.find(
    (record) => record.userId === userId && record.recordStatus === 'active',
  );

const expireBanIfNecessary = (user: MockUser): MockBanRecord | undefined => {
  const activeBan = findActiveBan(user.id);
  if (
    activeBan?.endAt &&
    new Date(activeBan.endAt).getTime() <= Date.now()
  ) {
    activeBan.recordStatus = 'expired';
    user.status = 0;
    return undefined;
  }
  return activeBan;
};

const canManageBan = (caller: MockUser, target: MockUser): boolean =>
  caller.id !== target.id &&
  target.role !== 'super_admin' &&
  (caller.role === 'super_admin' || target.role === 'user');

export default {
  // ---- CSRF（模拟后端令牌下发；mock 不做强制校验） ----
  'GET /api/auth/csrf': (_req: Request, res: Response) => {
    res.send(
      ok({
        headerName: 'X-CSRF-TOKEN',
        parameterName: '_csrf',
        token: `mock-${Date.now().toString(36)}`,
      }),
    );
  },

  // ---- 登录 / 退出 / 当前用户 ----
  'POST /api/login/account': async (req: Request, res: Response) => {
    await waitTime(300);
    const { username, password, type } = req.body ?? {};
    const account = safeGetString(username)?.trim() ?? '';
    const pwd = safeGetString(password) ?? '';

    const user = findUser(account);
    if (!user || user.password !== pwd) {
      res.send(fail('A0210', '账号或密码错误'));
      return;
    }
    if (user.status === 1) {
      const activeBan = expireBanIfNecessary(user);
      if (user.status === 1) {
        res.send(
          fail('A0202', '账号已被禁用',
            activeBan
              ? {
                  reason: activeBan.reason,
                  startAt: activeBan.startAt,
                  endAt: activeBan.endAt,
                  permanent: activeBan.endAt === null,
                }
              : null,
          ),
        );
        return;
      }
    }
    if (user.status === 2) {
      res.send(fail('A0203', '账号已注销'));
      return;
    }

    user.lastLoginAt = nowText();
    setCurrentAccount(user.userAccount);
    res.send(
      ok({
        status: 'ok',
        type: type === 'mobile' ? 'mobile' : 'account',
        currentAuthority: user.role,
      }),
    );
  },

  'POST /api/login/outLogin': async (_req: Request, res: Response) => {
    await waitTime(200);
    setCurrentAccount(null);
    res.send(ok(null));
  },

  'GET /api/currentUser': (_req: Request, res: Response) => {
    const user = requireLogin();
    if (!user) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    res.send(
      ok({
        userid: user.userAccount,
        name: user.nickname,
        avatar: user.avatarUrl,
        access: user.role,
      }),
    );
  },

  // ---- 注册 ----
  'POST /api/register': async (req: Request, res: Response) => {
    await waitTime(300);
    const { username, nickname, password, confirm } = req.body ?? {};
    const customAccount = safeGetString(username)?.trim() ?? '';
    const name = safeGetString(nickname)?.trim() ?? '';
    const pwd = safeGetString(password) ?? '';
    const confirmPwd = safeGetString(confirm) ?? '';

    if (!name) {
      res.send(fail('A0120', '昵称不能为空'));
      return;
    }
    if (name.length > 30) {
      res.send(fail('A0124', '昵称不能超过 30 个字符'));
      return;
    }
    if (!pwd || pwd.length < 8) {
      res.send(fail('A0121', '密码长度不能少于 8 位'));
      return;
    }
    if (pwd !== confirmPwd) {
      res.send(fail('A0123', '两次输入的密码不一致'));
      return;
    }

    let account = customAccount;
    if (account) {
      if (findUser(account)) {
        res.send(fail('A0111', '账号已存在'));
        return;
      }
    } else {
      const maxId = users.reduce((m, u) => Math.max(m, u.id), 0);
      account = String(maxId + 100000);
      // 极端情况：与已有账号撞号则顺延
      while (findUser(account)) {
        account = String(Number(account) + 1);
      }
    }

    const id = Math.max(...users.map((u) => u.id)) + 1;
    users.push({
      id,
      userAccount: account,
      password: pwd,
      nickname: name,
      avatarUrl: `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(
        name,
      )}`,
      gender: 0,
      role: 'user',
      status: 0,
      phone: null,
      email: null,
      createdAt: nowText(),
      lastLoginAt: null,
    });

    res.send(
      ok({
        status: 'ok',
        type: 'account',
        currentAuthority: 'guest',
        username: account,
      }),
    );
  },

  // ---- 用户搜索（公开字段；userid 精确、nickname 模糊） ----
  'GET /api/users/search': (req: Request, res: Response) => {
    const userid = safeGetString(req.query.userid)?.trim() ?? '';
    const nickname = safeGetString(req.query.nickname)?.trim() ?? '';
    const current = Math.max(1, Number(req.query.current) || 1);
    const pageSizeRaw = Number(req.query.pageSize) || 10;
    const pageSize = Math.min(Math.max(1, pageSizeRaw), 20);

    const filtered = users
      .filter((u) => u.status !== 2)
      .filter((u) => !userid || u.userAccount === userid)
      .filter((u) => !nickname || u.nickname.includes(nickname))
      .sort((a, b) => b.id - a.id);

    const pageList = filtered.slice((current - 1) * pageSize, current * pageSize);
    res.send(
      ok({
        list: pageList.map((u) => ({
          userid: u.userAccount,
          nickname: u.nickname,
          avatarUrl: u.avatarUrl,
        })),
        total: filtered.length,
      }),
    );
  },

  // ---- 个人资料 ----
  'GET /api/account/profile': (req: Request, res: Response) => {
    const user = requireLogin();
    if (!user) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    res.send(
      ok({
        userid: user.userAccount,
        name: user.nickname,
        avatar: user.avatarUrl,
        access: user.role,
        gender: user.gender,
        status: user.status,
        phone: user.phone,
        email: user.email,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      }),
    );
  },

  'PATCH /api/account/profile': async (req: Request, res: Response) => {
    const user = requireLogin();
    if (!user) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    await waitTime(200);
    const { userid, nickname, gender, avatarUrl } = req.body ?? {};

    let nextAccount = user.userAccount;
    if (userid !== undefined) {
      nextAccount = String(userid).trim();
      if (
        nextAccount !== user.userAccount &&
        !/^[a-zA-Z][a-zA-Z0-9_]{3,19}$/.test(nextAccount)
      ) {
        res.send(fail('A0110', '账号格式错误'));
        return;
      }
      if (
        nextAccount !== user.userAccount &&
        users.some((u) => u.userAccount === nextAccount && u.id !== user.id)
      ) {
        res.send(fail('A0111', '账号已存在'));
        return;
      }
    }

    let nextNickname = user.nickname;
    if (nickname !== undefined) {
      nextNickname = String(nickname).trim();
      if (!nextNickname || nextNickname.length > 30) {
        res.send(fail('A0001', '昵称不能为空且不能超过 30 个字符'));
        return;
      }
    }
    let nextGender = user.gender;
    if (gender !== undefined) {
      const g = Number(gender);
      if (![0, 1, 2].includes(g)) {
        res.send(fail('A0001', '性别取值不合法'));
        return;
      }
      nextGender = g as 0 | 1 | 2;
    }
    let nextAvatarUrl = user.avatarUrl;
    if (avatarUrl !== undefined) {
      nextAvatarUrl = String(avatarUrl).trim();
      if (
        nextAvatarUrl &&
        (!/^https?:\/\/.+/.test(nextAvatarUrl) || nextAvatarUrl.length > 500)
      ) {
        res.send(fail('A0001', '头像地址必须是合法的 http(s) URL'));
        return;
      }
    }
    user.userAccount = nextAccount;
    user.nickname = nextNickname;
    user.gender = nextGender;
    user.avatarUrl = nextAvatarUrl;
    setCurrentAccount(nextAccount);
    res.send(ok(null));
  },

  // ---- 修改密码 ----
  'POST /api/account/password': async (req: Request, res: Response) => {
    const user = requireLogin();
    if (!user) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    await waitTime(200);
    const { oldPassword, newPassword, confirm } = req.body ?? {};
    if (safeGetString(oldPassword) !== user.password) {
      res.send(fail('A0310', '当前密码错误'));
      return;
    }
    const pwd = safeGetString(newPassword) ?? '';
    if (!pwd || pwd.length < 8) {
      res.send(fail('A0121', '密码长度不能少于 8 位'));
      return;
    }
    if (pwd !== safeGetString(confirm)) {
      res.send(fail('A0123', '两次输入的密码不一致'));
      return;
    }
    user.password = pwd;
    res.send(ok(null));
  },

  // ---- 手机 / 邮箱绑定 ----
  'POST /api/account/phone': async (req: Request, res: Response) => {
    const user = requireLogin();
    if (!user) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    await waitTime(200);
    const phone = safeGetString(req.body?.phone)?.trim() ?? '';
    if (!/^1\d{10}$/.test(phone)) {
      res.send(fail('A0001', '手机号格式不正确'));
      return;
    }
    if (users.some((u) => u.phone === phone && u.id !== user.id)) {
      res.send(fail('A0001', '该手机号已被其他账号绑定'));
      return;
    }
    user.phone = phone;
    res.send(ok(null));
  },

  'DELETE /api/account/phone': async (_req: Request, res: Response) => {
    const user = requireLogin();
    if (!user) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    await waitTime(150);
    user.phone = null;
    res.send(ok(null));
  },

  'POST /api/account/email': async (req: Request, res: Response) => {
    const user = requireLogin();
    if (!user) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    await waitTime(200);
    const email = safeGetString(req.body?.email)?.trim() ?? '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.send(fail('A0001', '邮箱格式不正确'));
      return;
    }
    if (users.some((u) => u.email === email && u.id !== user.id)) {
      res.send(fail('A0001', '该邮箱已被其他账号绑定'));
      return;
    }
    user.email = email;
    res.send(ok(null));
  },

  'DELETE /api/account/email': async (_req: Request, res: Response) => {
    const user = requireLogin();
    if (!user) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    await waitTime(150);
    user.email = null;
    res.send(ok(null));
  },

  // ---- 注销账号（需校验当前密码与确认词） ----
  'DELETE /api/account': async (req: Request, res: Response) => {
    const user = requireLogin();
    if (!user) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    await waitTime(250);
    const { password, confirmation } = req.body ?? {};
    if (safeGetString(password) !== user.password) {
      res.send(fail('A0310', '当前密码错误'));
      return;
    }
    if (safeGetString(confirmation) !== 'DELETE') {
      res.send(fail('A0301', '注销确认信息错误'));
      return;
    }
    const index = users.findIndex((u) => u.id === user.id);
    if (index >= 0) users.splice(index, 1);
    setCurrentAccount(null);
    res.send(ok(null));
  },

  // ---- 以下为模板演示保留端点 ----
  'POST /api/login/captcha': async (_req: Request, res: Response) => {
    await waitTime(2000);
    res.json('captcha-xxx');
  },

  'GET /api/500': (_req: Request, res: Response) => {
    res.status(500).send({
      timestamp: 1513932555104,
      status: 500,
      error: 'error',
      message: 'error',
      path: '/base/category/list',
    });
  },

  'GET /api/404': (_req: Request, res: Response) => {
    res.status(404).send({
      timestamp: 1513932643431,
      status: 404,
      error: 'Not Found',
      message: 'No message available',
      path: '/base/category/list/2121212',
    });
  },

  'GET /api/403': (_req: Request, res: Response) => {
    res.status(403).send({
      timestamp: 1513932555104,
      status: 403,
      error: 'Forbidden',
      message: 'Forbidden',
      path: '/base/category/list',
    });
  },

  'GET /api/401': (_req: Request, res: Response) => {
    res.status(401).send({
      timestamp: 1513932555104,
      status: 401,
      error: 'Unauthorized',
      message: 'Unauthorized',
      path: '/base/category/list',
    });
  },

  // ---- 管理端：用户管理列表（admin / super_admin 可见） ----
  'GET /api/admin/users': (req: Request, res: Response) => {
    const caller = requireLogin();
    if (!caller) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    if (caller.role !== 'admin' && caller.role !== 'super_admin') {
      res.send(fail('A0205', '当前账号无权访问该资源'));
      return;
    }

    const userid = safeGetString(req.query.userid)?.trim() ?? '';
    const nickname = safeGetString(req.query.nickname)?.trim() ?? '';
    const role = safeGetString(req.query.role)?.trim() ?? '';
    const status = safeGetString(req.query.status)?.trim() ?? '';
    const current = Math.max(1, Number(req.query.current) || 1);
    const pageSizeRaw = Number(req.query.pageSize) || 10;
    const pageSize = Math.min(Math.max(1, pageSizeRaw), 20);

    const filtered = users
      .filter((u) => u.status !== 2)
      .filter((u) => !userid || u.userAccount === userid)
      .filter((u) => !nickname || u.nickname.includes(nickname))
      .filter((u) => !role || u.role === role)
      .filter((u) => !status || String(u.status) === status)
      .sort((a, b) => b.id - a.id);

    const pageList = filtered.slice((current - 1) * pageSize, current * pageSize);
    res.send(
      ok({
        list: pageList.map((u) => ({
          userid: u.userAccount,
          nickname: u.nickname,
          avatarUrl: u.avatarUrl,
          gender: u.gender,
          role: u.role,
          status: u.status,
          createdAt: u.createdAt,
          lastLoginAt: u.lastLoginAt,
        })),
        total: filtered.length,
      }),
    );
  },

  // ---- 管理端：角色变更（仅 super_admin，user <-> admin） ----
  'POST /api/admin/users/:userid/role': async (req: Request, res: Response) => {
    const caller = requireLogin();
    if (!caller) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    if (caller.role !== 'super_admin') {
      res.send(fail('A0205', '当前账号无权访问该资源'));
      return;
    }

    const targetAccount = safeGetString(req.params?.userid)?.trim() ?? '';
    const nextRole = safeGetString(req.body?.role)?.trim() ?? '';
    if (nextRole !== 'admin' && nextRole !== 'user') {
      res.send(fail('A0001', '只能授予或撤销“管理员”角色'));
      return;
    }

    const target = findUser(targetAccount);
    if (!target || target.status === 2) {
      res.send(fail('A0001', '目标用户不存在'));
      return;
    }
    if (target.role === 'super_admin') {
      res.send(fail('A0001', '不能修改超级管理员的角色'));
      return;
    }
    if (targetAccount === caller.userAccount) {
      res.send(fail('A0001', '不能修改自己的角色'));
      return;
    }
    if (target.role === nextRole) {
      res.send(
        fail(
          'A0001',
          nextRole === 'admin' ? '该用户已是管理员' : '该用户已是普通用户',
        ),
      );
      return;
    }

    target.role = nextRole as MockRole;
    res.send(ok(null));
  },

  // ---- 管理端：账号封禁、解封及审计记录 ----
  'POST /api/admin/users/:userid/ban': async (req: Request, res: Response) => {
    const caller = requireLogin();
    if (!caller) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    if (caller.role !== 'admin' && caller.role !== 'super_admin') {
      res.send(fail('A0205', '当前账号无权访问该资源'));
      return;
    }
    const target = findUser(safeGetString(req.params?.userid)?.trim() ?? '');
    if (!target) {
      res.send(fail('A0502', '目标用户不存在'));
      return;
    }
    if (!canManageBan(caller, target)) {
      res.send(fail('A0602', '无权封禁或解封该账号'));
      return;
    }
    const reason = safeGetString(req.body?.reason)?.trim() ?? '';
    const internalRemark = safeGetString(req.body?.internalRemark)?.trim() || null;
    const endAt = safeGetString(req.body?.endAt)?.trim() || null;
    if (!reason) {
      res.send(fail('A0001', '封禁原因不能为空'));
      return;
    }
    if (endAt && new Date(endAt).getTime() <= Date.now()) {
      res.send(fail('A0605', '封禁截止时间必须晚于当前时间'));
      return;
    }
    expireBanIfNecessary(target);
    if (findActiveBan(target.id)) {
      res.send(fail('A0603', '该账号已处于封禁状态'));
      return;
    }
    if (target.status !== 0) {
      res.send(fail('A0606', '只能封禁正常状态的账号'));
      return;
    }

    const startedAt = nowIsoText();
    banRecords.push({
      id: nextBanRecordId(),
      userId: target.id,
      reason,
      internalRemark,
      startAt: startedAt,
      endAt,
      recordStatus: 'active',
      operatorId: caller.id,
      revokedBy: null,
      revokedReason: null,
      revokedAt: null,
      createdAt: startedAt,
    });
    target.status = 1;
    res.send(ok(null));
  },

  'POST /api/admin/users/:userid/unban': async (req: Request, res: Response) => {
    const caller = requireLogin();
    if (!caller) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    if (caller.role !== 'admin' && caller.role !== 'super_admin') {
      res.send(fail('A0205', '当前账号无权访问该资源'));
      return;
    }
    const target = findUser(safeGetString(req.params?.userid)?.trim() ?? '');
    if (!target) {
      res.send(fail('A0502', '目标用户不存在'));
      return;
    }
    if (!canManageBan(caller, target)) {
      res.send(fail('A0602', '无权封禁或解封该账号'));
      return;
    }
    const reason = safeGetString(req.body?.reason)?.trim() ?? '';
    if (!reason) {
      res.send(fail('A0001', '解封原因不能为空'));
      return;
    }
    const activeBan = expireBanIfNecessary(target);
    if (!activeBan) {
      res.send(fail('A0604', '该账号没有生效中的封禁记录'));
      return;
    }
    activeBan.recordStatus = 'revoked';
    activeBan.revokedBy = caller.id;
    activeBan.revokedReason = reason;
    activeBan.revokedAt = nowIsoText();
    target.status = 0;
    res.send(ok(null));
  },

  'GET /api/admin/users/:userid/ban-records': (req: Request, res: Response) => {
    const caller = requireLogin();
    if (!caller) {
      res.status(401).send(fail('A0201', '请先登录！'));
      return;
    }
    if (caller.role !== 'admin' && caller.role !== 'super_admin') {
      res.send(fail('A0205', '当前账号无权访问该资源'));
      return;
    }
    const target = findUser(safeGetString(req.params?.userid)?.trim() ?? '');
    if (!target) {
      res.send(fail('A0502', '目标用户不存在'));
      return;
    }
    if (!canManageBan(caller, target)) {
      res.send(fail('A0602', '无权查看该账号的封禁记录'));
      return;
    }
    expireBanIfNecessary(target);
    res.send(
      ok(
        banRecords
          .filter((record) => record.userId === target.id)
          .sort((a, b) => b.id - a.id)
          .map(({ userId: _userId, ...record }) => record),
      ),
    );
  },
};
