import api from '@/Utils/api';

import { Buffer } from 'buffer';

export const getUserImage = async (phoneNumber: string) => {
    // Clean phone number: remove any non-digit characters (like '+')
    const cleanedPhone = phoneNumber.replace(/\D/g, '');
    console.log("Fetching avatar for phone:", cleanedPhone);
    
    try {
        const response = await api.get(`/customers/profile-photo/${cleanedPhone}`, {
            responseType: 'arraybuffer',
        });
        console.log("Response: ", response)
        const base64 = Buffer.from(response.data, 'binary').toString('base64');
        return `data:image/jpeg;base64,${base64}`;
    } catch (error: any) {
        console.error("Error fetching user image:", error.response?.status, error.response?.data);
        throw error;
    }
};


export const updateUserImage = async (data: FormData) => {
    try {
        const response = await api.post(
            '/customers/upload-profile-photo',
            data,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                timeout: 60000,
            }
        );
        console.log(response.data);
        return response.data;
    } catch (error: any) {
        console.error("Error updating User Image:", error.response?.data?.error_data);
        throw error;
    }
};