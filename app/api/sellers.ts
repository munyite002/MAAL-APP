import api from '@/Utils/api';

export interface SellerInfo {
    id: number;
    business_name: string;
    rating: number;
    description: string;
    phone: string;
    email: string;
    address: string;
    logo_url: string;
    join_date: string;
    total_products: number;
}

export const getSellerInfo = async (sellerId: number) => {
    return api.get<SellerInfo>(`/mobile/ecommerce/sellers/${sellerId}`);
};
