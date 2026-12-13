import { api } from './api.js';

export async function createDonationCheckout(payload) {
  const res = await api.post('/donations/checkout', payload);
  return res.data?.data;
}

export async function fetchMyDonations() {
  const res = await api.get('/donations/me');
  return res.data?.data ?? { total_settled_amount: 0, settled_count: 0, donations: [] };
}

export async function checkDonationStatus(orderId) {
  const res = await api.post(`/donations/${encodeURIComponent(orderId)}/check-status`);
  return {
    ...(res.data?.data || {}),
    message: res.data?.message || '',
  };
}

export async function cancelDonation(orderId) {
  const res = await api.post(`/donations/${encodeURIComponent(orderId)}/cancel`);
  return {
    ...(res.data?.data || {}),
    message: res.data?.message || '',
  };
}
