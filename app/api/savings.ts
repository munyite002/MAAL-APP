import api from '@/Utils/api';
import { AxiosError } from 'axios';

export interface ErrorData {
  xref: string;
  data: {
    response_code: string;
    response: string;
    error_data: string;
  };
}

export const savingsAccountDetails = async (data: any) => {
    try {
        const response = await api.post('/savings/account/details', data);

        return response.data;
    } catch (error: any) {
        console.error("Error fetching Account Details:", error.response?.data?.error_data);
        throw error;
    }
};

export const openAccount = async (data: any) => {
    try {
        const response = await api.post('/savings/account/open', data);

        return response.data;
    } catch (error: any) {
        console.error("Error opening Account:", error.response?.data?.error_data);
        throw error;
    }
};

export const fetchSavingsAccounts = async (data: any) => {
    try {
        const response =await api.post('/savings/accounts', data);
        console.log("api:", JSON.stringify(response, null, 2));
        return response.data;
    } catch (error: any) {
        console.error("Error Fetching Accounts:", error.response?.data?.error_data);
        throw error;
    }
};

export const accountStatement= async (data: any) => {
    try {
        const response = await api.post('/savings/statement', data);

        return response.data;
    } catch (error: any) {
        console.error("Error fetching Account statement:", error.response?.data?.error_data);
        throw error;
    }
};

export const getAccountTypes = async (data: any) => {
    try {
        console.log("✅ Fetch Account Types data", data);
        const response = await api.post('/savings/account/types', data);

        console.log("✅ Fetch Account Types response", response.data);
        return response.data;
    } catch (error: any) {
        const err = error as AxiosError<ErrorData>;

        const status = err.response?.status ?? 'unknown';
        const xref = err.response?.data?.xref ?? null;
        const message =
        err.response?.data?.data?.response ??
        err.response?.data?.data?.error_data ??
        err.response?.statusText ?? // fallback from Axios
        'Forbidden / Unauthorized';
        const code = err.response?.data?.data?.response_code ?? null;

        console.error('❌ API Error:', { status, xref, message, code });

        throw error;
    }
};

export const getBranches = async (data: any) => {
    try {
        console.log("✅ Fetch Branches data", data);
        const response = await api.post('/loan/branches', data);
        console.log("api", api);
        console.log("✅ Fetch Branches response", response);
        return response.data;
    } catch (error: any) {
        const err = error as AxiosError<ErrorData>;

        const status = err.response?.status ?? 'unknown';
        const xref = err.response?.data?.xref ?? null;
        const message =
        err.response?.data?.data?.response ??
        err.response?.data?.data?.error_data ??
        err.response?.statusText ?? // fallback from Axios
        'Forbidden / Unauthorized';
        const code = err.response?.data?.data?.response_code ?? null;

        console.error('❌ API Error:', { status, xref, message, code });

        throw error;
    }
};

export const savingsDeposit = async (data: any) => {
    try {
        const response = await api.post('/savings/deposit', data);
        return response.data;
    } catch (error: any) {
        console.error("Error depositing to Savings:", error.response?.data?.error_data);
        throw error;
    }
};

export const savingsWithdraw = async (data: any) => {
    try {
        const response = await api.post('/savings/withdraw', data);
        console.log("withdrawal response", JSON.stringify(response, null, 2));
        return response.data;
    } catch (error: any) {
        console.error("Error withdrawing from Savings:", error.response?.data?.error_data);
        throw error;
    }
};

export const savingsTransfer = async (data: any) => {
    try {
        const response = await api.post('/savings/transfer', data);
        return response.data;
    } catch (error: any) {
        console.error("Error transferring from Savings:", error.response?.data?.error_data);
        throw error;
    }
};
