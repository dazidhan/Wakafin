import { api } from './api.js';

export async function fetchCampaignDisbursements(idOrSlug) {
  const res = await api.get(`/campaigns/${encodeURIComponent(idOrSlug)}/disbursements`);
  return (
    res.data?.data ?? {
      campaign_id: null,
      summary: {
        collected_amount: 0,
        total_disbursed: 0,
        total_pending: 0,
        available_escrow: 0,
      },
      disbursements: [],
    }
  );
}

export async function fetchMyDisbursements({ status = 'ALL' } = {}) {
  const params = {};
  if (status && status !== 'ALL') params.status = status;
  const res = await api.get('/disbursements/mine', { params });
  return (
    res.data?.data ?? {
      summary: {
        total: 0,
        pending: 0,
        disbursed: 0,
        rejected: 0,
        total_disbursed_amount: 0,
      },
      disbursements: [],
    }
  );
}

export async function requestCampaignDisbursement(campaignId, payload) {
  const res = await api.post(`/campaigns/${encodeURIComponent(campaignId)}/disbursements`, payload);
  return res.data?.data?.disbursement;
}

export async function fetchAdminDisbursements({ status = 'ALL' } = {}) {
  const params = {};
  if (status && status !== 'ALL') params.status = status;
  const res = await api.get('/admin/disbursements', { params });
  return (
    res.data?.data ?? {
      summary: {
        total: 0,
        pending: 0,
        disbursed: 0,
        rejected: 0,
        total_disbursed_amount: 0,
      },
      disbursements: [],
    }
  );
}

export async function reviewAdminDisbursement(id, formDataOrPayload) {
  const isFormData = typeof FormData !== 'undefined' && formDataOrPayload instanceof FormData;
  const res = await api.patch(
    `/admin/disbursements/${encodeURIComponent(id)}/review`,
    formDataOrPayload,
    isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
  return res.data?.data?.disbursement;
}
