import { apiRequest } from './client.js';

export function summarizeContactNotesApi(contactId) {
  return apiRequest(`/ai/contacts/${contactId}/summarize-notes`, {
    method: 'POST',
  });
}

export function draftFollowUpEmailApi(contactId, payload = {}) {
  return apiRequest(`/ai/contacts/${contactId}/draft-email`, {
    method: 'POST',
    body: payload,
  });
}
