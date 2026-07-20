import api from '@/Utils/api';

export interface OrderCreateRequest {
    customerId: number;
    shippingAddress: string;
    billingAddress: string;
    shippingCity: string;
    shippingCountry: string;
    shippingPhone: string;
    paymentMethod: string;
    shippingFee: string;
    taxAmount: string;
    notes?: string;
}

export interface OrderListItem {
    id: number;
    orderNumber: string;
    orderDate: string;
    status: string;
    totalAmount: number;
    itemCount: number;
}

export interface OrderDetails extends OrderListItem {
    data: any;
    shippingAddress: string;
    shippingCity: string;
    shippingCountry: string;
    paymentMethod: string;
    items: {
        productId: number;
        productName: string;
        quantity: number;
        price: number;
        subTotal: number;
        image_url: string;
    }[];
}

export const createOrder = async (data: OrderCreateRequest) => {
    const response = await api.post('/mobile/ecommerce/orders/create', data);
    console.log("✅ createOrder response", JSON.stringify(response, null, 2));
    return response;
};

export const getOrders = async (customerId: number, page = 0, size = 10) => {
    const response = await api.get(`/mobile/ecommerce/orders?customerId=${customerId}&page=${page}&size=${size}`);
    console.log("✅ getOrders response", JSON.stringify(response, null, 2));
    return response.data;
};

export const getOrderDetails = async (orderId: number) => {
    const response = await api.get<OrderDetails>(`/mobile/ecommerce/orders/${orderId}`);
    console.log("✅ getOrderDetails response", JSON.stringify(response, null, 2));
    return response.data;
};

export const searchOrders = async (query: string, page = 0, size = 20) => {
    return api.get(`/mobile/ecommerce/search?query=${query}&page=${page}&size=${size}`);
};