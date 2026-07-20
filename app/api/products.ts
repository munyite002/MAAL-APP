import api from '@/Utils/api';


export type ProductQuery = {
  categoryId?: number | string; // Can be a single ID or comma-separated
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  size?: number;
  search?: string;
  isFeatured?: boolean;
};

export type Category = {
    id: number;
    name: string;
    description: string;
    image_url?: string;
    product_count: number;
    display_order: number;
    is_active: boolean;
};

export const getProducts = async (params: ProductQuery = {}) => {
    try {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== "") {
                query.append(key, String(value));
            }
        });

        const response = await api.get(`/mobile/ecommerce/products?${query.toString()}`);
        return response.data;
    } catch (error: any) {
        console.error("Error fetching Products:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const getFeaturedProducts = async (page = 0, size = 10) => {
    try {
        const response = await api.get(`/mobile/ecommerce/products/featured?page=${page}&size=${size}`);
        return response.data;
    } catch (error: any) {
        console.error("Error fetching Featured Products:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const getProductDetails = async (productId: number) => {
    try {
        const response = await api.get(`/mobile/ecommerce/products/${productId}`);
        return response.data;
    } catch (error: any) {
        console.error("Error fetching Product Details:", error.response?.data?.error_data || error.message);
        throw error;
    }
};

export const getCategories = async () => {
    try {
        const response = await api.get(`/mobile/ecommerce/categories/tree`);
        return response.data;
    } catch (error: any) {
        console.error("Error fetching Categories:", error.response?.data?.error_data || error.message);
        throw error;
    }
};
