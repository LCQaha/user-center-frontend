/**
 * Gravatar 头像 URL 构造（本项目头像方案）。
 *
 * 规则：https://www.gravatar.com/avatar/{md5(标识)}?d={兜底风格}&s={尺寸}
 * 标识优先取绑定邮箱；未绑定邮箱时可用登录账号。d 为无 Gravatar 头像时的
 * 兜底占位图风格，保证每个账号都有稳定可展示的头像。
 */
import { md5Hex } from './md5';

export interface GravatarStyleOption {
  value: string;
  label: string;
}

export const GRAVATAR_STYLES: GravatarStyleOption[] = [
  { value: 'identicon', label: '几何方块' },
  { value: 'monsterid', label: '小怪物' },
  { value: 'wavatar', label: '卡通面孔' },
  { value: 'robohash', label: '机器人' },
  { value: 'retro', label: '复古像素' },
];

export const GRAVATAR_BASE = 'https://www.gravatar.com/avatar';

export interface GravatarOptions {
  /** 邮箱或账号标识，会做 trim + 小写后取 MD5 */
  identifier: string;
  /** 兜底风格，缺省 identicon */
  style?: string;
  /** 边长像素，缺省 256 */
  size?: number;
}

export function buildGravatarUrl({
  identifier,
  style = 'identicon',
  size = 256,
}: GravatarOptions): string {
  const hash = md5Hex(identifier.trim().toLowerCase());
  const query = new URLSearchParams({
    d: style || 'identicon',
    s: String(size),
  });
  return `${GRAVATAR_BASE}/${hash}?${query.toString()}`;
}
