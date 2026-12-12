import { api } from './api.js';

export async function fetchCampaigns(status) {
  const params = status && status !== 'ALL' ? { status } : undefined;
  const res = await api.get('/campaigns', { params });
  return res.data?.data?.campaigns ?? [];
}

export async function fetchMyCampaigns(status) {
  const params = status && status !== 'ALL' ? { status } : undefined;
  const res = await api.get('/campaigns/mine', { params });
  return res.data?.data?.campaigns ?? [];
}

export async function resubmitCampaign(id) {
  const res = await api.post(`/campaigns/${encodeURIComponent(id)}/resubmit`);
  return res.data?.data?.campaign;
}

export async function fetchPublicPrayers(limit = 6) {
  const res = await api.get('/campaigns/prayers', { params: { limit } });
  return res.data?.data?.prayers ?? [];
}

export async function fetchCampaignDetail(idOrSlug) {
  const res = await api.get(`/campaigns/${encodeURIComponent(idOrSlug)}`);
  return res.data?.data?.campaign ?? null;
}

export async function createCampaign(formData) {
  const res = await api.post('/campaigns', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data?.data?.campaign;
}

export async function updateCampaign(id, formData) {
  const res = await api.patch(`/campaigns/${encodeURIComponent(id)}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data?.data?.campaign;
}

export async function deleteCampaign(id) {
  const res = await api.delete(`/campaigns/${encodeURIComponent(id)}`);
  return res.data?.data;
}
