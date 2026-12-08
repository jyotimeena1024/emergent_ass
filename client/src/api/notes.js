import { apiRequest } from './client.js';

export function fetchContactNotes(contactId) {
  return apiRequest(`/contacts/${contactId}/notes`);
}

export function createContactNote(contactId, content) {
  return apiRequest(`/contacts/${contactId}/notes`, {
    method: 'POST',
    body: { content },
  });
}

export function deleteNote(noteId) {
  return apiRequest(`/notes/${noteId}`, { method: 'DELETE' });
}
