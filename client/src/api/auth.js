import { apiRequest } from './client.js';

export function registerUser(payload) {
  return apiRequest('/auth/register', { method: 'POST', body: payload });
}

export function loginUser(payload) {
  return apiRequest('/auth/login', { method: 'POST', body: payload });
}

export function fetchCurrentUser() {
  return apiRequest('/auth/me');
}
