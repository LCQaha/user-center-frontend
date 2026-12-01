import { EXPIRED_CODE_NOTICE, type useEmailCode } from './useEmailCode';

type CodeForm = {
  setFields: (fields: { name: 'code'; errors: string[] }[]) => void;
};

export function issueForSubmission(
  form: CodeForm,
  verification: ReturnType<typeof useEmailCode>,
  address: string,
) {
  const issueId = verification.issueFor(address);
  if (!issueId) {
    const message = verification.expiredFor(address)
      ? EXPIRED_CODE_NOTICE
      : '请先为当前邮箱获取验证码';
    form.setFields([{ name: 'code', errors: [message] }]);
  }
  return issueId;
}

export function showRejectedCode(form: CodeForm, error: unknown) {
  const failure = error as {
    response?: { data?: { code?: string } };
    info?: { code?: string };
  } | null;
  const code = failure?.response?.data?.code ?? failure?.info?.code;
  if (code === 'A0130') {
    form.setFields([
      { name: 'code', errors: ['验证码错误或已失效，请核对或重新获取。'] },
    ]);
  }
}
