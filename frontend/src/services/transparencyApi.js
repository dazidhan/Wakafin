import { api } from './api.js';

export async function verifyCertificateByCode(code) {
  const res = await api.get(`/certificates/${encodeURIComponent(code)}`);
  return res.data?.data;
}

export async function fetchCampaignLedger(campaignIdOrSlug, type = 'ALL') {
  const res = await api.get(`/campaigns/${encodeURIComponent(campaignIdOrSlug)}/ledger`, {
    params: { type },
  });
  return (
    res.data?.data ?? {
      summary: { total_masuk: 0, total_keluar: 0, saldo_tersisa: 0 },
      entries: [],
    }
  );
}

export async function createCampaignExpense(campaignId, formData) {
  const res = await api.post(`/campaigns/${encodeURIComponent(campaignId)}/expenses`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data?.data?.entry;
}

export async function fetchCampaignMilestones(campaignIdOrSlug) {
  const res = await api.get(`/campaigns/${encodeURIComponent(campaignIdOrSlug)}/milestones`);
  return res.data?.data ?? { campaign_status: null, closure_note: null, milestones: [] };
}

export async function createCampaignMilestone(campaignId, formData) {
  const res = await api.post(`/campaigns/${encodeURIComponent(campaignId)}/milestones`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data?.data?.milestone;
}

export async function updateCampaignStatus(campaignId, payload) {
  const res = await api.patch(`/campaigns/${encodeURIComponent(campaignId)}/status`, payload);
  return res.data?.data;
}

export async function fetchAnalyticsSummary() {
  const res = await api.get('/analytics/summary');
  return (
    res.data?.data ?? {
      total_settled_amount: 0,
      total_settled_transactions: 0,
      daily_trend: [],
      top_regions: [],
    }
  );
}
