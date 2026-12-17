import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "",
  timeout: 65000,
});
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (
    token &&
    !config.headers.Authorization &&
    !/\/users\/sign(in|up)$/.test(config.url || "")
  )
    config.headers.Authorization = "Bearer " + token;
  return config;
});
export function feedback(error: unknown) {
  if (!axios.isAxiosError(error))
    return "Unexpected response. Please try again.";
  if (error.code === "ECONNABORTED")
    return "Request timed out. Please try again.";
  if (!error.response)
    return "Unable to connect. Check your connection and try again.";
  switch (error.response.status) {
    case 401:
    case 403:
      return error.config?.url?.endsWith("/signin")
        ? "Incorrect email or password. Please try again."
        : "Your session may have expired. Please log in again.";
    case 409:
      return "That email or username is already in use.";
    case 400:
      return "Check your entries and try again.";
    case 429:
      return "Too many attempts. Wait a moment before trying again.";
    default:
      return "The server could not complete your request. Please try again.";
  }
}
export default api;
