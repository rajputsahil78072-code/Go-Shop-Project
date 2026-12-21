import { useAuth } from "../../../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { useCreateCheckoutSessionMutation } from "../api/createCheckoutSession";
import { getStripe } from "../../../utils/getStripe";

interface CheckoutItem {
    productId: string;
    quantity: number;
    variantId?: string;
}

export const useStripeCheckout = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const mutation = useCreateCheckoutSessionMutation(token);

    const checkout = async (cartItems: CheckoutItem[]) => {
        if (!token) {
            toast.info("Please login before checkout");
            navigate("/auth/login", {
                state: { from: location }
            });
            return;
        }

        if (!cartItems.length) {
            toast.error("Your cart is empty");
            return;
        }

        try {
            const { sessionId } = await mutation.mutateAsync({ cartItems });

            const stripe = await getStripe();

            if (!stripe) {
                throw new Error("Stripe could not be initialized. Check your publishable key.");
            }

            const result = await stripe.redirectToCheckout({ sessionId });

            if (result.error) {
                throw new Error(result.error.message);
            }
        } catch (error) {
            console.error("Stripe checkout error:", error);

            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to start checkout. Please try again."
            );
        }
    };

    return {
        checkout,
        isPending: mutation.isLoading
    };
};
