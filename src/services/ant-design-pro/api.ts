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

/** 获取当前的用户 GET /api/currentUser */
export async function currentUser(options?: { [key: string]: any }) {
  return request<API.CurrentUserResponse>("/api/currentUser", {
    method: "GET",
    ...(options || {}),
  });
}

/** 登录接口 POST /api/login/account */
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

/** 注册用户 使用密码注册用户，可选自定义账号；未提供时使用用户 ID + 100000 POST /api/register */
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
