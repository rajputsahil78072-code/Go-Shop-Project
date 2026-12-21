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
            {cartItems.map(({ product, quantity, variant }) => {
                const availableStock = variant?.stockQuantity ?? product.stockQuantity;
                const variantKey = variant?.id || `${variant?.size || ""}-${variant?.color || ""}`;
                const itemKey = `${product.id}-${variantKey}`;

                return (
                    <div key={itemKey} className="flex gap-4 sm:gap-6 bg-white rounded-xl border p-4">
                        <Link to={`/products/${product.id}`} className="shrink-0 w-28 sm:w-40">
                            <img
                                className="w-full h-32 sm:h-40 rounded-lg object-cover"
                                src={product.image as string}
                                alt={product.name}
                            />
                        </Link>

                        <div className="flex flex-col flex-1 min-w-0">
                            <div className="flex justify-between gap-2">
                                <Link to={`/products/${product.id}`} className="font-semibold text-base sm:text-lg hover:text-primary">
                                    {product.name}
                                </Link>

                                {context === "cart" && (
                                    <button
                                        onClick={() => dispatch(removeFromCart({
                                            id: product.id,
                                            variantId: variant?.id
                                        }))}
                                        className="text-gray-500 hover:text-red-600"
                                        aria-label="Remove item"
                                    >
                                        <RxCross1 />
                                    </button>
                                )}
                            </div>

                            <p className="text-xl font-bold mt-2">₹{product.price.toFixed(2)}</p>

                            {(variant?.size || variant?.color) && (
                                <div className="flex flex-wrap gap-2 mt-2 text-sm">
                                    {variant.size && (
                                        <span className="bg-gray-100 rounded-md px-2 py-1">
                                            Size: <strong>{variant.size}</strong>
                                        </span>
                                    )}
                                    {variant.color && (
                                        <span className="bg-gray-100 rounded-md px-2 py-1">
                                            Color: <strong>{variant.color}</strong>
                                        </span>
                                    )}
                                </div>
                            )}

                            {context === "cart" && (
                                <div className="mt-3">
                                    <ProductQuantitySelectBox
                                        quantity={quantity}
                                        handleQuantityChange={(event: ChangeEvent<HTMLSelectElement>) =>
                                            dispatch(addToCart({
                                                product,
                                                variant,
                                                quantity: Number(event.target.value)
                                            }))
                                        }
                                        stockQuantity={availableStock}
                                    />
                                </div>
                            )}

                            <div className="mt-auto pt-3 text-sm">
                                {availableStock > 0 ? (
                                    <span className="flex items-center text-green-700">
                                        <FcCheckmark className="mr-1" /> In Stock
                                    </span>
                                ) : (
                                    <span className="text-red-600">Out of Stock</span>
                                )}
                                <span className="text-secondary ml-2">
                                    ({availableStock} available)
                                </span>
                            </div>
                        </div>

                        <div className="hidden sm:block text-right font-semibold whitespace-nowrap">
                            ₹{(product.price * quantity).toFixed(2)}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default CartProductsList;
