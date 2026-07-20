import api from '@/Utils/api';

export interface CartItem {
    item_id: number;
    product_id: number;
    product_name: string;
    product_code: string;
    image_url: string;
    unit_price: number;
    quantity: number;
    total_price: number;
    max_quantity: number;
    stock_quantity: number;
}

export interface CartData {
    cart_id: number;
    customer_id: number;
    items: CartItem[];
    total_price: number;
    final_price: number;
    total_discount: number;
    total_items: number;
}

export interface CartResponse {
    response_code: string;
    response: string;
    message: string;
    data: CartData;
}

export const getCart = async (customerId: number) => {
    const response = await api.get<CartResponse>(`/mobile/ecommerce/cart?customerId=${customerId}`);
    console.log("✅ getCart response", JSON.stringify(response, null, 2));
    return response;
};

export const addToCart = async (data: { customerId: number; productId: number; quantity: number }) => {
    const response = await api.post('/mobile/ecommerce/cart/add', data);
    console.log("✅ addToCart response", response.data);
    return response.data;
};

export const updateCartItem = async (data: { customerId: number; productId: number; quantity: number }) => {
    const response = await api.put('/mobile/ecommerce/cart/update', data);
    console.log("✅ updateCartItem response", response);
    return response;
};

export const clearCart = async (customerId: number) => {
    const response = await api.delete(`/mobile/ecommerce/cart/clear?customerId=${customerId}`);
    console.log("✅ clearCart response",  JSON.stringify(response, null, 2));
    return response;
};
