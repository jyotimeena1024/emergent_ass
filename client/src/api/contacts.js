import { apiRequest } from './client.js';

export function fetchContacts(query = '') {
  const params = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
  return apiRequest(`/contacts${params}`);
}

export function fetchContact(id) {
  return apiRequest(`/contacts/${id}`);
}

export function createContact(payload) {
  return apiRequest('/contacts', { method: 'POST', body: payload });
}

export function updateContact(id, payload) {
  return apiRequest(`/contacts/${id}`, { method: 'PUT', body: payload });
}

export function deleteContact(id) {
  return apiRequest(`/contacts/${id}`, { method: 'DELETE' });
}
