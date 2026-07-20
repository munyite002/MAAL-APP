import axios from "axios";
import api from '@/Utils/api';

export const generateOTP = async (data: any) => {
    try {
        const response = await axios.post(
            `${process.env.EXPO_PUBLIC_BASE_URL}/otp/generate`,
            data
        );
        return response.data;
    } catch (error: any) {
        console.error("Error generating OTP:", error.response?.data?.error_data);
        throw error;
    }
};

export const verifyOTPApi = async (data: any) => {
    try {
        const response = await axios.post(
            `${process.env.EXPO_PUBLIC_BASE_URL}/otp/verify`,
            data
        );
        return response.data;
    } catch (error) {
        console.error("Error verifying OTP:", error);
        throw error;
    }
};

export const setPin = async (data: any) => {
    try {
        const response = await axios.post(
            `${process.env.EXPO_PUBLIC_BASE_URL}/customers/create-pin`,
            data
        );
        console.log("Pin Creation Response: ", response);
        return response.data;
    } catch (error) {
        console.log("Error Registering User:", error);
        //@ts-ignore
        console.log("Error Registering User:", error?.response?.data);
        //@ts-ignore
        console.log("Error Registering User:", error?.response?.data?.message);
        throw error;
    }
};

export const registerCustomer = async (data: any) => {
    try {
        const response = await axios.post(
            `${process.env.EXPO_PUBLIC_BASE_URL}/customers/register`,
            data
        );
        console.log("Registration response: ", response);
        return response.data;
    } catch (error) {
        console.log("Error Registering User:", error);
        //@ts-ignore
        console.log("Error Registering User:", error?.response?.data);
        //@ts-ignore
        console.log("Error Registering User:", error?.response?.data?.message);
        throw error;
    }
};

// app/api/auth.ts
export const loginCustomer = async (data: any) => {
    try {
        const response = await axios.post(
            `${process.env.EXPO_PUBLIC_BASE_URL}/customer/login`,
            data
        );
        console.log('Full login response:', JSON.stringify(response, null, 2));
        return response.data;
    } catch (error) {
        console.log("Login API error:", error);
        throw error;
    }
};

export const verifySecurityQuestions = async (data: any) => {
    const response = await axios.post(
        `${process.env.EXPO_PUBLIC_BASE_URL}/customer/verifySecurityQuestions`,
        data,
        {
            validateStatus: (status) => status < 500,
        }
    );
    return response;
};

export const changePin = async (data: any) => {
    try {
        const response = await api.post(
            `/customers/change-pin`,
            data
        );
        console.log("✅ API Change PIN response ", JSON.stringify(response, null, 2));
        return response.data;
    } catch (error) {
        console.log("Error changing PIN:", error);
        throw error;
    }
};