import { useSelector, useDispatch } from "react-redux";
import { selectCartItems, addToCart, removeFromCart } from "../cartSlice";
import { ProductQuantitySelectBox } from "../../../components/Form";
import { Link } from "react-router-dom";
import { RxCross1 } from "react-icons/rx";
import { BsCartX } from "react-icons/bs";
import { AppDispatch } from "../../../app/store";
import { ChangeEvent } from "react";
import { FcCheckmark } from "react-icons/fc";

type Props = {
    context?: "cart" | "checkout";
};

const CartProductsList = ({ context = "cart" }: Props) => {
    const cartItems = useSelector(selectCartItems);

    const dispatch = useDispatch<AppDispatch>();

    if (cartItems.length === 0) {
        return (
            <div className="w-full bg-white rounded-xl border p-10 text-center">
                <BsCartX className="w-16 h-16 mx-auto text-gray-400" />
                <h4 className="font-semibold text-xl mt-4">Your cart is empty</h4>
                <p className="text-secondary mt-2">Add some products to start shopping.</p>
                <Link to="/products/shop" className="inline-block mt-5 bg-primary text-white px-6 py-3 rounded-lg">
                    Shop Now
                </Link>
            </div>
        );
    }

    return (
        <div className="flex flex-col space-y-5 w-full">
            {cartItems.map(({ product, quantity }) => (
                <div key={product.id} className="flex gap-4 sm:gap-6 bg-white rounded-xl border p-4">
                    <Link to="/" className="shrink-0 w-28 sm:w-40">
                        <img
                            className="w-full h-32 sm:h-40 rounded-lg object-cover"
                            src={product.image as string}
                            alt={product.name}
                        />
                    </Link>

                    <div className="flex flex-col flex-1 min-w-0">
                        <div className="flex justify-between gap-2">
                            <Link to="/" className="font-semibold text-base sm:text-lg hover:text-primary">
                                {product.name}
                            </Link>
                            {context === "cart" && (
                                <button
                                    onClick={() => dispatch(removeFromCart({ id: product.id }))}
                                    className="text-gray-500 hover:text-red-600"
                                    aria-label="Remove product"
                                >
                                    <RxCross1 />
                                </button>
                            )}
                        </div>

                        <p className="text-xl font-bold mt-2">₹{product.price}</p>

                        {context === "cart" && (
                            <div className="mt-3">
                                <ProductQuantitySelectBox
                                    quantity={quantity}
                                    handleQuantityChange={(event: ChangeEvent<HTMLSelectElement>) =>
                                        dispatch(addToCart({
                                            product,
                                            quantity: Number(event.target.value)
                                        }))
                                    }
                                    stockQuantity={product.stockQuantity}
                                />
                            </div>
                        )}

                        <div className="mt-auto pt-3 text-sm">
                            {product.stockQuantity > 0 ? (
                                <span className="flex items-center text-green-700">
                                    <FcCheckmark className="mr-1" /> In Stock
                                </span>
                            ) : (
                                <span className="text-red-600">Out of Stock</span>
                            )}
                        </div>
                    </div>

                    <div className="hidden sm:block text-right font-semibold whitespace-nowrap">
                        ₹{(product.price * quantity).toFixed(2)}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default CartProductsList;
