import { useGlobalContext } from "@/context/GlobalProvider";
import axios from "axios";

const useAxiosWithAuth = () => {
    const { getSecureData, logoutUser } = useGlobalContext();

    const axiosInstance = axios.create({
        baseURL: process.env.EXPO_PUBLIC_BASE_URL,
    });

    // Add request interceptor to include token
    axiosInstance.interceptors.request.use(
        async (config) => {
            const token = await getSecureData("auth_token");
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        },
        (error) => Promise.reject(error)
    );

    // Add response interceptor to handle token expiration
    axiosInstance.interceptors.response.use(
        (response) => response,
        async (error) => {
            if (error.response?.status === 401) {
                await logoutUser();
            }
            return Promise.reject(error);
        }
    );

    return axiosInstance;
};

export default useAxiosWithAuth;
