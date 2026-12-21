import Navbar from "../../../components/Elements/Navbar";
import { useSelector } from "react-redux";
import { selectCartItems } from "../cartSlice";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import CheckoutTotalPrice from "../components/CheckoutTotalPrice";
import CartProductsList from "../components/CartProductsList";
import { useStripeCheckout } from "../../checkout/hooks/useStripeCheckout";

const Cart = () => {
    const cartItems = useSelector(selectCartItems);
    const { checkout, isPending } = useStripeCheckout();

    const cartTotalPrice = useMemo(
        () =>
            Number(
                cartItems.reduce(
                    (total, item) => total + item.quantity * item.product.price,
                    0
                ).toFixed(2)
            ),
        [cartItems]
    );

    const handleCheckout = () => {
        const checkoutItems = cartItems.map(item => ({
            productId: item.product.id,
            quantity: item.quantity,
            ...(item.variant?.id
                ? { variantId: item.variant.id }
                : {})
        }));

        void checkout(checkoutItems);
    };

    return (
        <div className="container min-h-screen">
            <Navbar />

            <div className="flex justify-between items-center mb-7">
                <div>
                    <h3 className="font-bold text-2xl sm:text-3xl">
                        My Shopping Cart
                    </h3>
                    <p className="text-secondary mt-1">
                        {cartItems.length} different product(s)
                    </p>
                </div>

                <Link
                    to="/products/shop"
                    className="text-primary font-medium hover:underline"
                >
                    Continue Shopping
                </Link>
            </div>

            <div className="flex flex-col lg:flex-row items-start gap-6">
                <div className="w-full lg:flex-1">
                    <CartProductsList context="cart" />
                </div>

                {cartItems.length > 0 && (
                    <div className="w-full lg:w-[360px] lg:sticky lg:top-5">
                        <CheckoutTotalPrice amount={cartTotalPrice}>
                            <button
                                onClick={handleCheckout}
                                disabled={isPending}
                                className="mt-5 text-white rounded-lg w-full py-3.5 font-semibold bg-primary hover:opacity-90 transition disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {isPending
                                    ? "Connecting to Stripe..."
                                    : "Proceed to Secure Checkout →"}
                            </button>

                            <p className="text-xs text-secondary text-center mt-3">
                                Secure payment powered by Stripe
                            </p>
                        </CheckoutTotalPrice>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Cart;
