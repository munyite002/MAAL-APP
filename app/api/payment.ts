import api from '@/Utils/api';

// USSD Payment Endpoints
export const ussdSavingsDeposit = async (data: any) => {
    try {
        const response = await api.post('/ussd/payment/savings/deposit', data);
        return response.data;
    } catch (error: any) {
        console.error("Error USSD Savings Deposit:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const ussdLoanRepayment = async (data: any) => {
    try {
        const response = await api.post('/ussd/payment/loan/repayment', data);
        return response.data;
    } catch (error: any) {
        console.error("Error USSD Loan Repayment:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const getUssdPaymentStatus = async (phone: string, ref: string) => {
    try {
        const response = await api.get(`/ussd/payment/status/${phone}/${ref}`);
        return response.data;
    } catch (error: any) {
        console.error("Error checking USSD payment status:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

// Webhook Endpoints
export const webhookFulfillment = async (data: any) => {
    try {
        const response = await api.post('/webhook/payment/fulfillment', data);
        return response.data;
    } catch (error: any) {
        console.error("Error Webhook Fulfillment:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const simulateWebhook = async (data: any) => {
    try {
        const response = await api.post('/webhook/payment/simulate-webhook', data);
        return response.data;
    } catch (error: any) {
        console.error("Error Simulating Webhook:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const getWebhookPaymentStatus = async (ref: string) => {
    try {
        const response = await api.get(`/webhook/payment/status/${ref}`);
        return response.data;
    } catch (error: any) {
        console.error("Error checking Webhook payment status:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const getPendingPayments = async (phone: string) => {
    try {
        const response = await api.get(`/webhook/payment/pending/${phone}`);
        return response.data;
    } catch (error: any) {
        console.error("Error fetching Pending Payments:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const manualConfirmPayment = async (data: any) => {
    try {
        const response = await api.post('/webhook/payment/manual-confirm', data);
        return response.data;
    } catch (error: any) {
        console.error("Error Manual Confirm Payment:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const webhookHealthCheck = async () => {
    try {
        const response = await api.get('/webhook/health');
        return response.data;
    } catch (error: any) {
        console.error("Error Webhook Health Check:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const webhookLogin = async (data: any) => {
    try {
        const response = await api.post('/webhook/login', data);
        return response.data;
    } catch (error: any) {
        console.error("Error Webhook Login:", error.response?.data?.error_data || error.message);
        throw error;
    }
};
