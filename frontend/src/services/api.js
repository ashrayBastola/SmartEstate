import axios from 'axios';
import { clearTokens, getToken, saveTokens } from './tokens';

const baseURL = process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
const api = axios.create({ baseURL, timeout: 15000 });

let onExpired = () => {};
export const setOnExpired = (fn) => { onExpired = fn; };

const PUBLIC_AUTH_PATHS = new Set([
  '/auth/register/',
  '/auth/verify-otp/',
  '/auth/resend-otp/',
  '/auth/login/',
  '/auth/refresh/',
  '/auth/reset-password/',
  '/auth/logout/',
]);

const isPublic = (url = '') => {
  const path = url.split('?')[0];
  return PUBLIC_AUTH_PATHS.has(path) || path === '/health/' || path.startsWith('/public/');
};

api.interceptors.request.use(async (config) => {
  const access = await getToken('access');
  if (access && !isPublic(config.url)) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

// One shared refresh, because refresh tokens rotate and can be used only once.
let refreshing = null;
const refresh = async () => {
  const token = await getToken('refresh');
  const { data } = await axios.post(`${baseURL}/auth/refresh/`, { refresh: token }, { timeout: 15000 });
  await saveTokens(data);
};

api.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error;
  if (response?.status !== 401 || config.retried || isPublic(config.url)) throw error;
  config.retried = true;
  try {
    refreshing = refreshing || refresh().finally(() => { refreshing = null; });
    await refreshing;
  } catch (e) {
    if (e.response?.status === 401) { await clearTokens(); onExpired(); }
    throw e;
  }
  return api(config);
});

export default api;
