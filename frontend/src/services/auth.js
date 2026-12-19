import api from './api';
import { getToken } from './tokens';

const post = async (path, body) => (await api.post(`/auth/${path}/`, body)).data;

export const register = (form) => post('register', form);
export const login = (email, password) => post('login', { email, password });
export const verifyOtp = (email, code, purpose) => post('verify-otp', { email, code, purpose });
export const sendOtp = (email, purpose) => post('resend-otp', { email, purpose });
export const resetPassword = (body) => post('reset-password', body);
export const logout = async () => post('logout', { refresh: await getToken('refresh') });
export const fetchMe = async () => (await api.get('/auth/me/')).data;
export const updateProfile = async (body) => (await api.patch('/auth/me/', body)).data;
export const changePassword = async (body) => (await api.post('/profile/change-password/', body)).data;

export function errorText(error) {
  const data = error.response?.data;
  if (!data) return 'Cannot reach the server. Check your connection and API address.';
  if (data.detail) return data.detail;
  if (typeof data !== 'object') return 'Something went wrong. Try again.';
  return Object.values(data).flat().join('\n');
}
