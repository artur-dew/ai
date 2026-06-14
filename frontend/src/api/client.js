import axios from "axios";

// ========================
// API INSTANCE
// ========================
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 60000, // AI uchun 60s qilamiz
});

// ========================
// REQUEST INTERCEPTOR
// ========================
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// ========================
// RESPONSE INTERCEPTOR
// ========================
api.interceptors.response.use(
  (res) => res,
  (err) => {
    console.log("API ERROR:", err.response?.data || err.message);

    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }

    return Promise.reject(err);
  }
);

// ========================
// AUTH
// ========================
export const authAPI = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
};

// ========================
// CHAT (IMPORTANT PART)
// ========================
export const chatAPI = {
  sendMessage: (conversationId, message) =>
    api.post("/chat/message", {
      conversationId,
      message,
    }),

  getConversations: () =>
    api.get("/chat/conversations"),

  getConversation: (id) =>
    api.get(`/chat/conversations/${id}`),

  deleteConversation: (id) =>
    api.delete(`/chat/conversations/${id}`),
};

export default api;