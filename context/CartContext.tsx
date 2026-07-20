import { addToCart, clearCart as apiClearCart, CartItem, getCart, updateCartItem } from '@/app/api/cart';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import Toast from 'react-native-toast-message';
import { useGlobalContext } from './GlobalProvider';

interface CartContextType {
    cart: CartItem[];
    total: number;
    count: number;
    loading: boolean;
    addItem: (productId: number, quantity: number, productName: string) => Promise<void>;
    updateQuantity: (productId: number, quantity: number) => Promise<void>;
    removeItem: (productId: number) => Promise<void>;
    clearCart: () => Promise<void>;
    refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useGlobalContext();
    const [cart, setCart] = useState<CartItem[]>([]);
    const [total, setTotal] = useState(0);
    const [count, setCount] = useState(0);
    const [loading, setLoading] = useState(false);

    const customerId = user?.customerId ? Number(user.customerId) : null;

    const refreshCart = useCallback(async () => {
        if (!customerId) {
            setCart([]);
            setTotal(0);
            setCount(0);
            return;
        }

        try {
            setLoading(true);
            const response = await getCart(customerId);
            console.log("✅ getCart response", JSON.stringify(response, null, 2));
            const cartData = response.data?.data;
            if (cartData) {
                setCart(cartData.items || []);
                setTotal(cartData.total_price || 0);
                setCount(cartData.total_items || 0);
            }
        } catch (error) {
            console.error('Error fetching cart:', error);
        } finally {
            setLoading(false);
        }
    }, [customerId]);

    useEffect(() => {
        refreshCart();
    }, [refreshCart]);

    const addItem = async (productId: number, quantity: number, productName: string) => {
        if (!customerId) {
            Alert.alert('Login Required', 'Please login to add items to your cart.');
            return;
        }

        console.log("productID", productId)
        // find existing cart item
        const existingItem = cart.find(i => i.product_id === productId);

        if (existingItem) {
            const newQuantity = existingItem.quantity + quantity;

            const validation = validateQuantity(existingItem, newQuantity);

            if (!validation.valid) {
                Alert.alert("Stock limit", validation.message);
                return;
            }
        }

        console.log("existing item", existingItem)

        try {
            setLoading(true);
            await addToCart({ customerId, productId, quantity });
            Toast.show({
                type: 'success',
                text1: 'Added to Cart',
                text2: `${existingItem?.product_name || productName} has been added to your cart.`,
                position: 'bottom',
                bottomOffset: 120
            });
            await refreshCart();
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to add item to cart');
        } finally {
            setLoading(false);
        }
    };

    const validateQuantity = (item: CartItem, newQuantity: number) => {
        if (newQuantity < 1) {
            return { valid: false, message: "Quantity must be at least 1" };
        }

        if (newQuantity > item.stock_quantity) {
            return {
                valid: false,
                message: `Only ${item.stock_quantity} item(s) available`
            };
        }

        return { valid: true };
    };

    const updateQuantity = async (productId: number, quantity: number) => {
        if (!customerId) return;

        const item = cart.find(i => i.product_id === productId);
        if (!item) return;

        const validation = validateQuantity(item, quantity);

        if (!validation.valid) {
            Alert.alert("Stock limit", validation.message);
            return;
        }

        try {
            setLoading(true);
            await updateCartItem({ customerId, productId, quantity });
            await refreshCart();
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to update quantity');
        } finally {
            setLoading(false);
        }
    };

    const removeItem = async (productId: number) => {
        if (!customerId) return;

        try {
            setLoading(true);
            await updateCartItem({ customerId, productId, quantity: 0 });
            await refreshCart();
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to remove item');
        } finally {
            setLoading(false);
        }
    };

    const clearCart = async () => {
        if (!customerId) return;

        try {
            setLoading(true);
            await apiClearCart(customerId);
            await refreshCart();
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to clear cart');
        } finally {
            setLoading(false);
        }
    };

    return (
        <CartContext.Provider
            value={{
                cart,
                total,
                count,
                loading,
                addItem,
                updateQuantity,
                removeItem,
                clearCart,
                refreshCart
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (context === undefined) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};
