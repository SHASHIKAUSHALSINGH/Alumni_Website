const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

// Helper to handle API responses
const handleResponse = async (response: Response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data;
};

// Alumni API
export const alumniApi = {
  // Get list of alumni with filters
  getAlumni: async (params: {
    page?: number;
    limit?: number;
    batch?: string;
    department?: string;
    location?: string;
    sortBy?: string;
    sortOrder?: string;
  } = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) queryParams.append(key, String(value));
    });
    const response = await fetch(`${API_BASE}/alumni?${queryParams}`);
    return handleResponse(response);
  },

  // Search alumni
  search: async (query: string, page = 1, limit = 12) => {
    const response = await fetch(
      `${API_BASE}/alumni/search?q=${encodeURIComponent(query)}&page=${page}&limit=${limit}`
    );
    return handleResponse(response);
  },

  // Get single alumni
  getOne: async (id: string) => {
    const response = await fetch(`${API_BASE}/alumni/${id}`);
    return handleResponse(response);
  },

  // Get public stats
  getStats: async () => {
    const response = await fetch(`${API_BASE}/alumni/stats`);
    return handleResponse(response);
  },

  // Submit new registration
  submit: async (formData: FormData) => {
    const response = await fetch(`${API_BASE}/alumni/submit`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse(response);
  },
};

// Admin API
export const adminApi = {
  // Login
  login: async (username: string, password: string) => {
    const response = await fetch(`${API_BASE}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    return handleResponse(response);
  },

  // Verify token
  verify: async (token: string) => {
    const response = await fetch(`${API_BASE}/admin/verify`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return handleResponse(response);
  },

  // Get dashboard stats
  getStats: async (token: string) => {
    const response = await fetch(`${API_BASE}/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return handleResponse(response);
  },

  // Get pending submissions
  getPending: async (token: string, page = 1, limit = 10) => {
    const response = await fetch(`${API_BASE}/admin/pending?page=${page}&limit=${limit}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return handleResponse(response);
  },

  // Get all alumni (admin view)
  getAll: async (token: string, params: Record<string, string> = {}) => {
    const query = { limit: 'all', ...params };
    const queryParams = new URLSearchParams(query);
    const response = await fetch(`${API_BASE}/admin/all?${queryParams}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return handleResponse(response);
  },

  // Approve alumni
  approve: async (id: string, token: string) => {
    const response = await fetch(`${API_BASE}/admin/approve/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
    });
    return handleResponse(response);
  },

  // Reject alumni
  reject: async (id: string, reason: string, token: string) => {
    const response = await fetch(`${API_BASE}/admin/reject/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason }),
    });
    return handleResponse(response);
  },

  // Edit alumni
  update: async (id: string, data: Record<string, unknown>, token: string) => {
    const response = await fetch(`${API_BASE}/admin/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  // Delete alumni
  delete: async (id: string, token: string) => {
    const response = await fetch(`${API_BASE}/admin/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return handleResponse(response);
  },

  // Bulk upload alumni from Excel/CSV file
  bulkUpload: async (file: File, token: string) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE}/admin/bulk-upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    return handleResponse(response);
  },
};
