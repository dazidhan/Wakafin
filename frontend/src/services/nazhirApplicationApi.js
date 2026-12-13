import { api } from './api.js';

export async function fetchMyNazhirApplications() {
  const res = await api.get('/nazhir-applications/me');
  return res.data?.data ?? { latest: null, applications: [] };
}

export async function submitNazhirApplication(formData) {
  const res = await api.post('/nazhir-applications', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data?.data?.application;
}

export async function fetchLegalDocumentSignedUrl(applicationId) {
  const res = await api.get(
    `/nazhir-applications/${encodeURIComponent(applicationId)}/document`
  );
  return res.data?.data;
}
