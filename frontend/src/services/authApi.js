import { api } from './api.js';

export async function updateMyDomicile({ province, city }) {
  const res = await api.patch('/users/domicile', { province, city });
  return res.data.data.user;
}

export async function changeMyPassword({ current_password, new_password }) {
  const res = await api.patch('/users/password', { current_password, new_password });
  return res.data.data;
}
