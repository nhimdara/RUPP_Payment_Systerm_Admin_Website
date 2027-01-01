import { api } from './client';

function toQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.append(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const authApi = {
  login: (usernameOrEmail, password) =>
    api.post('/api/v1/auth/login', { usernameOrEmail, password }, { skipAuth: true }),
  me: () => api.get('/api/v1/auth/me'),
};

export const reportsApi = {
  financialSummary: () => api.get('/api/v1/reports/financial-summary'),
  summary: (params) => api.get(`/api/v1/reports/summary${toQuery(params)}`),
  payments: (params) => api.get(`/api/v1/reports/payments${toQuery(params)}`),
  facultyBreakdown: () => api.get('/api/v1/reports/faculty-breakdown'),
  paymentMethods: () => api.get('/api/v1/reports/payment-methods'),
  dailyRevenue: (startDate, endDate) =>
    api.get(`/api/v1/reports/daily-revenue${toQuery({ startDate, endDate })}`),
  monthlyRevenue: (year) =>
    api.get(`/api/v1/reports/monthly-revenue${toQuery({ year })}`),
};

export const paymentsApi = {
  search: (params) => api.get(`/api/v1/payments/search${toQuery(params)}`),
  getById: (id) => api.get(`/api/v1/payments/${id}`),
  createForStudent: (payload) => api.post('/api/v1/payments/for-student', payload),
  updateStatus: (id, status, remarks) =>
    api.patch(`/api/v1/payments/${id}/status`, { status, remarks }),
  confirm: (id, note) =>
    api.post(`/api/v1/payments/${id}/confirm`, { note }, { idempotent: true }),
  reject: (id, reason) =>
    api.post(`/api/v1/payments/${id}/reject`, { reason }, { idempotent: true }),
  getReceipt: (id) => api.get(`/api/v1/payments/${id}/receipt`),
  downloadReceiptPdf: (id) =>
    api.downloadPdf(`/api/v1/payments/${id}/receipt/pdf`, `rupp-receipt-payment-${id}.pdf`),
  openReceiptPdf: (id) => api.openPdfInTab(`/api/v1/payments/${id}/receipt/pdf`),
  getAuditLogs: (paymentId) => api.get(`/api/v1/payments/${paymentId}/audit-logs`),
};

export const auditLogsApi = {
  list: (params) => api.get(`/api/v1/audit-logs${toQuery(params)}`),
};

export const usersApi = {
  list: (role) => api.get(`/api/v1/users${toQuery({ role })}`),
  getById: (id) => api.get(`/api/v1/users/${id}`),
  create: (payload) => api.post('/api/v1/users', payload),
  update: (id, payload) => api.put(`/api/v1/users/${id}`, payload),
  delete: (id) => api.delete(`/api/v1/users/${id}`),
};

export const studentsApi = {
  list: (params) => api.get(`/api/v1/students${toQuery(params)}`),
  getById: (id) => api.get(`/api/v1/students/${id}`),
  create: (payload) => api.post('/api/v1/students', payload),
  update: (id, payload) => api.put(`/api/v1/students/${id}`, payload),
  delete: (id) => api.delete(`/api/v1/students/${id}`),
  calculateTuition: (studentId) => api.get(`/api/v1/tuition-fees/calculate/${studentId}`),
};

export const facultiesApi = {
  list: () => api.get('/api/v1/faculties'),
  create: (payload) => api.post('/api/v1/faculties', payload),
  update: (id, payload) => api.put(`/api/v1/faculties/${id}`, payload),
  delete: (id) => api.delete(`/api/v1/faculties/${id}`),
};

export const majorsApi = {
  list: (facultyId) => api.get(`/api/v1/majors${toQuery({ facultyId })}`),
  create: (payload) => api.post('/api/v1/majors', payload),
  update: (id, payload) => api.put(`/api/v1/majors/${id}`, payload),
  delete: (id) => api.delete(`/api/v1/majors/${id}`),
};

export const academicYearsApi = {
  list: () => api.get('/api/v1/academic-years'),
  create: (payload) => api.post('/api/v1/academic-years', payload),
  update: (id, payload) => api.put(`/api/v1/academic-years/${id}`, payload),
  delete: (id) => api.delete(`/api/v1/academic-years/${id}`),
};

export const semestersApi = {
  list: (academicYearId) => api.get(`/api/v1/semesters${toQuery({ academicYearId })}`),
  create: (payload) => api.post('/api/v1/semesters', payload),
  update: (id, payload) => api.put(`/api/v1/semesters/${id}`, payload),
  delete: (id) => api.delete(`/api/v1/semesters/${id}`),
};

export const tuitionFeesApi = {
  list: () => api.get('/api/v1/tuition-fees'),
  create: (payload) => api.post('/api/v1/tuition-fees', payload),
  update: (id, payload) => api.put(`/api/v1/tuition-fees/${id}`, payload),
  delete: (id) => api.delete(`/api/v1/tuition-fees/${id}`),
};

export const serviceFeesApi = {
  list: () => api.get('/api/v1/service-fees'),
  create: (payload) => api.post('/api/v1/service-fees', payload),
  update: (id, payload) => api.put(`/api/v1/service-fees/${id}`, payload),
  deactivate: (id) => api.delete(`/api/v1/service-fees/${id}`),
};

export const monitoringApi = {
  stats: () => api.get('/api/v1/admin/monitoring/stats'),
};
