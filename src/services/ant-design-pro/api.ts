// @ts-ignore
/* eslint-disable */
import { request } from "@umijs/max";

/** 永久注销当前登录账号。后端必须根据 Session 获取用户，校验当前密码与确认词后删除账号数据并使 Session 失效。 DELETE /api/account */
export async function deleteAccount(
  body: API.DeleteAccountParams,
  options?: { [key: string]: any }
) {
  return request<API.DeleteAccountResponse>("/api/account", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    data: body,
    ...(options || {}),
  });
}

/** 验证新邮箱并完成绑定或更换 POST /api/account/email */
export async function confirmBindingEmail(
  body: API.ConfirmBindingEmailParams,
  options?: { [key: string]: any }
) {
  return request<API.EmailActionResponse>("/api/account/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    data: body,
    ...(options || {}),
  });
}

/** 向待绑定或更换的新邮箱发送验证码 POST /api/account/email/code */
export async function sendBindingEmailCode(
  body: API.BindEmailCodeParams,
  options?: { [key: string]: any }
) {
  return request<API.EmailCodeResponse>("/api/account/email/code", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    data: body,
    ...(options || {}),
  });
}

/** 获取当前的用户 GET /api/currentUser */
export async function currentUser(options?: { [key: string]: any }) {
  return request<API.CurrentUserResponse>("/api/currentUser", {
    method: "GET",
    ...(options || {}),
  });
}

/** 使用账号或当前绑定的邮箱及密码登录 POST /api/login/account */
export async function login(
  body: API.LoginParams,
  options?: { [key: string]: any }
) {
  return request<API.LoginResponse>("/api/login/account", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    data: body,
    ...(options || {}),
  });
}

/** 登录接口 POST /api/login/outLogin */
export async function outLogin(options?: { [key: string]: any }) {
  return request<API.LogoutResponse>("/api/login/outLogin", {
    method: "POST",
    ...(options || {}),
  });
}

/** 申请密码找回验证码 POST /api/password/forgot/email-code */
export async function sendPasswordResetCode(
  body: API.EmailAddressParams,
  options?: { [key: string]: any }
) {
  return request<API.EmailCodeResponse>("/api/password/forgot/email-code", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    data: body,
    ...(options || {}),
  });
}

/** 验证邮箱并设置新密码 POST /api/password/forgot/reset */
export async function resetForgottenPassword(
  body: API.ResetPasswordParams,
  options?: { [key: string]: any }
) {
  return request<API.EmailActionResponse>("/api/password/forgot/reset", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    data: body,
    ...(options || {}),
  });
}

/** 注册用户 使用邮箱验证码和密码注册，可选自定义账号 POST /api/register */
export async function register(
  body: API.RegisterParams,
  options?: { [key: string]: any }
) {
  return request<API.RegisterResponse>("/api/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    data: body,
    ...(options || {}),
  });
}

/** 发送注册邮箱验证码 POST /api/register/email-code */
export async function sendRegistrationEmailCode(
  body: {
    email: string;
  },
  options?: { [key: string]: any }
) {
  return request<API.EmailCodeResponse>("/api/register/email-code", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    data: body,
    ...(options || {}),
  });
}
