import { request } from "./api.js";

const TOKEN_KEY = "token";
const USER_KEY = "user";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

function simpanSesi({ token, user }) {
  setToken(token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function login(body) {
  const data = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: body.email.trim().toLowerCase(),
      password: body.password.trim(),
    }),
  });
  simpanSesi(data);
  return data;
}

export async function register(body) {
  const data = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      nama: body.nama.trim(),
      email: body.email.trim().toLowerCase(),
      password: body.password,
    }),
  });
  simpanSesi(data);
  return data;
}

export async function fetchMe() {
  try {
    return await request("/auth/me");
  } catch (err) {
    if (err.status === 401) clearToken();
    throw err;
  }
}