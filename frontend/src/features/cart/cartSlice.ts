import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { RootState } from "../../app/store";

type CartItem = {
    product: IProduct;
    quantity: number;
    variant?: IProductVariant;
};

type State = { cartItems: CartItem[] };

const getVariantKey = (variant?: IProductVariant) => {
    if (!variant) return "legacy";
    if (variant.id) return variant.id;
    return `${variant.size || ""}-${variant.color || ""}`;
};

export const cartSlice = createSlice({
    name: "cart",
    initialState: { cartItems: [] } as State,
    reducers: {
        addToCart: (state, action: PayloadAction<CartItem>) => {
            const incomingKey = getVariantKey(action.payload.variant);

            const foundItem = state.cartItems.find(
                item =>
                    item.product.id === action.payload.product.id &&
                    getVariantKey(item.variant) === incomingKey
            );

            if (!foundItem) {
                state.cartItems.push(action.payload);
            } else {
                foundItem.quantity = action.payload.quantity;
                foundItem.product = action.payload.product;
                foundItem.variant = action.payload.variant;
            }
        },

        removeFromCart: (
            state,
            action: PayloadAction<{ id: string; variantId?: string }>
        ) => {
            state.cartItems = state.cartItems.filter(item => {
                if (item.product.id !== action.payload.id) return true;

                if (action.payload.variantId) {
                    return item.variant?.id !== action.payload.variantId;
                }

                return false;
            });
        },

        updateCart: (
            state,
            action: PayloadAction<{ oldProdId: string; updatedProduct: IProduct }>
        ) => {
            state.cartItems = state.cartItems.map(item => {
                if (item.product.id !== action.payload.oldProdId) return item;

                const updatedProduct = action.payload.updatedProduct;
                const updatedVariant = item.variant?.id
                    ? updatedProduct.variants?.find(
                        variant => variant.id === item.variant?.id
                    )
                    : item.variant;

                return {
                    ...item,
                    product: { ...updatedProduct },
                    variant: updatedVariant || item.variant
                };
            });
        },

        clearCart: state => {
            state.cartItems = [];
        }
    }
});

export const selectCartItems = (state: RootState) => state.cart.cartItems;
export const { addToCart, removeFromCart, updateCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
