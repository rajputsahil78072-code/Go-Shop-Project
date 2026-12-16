import { useMutation } from "@tanstack/react-query";
import { api } from "../../../app/api";

interface CheckoutCartItem {
    productId: string;
    quantity: number;
}

interface CheckoutSessionRequest {
    cartItems: CheckoutCartItem[];
}

const createCheckoutSession = (
    sessionData: CheckoutSessionRequest,
    token: string
): Promise<{ sessionId: string }> => {
    return api.post("/checkout/create-session", sessionData, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    }).then(response => response.data);
};

export const useCreateCheckoutSessionMutation = (token: string) => {
    return useMutation({
        mutationFn: (sessionData: CheckoutSessionRequest) =>
            createCheckoutSession(sessionData, token)
    });
};
