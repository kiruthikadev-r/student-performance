import axios from "axios";
import { emitError } from "../utils/errorBus";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("spp_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || "Something went wrong";
    if (error.response?.status === 401 && window.location.pathname !== "/login") {
      localStorage.removeItem("spp_token");
      window.location.href = "/login";
    } else {
      emitError(message);
    }
    return Promise.reject(error);
  }
);

export default api;
