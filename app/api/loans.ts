import api from "@/Utils/api";
import { AxiosError } from 'axios';
import { ErrorData } from './savings';

export const getLoanProducts = async (data: any) => {
    try {
        const response = await api.post('/loan/products', data);
        return response.data;
    } catch (error: any) {
        handleApiError(error);
    }
};

export const getLoans = async (data: any) => {
    try {
        const response = await api.post('/loan/list', data);
        return response.data;
    } catch (error: any) {
        handleApiError(error);
    }
};

export const applyLoan = async (data: any) => {
    try {
        const response = await api.post('/loan/apply', data);
        return response.data;
    } catch (error: any) {
        handleApiError(error);
    }
};

export const getLoanDetails = async (data: any) => {
    try {
        const response = await api.post('/loan/details', data);
        return response.data;
    } catch (error: any) {
        handleApiError(error);
    }
};

export const getLoanPayments = async (data: any) => {
    try {
        const response = await api.post('/loan/payments', data);
        return response.data;
    } catch (error: any) {
        handleApiError(error);
    }
};

export const repayLoan = async (data: any) => {
    try {
        const response = await api.post('/loan/repay', data);
        return response.data;
    } catch (error: any) {
        handleApiError(error);
    }
};

export const initiateUssdLoanRepayment = async (data: any) => {
    try {
        const response = await api.post('/ussd/payment/loan/repayment', data);
        return response.data;
    } catch (error: any) {
        handleApiError(error);
        throw error;
    }
};


const handleApiError = (error: any) => {
    const err = error as AxiosError<ErrorData>;
    const status = err.response?.status ?? 'unknown';
    const xref = err.response?.data?.xref ?? null;
    const message =
        err.response?.data?.data?.response ??
        err.response?.data?.data?.error_data ??
        err.response?.statusText ??
        'Forbidden / Unauthorized';
    const code = err.response?.data?.data?.response_code ?? null;

    console.error('❌ API Error:', { status, xref, message, code });
};
