import { apiRequest } from './client.js';

export function fetchReminders({ filter = 'all', contactId = '' } = {}) {
  const params = new URLSearchParams();
  if (filter) params.set('filter', filter);
  if (contactId) params.set('contactId', contactId);
  return apiRequest(`/reminders?${params.toString()}`);
}

export function createReminder(payload) {
  return apiRequest('/reminders', { method: 'POST', body: payload });
}

export function updateReminder(id, payload) {
  return apiRequest(`/reminders/${id}`, { method: 'PATCH', body: payload });
}

export function deleteReminder(id) {
  return apiRequest(`/reminders/${id}`, { method: 'DELETE' });
}
