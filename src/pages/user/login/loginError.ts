const LOGIN_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  A0202: '账号已被禁用',
  A0203: '账号已注销',
  A0204: '账号状态异常',
  A0210: '账号或密码错误',
};

const DEFAULT_LOGIN_ERROR_MESSAGE = '登录失败，请检查账号和密码后重试';

type LoginFeedback = {
  error: (content: string) => unknown;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const getErrorPayload = (
  error: unknown,
): Record<string, unknown> | undefined => {
  if (!isRecord(error)) return undefined;

  const response = error.response;
  if (isRecord(response) && isRecord(response.data)) {
    return response.data;
  }

  return isRecord(error.info) ? error.info : undefined;
};

export const getLoginErrorMessage = (error: unknown): string => {
  const payload = getErrorPayload(error);
  const code = payload?.code;
  const banNotice = payload?.data;
  if (code === 'A0202' && isRecord(banNotice)) {
    const reason =
      typeof banNotice.reason === 'string' ? banNotice.reason.trim() : '';
    const endAt =
      typeof banNotice.endAt === 'string' ? banNotice.endAt : undefined;
    const permanent = banNotice.permanent === true || !endAt;
    const period = permanent
      ? '永久封禁'
      : `封禁至 ${endAt?.replace('T', ' ')}`;
    return `账号已被禁用${reason ? `：${reason}` : ''}（${period}）`;
  }

  const backendMessage = payload?.message;
  if (typeof backendMessage === 'string' && backendMessage.trim()) {
    return backendMessage.trim();
  }

  if (typeof code === 'string' && LOGIN_ERROR_MESSAGES[code]) {
    return LOGIN_ERROR_MESSAGES[code];
  }

  return DEFAULT_LOGIN_ERROR_MESSAGE;
};

export const showLoginError = (
  error: unknown,
  feedback: LoginFeedback,
): void => {
  feedback.error(getLoginErrorMessage(error));
};
