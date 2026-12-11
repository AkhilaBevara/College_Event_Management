import apiClient from './client';

export const authApi = {
  register: (payload) => apiClient.post('/auth/register', payload),
  login: (payload) => apiClient.post('/auth/login', payload),
  logout: () => apiClient.post('/auth/logout'),
  me: () => apiClient.get('/auth/me'),
  createUser: (payload) => apiClient.post('/auth/users', payload),
  listUsers: (params) => apiClient.get('/auth/users', { params }),
};

export const eventApi = {
  list: (params) => apiClient.get('/events', { params }),
  pending: () => apiClient.get('/events/pending'),
  calendar: () => apiClient.get('/events/calendar'),
  getById: (id) => apiClient.get(`/events/${id}`),
  create: (formData) =>
    apiClient.post('/events', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, formData) =>
    apiClient.patch(`/events/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  submit: (id) => apiClient.patch(`/events/${id}/submit`),
  review: (id, payload) => apiClient.patch(`/events/${id}/review`, payload),
  complete: (id) => apiClient.patch(`/events/${id}/complete`),
};

export const venueApi = {
  list: (params) => apiClient.get('/venues', { params }),
  create: (payload) => apiClient.post('/venues', payload),
  update: (id, payload) => apiClient.patch(`/venues/${id}`, payload),
  remove: (id) => apiClient.delete(`/venues/${id}`),
  checkAvailability: (params) => apiClient.get('/venues/availability', { params }),
};

export const registrationApi = {
  register: (eventId) => apiClient.post(`/registrations/${eventId}`),
  myTickets: () => apiClient.get('/registrations/my'),
  cancel: (id) => apiClient.patch(`/registrations/${id}/cancel`),
  eventRegistrations: (eventId) => apiClient.get(`/registrations/event/${eventId}`),
};

export const attendanceApi = {
  scan: (payload) => apiClient.post('/attendance/scan', payload),
  eventAttendance: (eventId) => apiClient.get(`/attendance/event/${eventId}`),
};

export const certificateApi = {
  myCertificates: () => apiClient.get('/certificates/my'),
  downloadUrl: (id) => `/api/certificates/${id}/download`,
};

export const busApi = {
  list: (params) => apiClient.get('/buses', { params }),
  create: (payload) => apiClient.post('/buses', payload),
  update: (id, payload) => apiClient.patch(`/buses/${id}`, payload),
  remove: (id) => apiClient.delete(`/buses/${id}`),
  eventAvailability: (eventId) => apiClient.get(`/buses/event/${eventId}/availability`),
  book: (routeId, payload) => apiClient.post(`/buses/${routeId}/book`, payload),
  myBookings: () => apiClient.get('/buses/bookings/my'),
  cancelBooking: (id) => apiClient.patch(`/buses/bookings/${id}/cancel`),
};

export const accommodationApi = {
  list: (params) => apiClient.get('/accommodations', { params }),
  create: (payload) => apiClient.post('/accommodations', payload),
  update: (id, payload) => apiClient.patch(`/accommodations/${id}`, payload),
  remove: (id) => apiClient.delete(`/accommodations/${id}`),
  book: (payload) => apiClient.post('/accommodations/bookings', payload),
  myBookings: () => apiClient.get('/accommodations/bookings/my'),
  allBookings: (params) => apiClient.get('/accommodations/bookings', { params }),
  updateStatus: (id, status) =>
    apiClient.patch(`/accommodations/bookings/${id}/status`, { status }),
};

export const feedbackApi = {
  submit: (eventId, payload) => apiClient.post(`/feedback/${eventId}`, payload),
  forEvent: (eventId) => apiClient.get(`/feedback/event/${eventId}`),
  myOrganizerFeedback: () => apiClient.get('/feedback/organizer/my'),
};

export const analyticsApi = {
  organizer: () => apiClient.get('/analytics/organizer'),
  admin: () => apiClient.get('/analytics/admin'),
};
