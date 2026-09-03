// @ts-ignore
/* eslint-disable */
import { request } from "@umijs/max";

/** 发送验证码 POST /api/login/captcha */
export async function getFakeCaptcha(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getFakeCaptchaParams,
  options?: { [key: string]: any }
) {
  return request<API.FakeCaptcha>("/api/login/captcha", {
    method: "POST",
    params: {
      ...params,
    },
    ...(options || {}),
  });
}
