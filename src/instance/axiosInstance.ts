import axios from "axios";
import { retrieveTokenFromStorage } from "../utils/helpers";
import { clearActiveBranch, getActiveBranch } from "../utils/activeBranch";

// const baseURL = "https://domi-be.onrender.com/api/v1" 
// const baseURL = "https://domi-be-twxq.onrender.com/api/v1"

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor to add auth token from session storage
axiosInstance.interceptors.request.use(
  async (config) => {
    try {
      const token = await retrieveTokenFromStorage();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        const branchId = getActiveBranch();
        if (branchId) config.headers['X-Branch-Id'] = branchId;
      }
    } catch (error) {
      console.error('Error retrieving token:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = error?.response?.data?.error;
    // The selected branch was unassigned or deleted: go back to the user's default branch.
    if (apiError?.details?.reason === 'BRANCH_ACCESS' && getActiveBranch()) {
      clearActiveBranch();
      window.location.assign('/app');
    }
    // Show the server's explanation instead of "Request failed with status code 4xx".
    if (apiError?.message) error.message = apiError.message;
    return Promise.reject(error);
  }
);

export default axiosInstance;