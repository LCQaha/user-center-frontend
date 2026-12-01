declare namespace API {
  type BindEmailCodeParams = {
    email: string;
    password: string;
  };

  type ConfirmBindingEmailParams = {
    email: string;
    password: string;
    issueId: string;
    code: string;
  };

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

  type EmailActionResponse = {
    code: string;
    message: string;
  };

  type EmailAddressParams = {
    email: string;
  };

  type EmailCodeResponse = {
    code: string;
    message: string;
    data: { issueId: string; retryAfterSeconds: number; expiresAt: number };
  };

  type ErrorResponse = {
    /** 业务约定的错误码 */
    code: string;
    /** 业务上的错误信息 */
    message: string;
    data: Record<string, any>;
  };

  type LoginParams = {
    /** 登录账号或当前绑定的邮箱 */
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

  type RegisterParams = {
    email: string;
    issueId: string;
    code: string;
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

  type ResetPasswordParams = {
    email: string;
    issueId: string;
    code: string;
    newPassword: string;
    confirm: string;
  };
}
