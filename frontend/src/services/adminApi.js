import { api } from './api.js';

export async function fetchAdminUsers({ role = 'ALL', search = '' } = {}) {
  const params = {};
  if (role && role !== 'ALL') params.role = role;
  if (search && search.trim()) params.search = search.trim();
  const res = await api.get('/admin/users', { params });
  return (
    res.data?.data ?? {
      summary: { total: 0, wakif: 0, nazhir: 0, super_admin: 0, suspended: 0 },
      users: [],
    }
  );
}

export async function createNazhirAccount(payload) {
  const res = await api.post('/admin/users/nazhir', payload);
  return res.data?.data?.user;
}

export async function updateAdminUserRole(userId, role) {
  const res = await api.patch(`/admin/users/${encodeURIComponent(userId)}/role`, { role });
  return res.data?.data?.user;
}

export async function updateAdminUserStatus(userId, isActive) {
  const res = await api.patch(`/admin/users/${encodeURIComponent(userId)}/status`, {
    is_active: Boolean(isActive),
  });
  return res.data?.data?.user;
}

export async function fetchAdminDonations({ status = 'ALL', campaignId } = {}) {
  const params = {};
  if (status && status !== 'ALL') params.status = status;
  if (campaignId) params.campaign_id = campaignId;
  const res = await api.get('/admin/donations', { params });
  return res.data?.data ?? { total_count: 0, settled_amount: 0, donations: [] };
}

export async function fetchAuditLogs({ action = 'ALL' } = {}) {
  const params = {};
  if (action && action !== 'ALL') params.action = action;
  const res = await api.get('/admin/audit-logs', { params });
  return res.data?.data ?? { total_count: 0, logs: [] };
}
