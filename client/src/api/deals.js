import { apiRequest } from './client.js';

export const DEAL_STAGES = ['Lead', 'Contacted', 'Negotiation', 'Won', 'Lost'];

export function fetchDeals(contactId = '') {
  const params = contactId ? `?contactId=${encodeURIComponent(contactId)}` : '';
  return apiRequest(`/deals${params}`);
}

export function createDeal(payload) {
  return apiRequest('/deals', { method: 'POST', body: payload });
}

export function updateDeal(id, payload) {
  return apiRequest(`/deals/${id}`, { method: 'PATCH', body: payload });
}

export function deleteDeal(id) {
  return apiRequest(`/deals/${id}`, { method: 'DELETE' });
}
