import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { logoutUser } from '@/services/authService';

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  },
});

api.interceptors.request.use(async (config) => {
  const token = (await SecureStore.getItemAsync('auth_token'))?.replace(/"/g, '').trim();


  console.log("➡️ API Request:", token);
  if (token) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${token}`,
    } as any;
  }

  // Log the full URL
  const fullUrl = `${config.baseURL}${config.url}`;
  console.log('➡️ API Request:', {
    method: config.method,
    url: fullUrl,
    headers: config.headers,
    data: config.data,
  });

  return config;
});


api.interceptors.response.use(
  (response) => {
    // Successful response
    return response;
  },
  (error) => {
    // Failed response
    const status = error.response?.status;

    if (status === 401 || status === 403) {
      logoutUser(); // log out if auth fails
    }

    console.error('API ERROR:', {
      status,
      data: error.response?.data,
    });

    return Promise.reject(error);
  }
);


export default api;
