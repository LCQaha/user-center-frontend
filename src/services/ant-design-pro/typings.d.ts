declare namespace API {
  type CurrentUser = {
    name?: string;
    avatar?: string;
    userid?: string;
    email?: string;
    signature?: string;
    title?: string;
    group?: string;
    tags?: { key?: string; label?: string }[];
    notifyCount?: number;
    unreadCount?: number;
    country?: string;
    access?: string;
    geographic?: {
      province?: { label?: string; key?: string };
      city?: { label?: string; key?: string };
    };
    address?: string;
    phone?: string;
  };

  type CurrentUserResponse = {
    code: string;
    message: string;
    data: CurrentUser;
  };

  type DeleteAccountParams = {
    /** 当前登录账号的密码 */
    password: string;
    /** 永久注销确认词，固定为 DELETE */
    confirmation: "DELETE";
  };

  type DeleteAccountResponse = {
    code: string;
    message: string;
    data: Record<string, any>;
  };

  type ErrorResponse = {
    /** 业务约定的错误码 */
    code: string;
    /** 业务上的错误信息 */
    message: string;
    data: Record<string, any>;
  };

  type FakeCaptcha = {
    code?: number;
    status?: string;
  };

  type getFakeCaptchaParams = {
    /** 手机号 */
    phone?: string;
  };

  type LoginParams = {
    username?: string;
    password?: string;
    autoLogin?: boolean;
    type?: string;
  };

  type LoginResponse = {
    code: string;
    message: string;
    data: LoginResult;
  };

  type LoginResult = {
    status?: string;
    type?: string;
    currentAuthority?: string;
  };

  type LogoutResponse = {
    code: string;
    message: string;
    data: Record<string, any>;
  };

  type NoticeIconItem = {
    id?: string;
    extra?: string;
    key?: string;
    read?: boolean;
    avatar?: string;
    title?: string;
    status?: string;
    datetime?: string;
    description?: string;
    type?: NoticeIconItemType;
  };

  type NoticeIconItemType = "notification" | "message" | "event";

  type NoticeIconList = {
    data?: NoticeIconItem[];
    /** 列表的内容总数 */
    total?: number;
    success?: boolean;
  };

  type PageParams = {
    current?: number;
    pageSize?: number;
  };

  type RegisterParams = {
    /** 必填的自定义昵称，去除首尾空白后保存，长度 1～30 个字符 */
    nickname: string;
    /** 可选自定义账号；以字母开头，仅包含字母、数字或下划线，长度 4～20 位。未提供时使用用户 ID + 100000 */
    username?: string;
    /** 至少 8 位且不能超过 72 个 UTF-8 字节 */
    password: string;
    /** 确认密码，必须与 password 一致 */
    confirm: string;
  };

  type RegisterResponse = {
    code: string;
    message: string;
    data: RegisterResult;
  };

  type RegisterResult = {
    status: "ok" | "error";
    type: "account";
    currentAuthority: "user" | "guest";
    /** 最终登录账号 */
    username: string;
  };

  type RuleList = {
    data?: RuleListItem[];
    /** 列表的内容总数 */
    total?: number;
    success?: boolean;
  };

  type RuleListItem = {
    key?: number;
    disabled?: boolean;
    href?: string;
    avatar?: string;
    name?: string;
    owner?: string;
    desc?: string;
    callNo?: number;
    status?: number;
    updatedAt?: string;
    createdAt?: string;
    progress?: number;
  };

  type ruleParams = {
    /** 当前的页码 */
    current?: number;
    /** 页面的容量 */
    pageSize?: number;
  };
}
