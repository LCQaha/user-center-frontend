/**
 * 用户元信息展示字典（性别 / 角色 / 状态）与脱敏工具。
 * 与后端 user_account 的编码约定保持一致。
 */

export const GENDER_TEXT: Record<0 | 1 | 2, string> = {
  0: '未知',
  1: '男',
  2: '女',
};

export const ROLE_TEXT: Record<string, string> = {
  user: '普通用户',
  admin: '管理员',
  super_admin: '超级管理员',
};

export const STATUS_TEXT: Record<number, string> = {
  0: '正常',
  1: '已禁用',
  2: '已注销',
};

export const genderText = (gender: number): string =>
  GENDER_TEXT[gender as 0 | 1 | 2] ?? '未知';

export const roleText = (role: string): string => ROLE_TEXT[role] ?? role;

export const statusText = (status: number): string =>
  STATUS_TEXT[status] ?? String(status);

/** 13812345678 -> 138****5678 */
export const maskPhone = (phone: string | null): string => {
  if (!phone || phone.length < 7) return phone ?? '';
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
};

/** abc@example.com -> a***@example.com */
export const maskEmail = (email: string | null): string => {
  if (!email) return '';
  const at = email.indexOf('@');
  if (at <= 0) return email;
  const name = email.slice(0, at);
  const domain = email.slice(at);
  return `${name[0]}***${domain}`;
};

/**
 * 格式化后端时间（YYYY-MM-DD HH:mm:ss 或 null）。
 * 非法或空值返回占位符。
 */
export const formatTime = (value: string | null | undefined): string => {
  if (!value) return '-';
  const text = String(value).trim();
  return text.length >= 16 ? text.slice(0, 16) : text;
};
