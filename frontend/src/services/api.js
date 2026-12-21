import axios from 'axios';

/**
 * Axios instance dung chung cho toan bo ung dung.
 *
 * Bao mat token:
 *  - Access token (JWT, song 30 phut) CHI luu trong bien bo nho (khong localStorage) -> giam rui ro XSS danh cap.
 *  - Refresh token nam trong cookie HttpOnly do Backend dat, JavaScript khong doc duoc.
 *    withCredentials: true de trinh duyet gui cookie nay khi goi /api/auth/refresh.
 *  - Khi API tra 401 (token het han), tu dong goi refresh 1 lan roi thu lai request.
 */
// Khong dat VITE_API_BASE_URL: dev (npm run dev) -> Backend local; ban build production -> "/api"
// cung ten mien (Render Static Site rewrite /api, /uploads sang Backend). Khong bao gio build ra localhost.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8080/api' : '/api');

/**
 * Goc cua Backend de ghep voi duong dan tuong doi (vd anh upload "/uploads/products/abc.jpg").
 *  - Local:      VITE_API_BASE_URL=http://localhost:8080/api -> "http://localhost:8080"
 *  - Production: VITE_API_BASE_URL=/api (Static Site proxy /api, /uploads sang Backend) -> "" (cung ten mien)
 */
const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

/** Doi URL anh tuong doi do Backend tra ve thanh URL day du; URL tuyet doi (http...) giu nguyen. */
export function resolveAssetUrl(url) {
  if (!url) return url;
  return url.startsWith('/uploads/') ? BACKEND_ORIGIN + url : url;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  // Backend tren hosting mien phi co the dang "ngu" va mat ~1 phut de khoi dong lai.
  timeout: 90000,
});

let accessToken = null;
let refreshPromise = null;
let onSessionExpired = () => {};

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

/** AuthContext dang ky ham xu ly khi phien dang nhap het han hoan toan. */
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

/**
 * Goi /auth/refresh. Neu nhieu request cung luc can refresh, chi goi 1 lan va dung chung ket qua
 * (refresh token bi xoay vong sau moi lan dung nen khong duoc goi song song).
 */
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_BASE_URL}/auth/refresh`, null, { withCredentials: true, timeout: 90000 })
      .then((res) => {
        accessToken = res.data.accessToken;
        return res.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthCall = original?.url?.startsWith('/auth/');
    if (status === 401 && original && !original._retry && !isAuthCall && accessToken) {
      original._retry = true;
      try {
        await refreshSession();
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch (refreshError) {
        accessToken = null;
        onSessionExpired();
        return Promise.reject(error);
      }
    }
    if (status === 401 && error.response?.data?.code === 'ACCOUNT_LOCKED') {
      accessToken = null;
      onSessionExpired('Tài khoản của bạn đã bị khóa');
    }
    return Promise.reject(error);
  },
);

/** Bo cac tham so rong truoc khi gui query string. */
export function cleanParams(params = {}) {
  const result = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) result[k] = v;
  });
  return result;
}

export default api;
