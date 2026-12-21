import Navbar from "../../../components/Elements/Navbar";
import { MdFavoriteBorder, MdFavorite } from "react-icons/md";
import { ProductQuantitySelectBox } from "../../../components/Form";
import { useParams, useNavigate } from "react-router-dom";
import { useGetSingleProductQuery } from "../api/getSingleProduct";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "../../../app/store";
import { addToCart } from "../../cart/cartSlice";
import { ChangeEvent, useEffect, useState } from "react";
import {
    removeFavorite,
    addFavorite,
    selectFavorites,
} from "../favoritesSlice";
import { FcCheckmark } from "react-icons/fc";
import { RxCross1 } from "react-icons/rx";
import { Spinner } from "../../../components/Elements/Spinner";
import { toast } from "react-toastify";
import { useStripeCheckout } from "../../checkout/hooks/useStripeCheckout";

const Product = () => {
    const { productId } = useParams();
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();
    const { checkout, isPending } = useStripeCheckout();

    const [productQuantity, setProductQuantity] = useState<number>(1);
    const [selectedSize, setSelectedSize] = useState("");
    const [selectedColor, setSelectedColor] = useState("");

    const favorites = useSelector(selectFavorites);
    const [isFavorite, setIsFavorite] = useState<boolean>(
        favorites.some(favorite => favorite.id === productId)
    );

    const {
        data: product,
        isSuccess,
        isLoading,
        isError,
    } = useGetSingleProductQuery(productId as string);

    const variants = product?.variants || [];
    const hasVariants = variants.length > 0;

    useEffect(() => {
        if (product) {
            const firstVariant = product.variants?.[0];

            setSelectedSize(firstVariant?.size || "");
            setSelectedColor(firstVariant?.color || "");
            setProductQuantity(1);
            setIsFavorite(
                favorites.some(favorite => favorite.id === product.id)
            );
        }
    }, [product?.id]);

    const selectedVariant = hasVariants
        ? variants.find(
            variant =>
                (variant.size || "") === selectedSize &&
                (variant.color || "") === selectedColor
        )
        : undefined;

    const availableStock = hasVariants
        ? selectedVariant?.stockQuantity || 0
        : product?.stockQuantity || 0;

    const availableSizes = Array.from(
        new Set(variants.map(variant => variant.size).filter(
            (size): size is string => Boolean(size)
        ))
    );

    const availableColors = Array.from(
        new Set(variants.map(variant => variant.color).filter(
            (color): color is string => Boolean(color)
        ))
    );

    useEffect(() => {
        setProductQuantity(1);
    }, [selectedVariant?.id, selectedSize, selectedColor]);

    if (isLoading) return <Spinner />;

    if (isError || !isSuccess || !product) {
        return (
            <div className="container">
                <Navbar />
                <h3 className="text-xl font-semibold mt-8">Product not found</h3>
                <button
                    className="mt-4 bg-primary text-white rounded-md px-6 py-3"
                    onClick={() => navigate("/products/shop")}
                >
                    Continue shopping
                </button>
            </div>
        );
    }

    const handleSizeChange = (size: string) => {
        const matchingVariant =
            variants.find(
                variant =>
                    (variant.size || "") === size &&
                    (variant.color || "") === selectedColor
            ) ||
            variants.find(variant => (variant.size || "") === size);

        setSelectedSize(size);
        setSelectedColor(matchingVariant?.color || "");
    };

    const handleColorChange = (color: string) => {
        const matchingVariant =
            variants.find(
                variant =>
                    (variant.color || "") === color &&
                    (variant.size || "") === selectedSize
            ) ||
            variants.find(variant => (variant.color || "") === color);

        setSelectedColor(color);
        setSelectedSize(matchingVariant?.size || "");
    };

    const validateSelection = () => {
        if (hasVariants && !selectedVariant) {
            toast.error("Please select an available size and color combination");
            return false;
        }

        if (availableStock < 1) {
            toast.error("Selected variant is out of stock");
            return false;
        }

        if (productQuantity > availableStock) {
            toast.error("Requested quantity is not available");
            return false;
        }

        return true;
    };

    const handleAddToCart = () => {
        if (!validateSelection()) return;

        dispatch(addToCart({
            product,
            quantity: productQuantity,
            variant: selectedVariant
        }));

        toast.success("Product added to the cart");
    };

    const handleBuyNow = () => {
        if (!validateSelection()) return;

        void checkout([{
            productId: product.id,
            quantity: productQuantity,
            ...(selectedVariant?.id
                ? { variantId: selectedVariant.id }
                : {})
        }]);
    };

    const handleFavoriteChange = () => {
        if (isFavorite) {
            dispatch(removeFavorite({ id: productId || "" }));
        } else {
            dispatch(addFavorite(product));
        }

        setIsFavorite(previous => !previous);
    };

    const handleQuantityChange = (event: ChangeEvent<HTMLSelectElement>) => {
        setProductQuantity(Number(event.target.value));
    };

    return (
        <div className="container min-h-screen">
            <Navbar />

            <div className="flex flex-col xs:flex-row gap-6 sm:gap-8">
                <img
                    className="w-full xs:w-1/2 h-[400px] sm:h-[500px] rounded-xl object-cover"
                    src={product.image as string}
                    alt={product.name}
                />

                <div className="flex-1">
                    <h3 className="font-semibold text-xl sm:text-3xl mb-2">
                        {product.name}
                    </h3>

                    <h4 className="font-bold text-xl sm:text-2xl mb-5">
                        ₹{product.price.toFixed(2)}
                    </h4>

                    <p className="text-secondary mb-6">
                        {product.description}
                    </p>

                    {hasVariants && (
                        <div className="space-y-5 mb-6">
                            {availableSizes.length > 0 && (
                                <div>
                                    <p className="font-semibold mb-2">
                                        Select Size
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {availableSizes.map(size => {
                                            const sizeAvailable = variants.some(
                                                variant =>
                                                    variant.size === size &&
                                                    (variant.color || "") === selectedColor &&
                                                    variant.stockQuantity > 0
                                            ) || variants.some(
                                                variant =>
                                                    variant.size === size &&
                                                    variant.stockQuantity > 0
                                            );

                                            return (
                                                <button
                                                    type="button"
                                                    key={size}
                                                    disabled={!sizeAvailable}
                                                    onClick={() => handleSizeChange(size)}
                                                    className={`min-w-12 px-4 py-2 rounded-lg border font-semibold transition ${
                                                        selectedSize === size
                                                            ? "bg-primary text-white border-primary"
                                                            : "bg-white border-gray-300 hover:border-primary"
                                                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                                                >
                                                    {size}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {availableColors.length > 0 && (
                                <div>
                                    <p className="font-semibold mb-2">
                                        Select Color
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {availableColors.map(color => {
                                            const colorAvailable = variants.some(
                                                variant =>
                                                    variant.color === color &&
                                                    (variant.size || "") === selectedSize &&
                                                    variant.stockQuantity > 0
                                            ) || variants.some(
                                                variant =>
                                                    variant.color === color &&
                                                    variant.stockQuantity > 0
                                            );

                                            return (
                                                <button
                                                    type="button"
                                                    key={color}
                                                    disabled={!colorAvailable}
                                                    onClick={() => handleColorChange(color)}
                                                    className={`px-4 py-2 rounded-lg border text-sm font-semibold transition ${
                                                        selectedColor === color
                                                            ? "bg-primary text-white border-primary"
                                                            : "bg-white border-gray-300 hover:border-primary"
                                                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                                                >
                                                    {color}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {selectedVariant && (
                                <p className="text-sm text-secondary">
                                    Selected: {selectedVariant.size || "Standard"}
                                    {selectedVariant.color ? ` / ${selectedVariant.color}` : ""}
                                </p>
                            )}

                            {hasVariants && !selectedVariant && (
                                <p className="text-sm text-red-600">
                                    This size and color combination is not available.
                                </p>
                            )}
                        </div>
                    )}

                    <div className="flex items-center gap-4 mb-7">
                        <ProductQuantitySelectBox
                            quantity={productQuantity}
                            handleQuantityChange={handleQuantityChange}
                            stockQuantity={availableStock}
                        />

                        <div className="text-secondary">
                            {availableStock > 0 ? (
                                <p className="flex items-center">
                                    <FcCheckmark className="mr-1 w-5 h-5" />
                                    In Stock ({availableStock} available)
                                </p>
                            ) : (
                                <p className="flex items-center">
                                    <RxCross1 className="mr-1 w-5 h-5 text-red-500" />
                                    Out of Stock
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            disabled={availableStock < 1 || (hasVariants && !selectedVariant)}
                            onClick={handleAddToCart}
                            className="text-white rounded-md transition hover:bg-opacity-90 font-semibold text-sm py-3 px-5 sm:px-8 bg-primary disabled:opacity-50"
                        >
                            Add to Cart
                        </button>

                        <button
                            disabled={availableStock < 1 || (hasVariants && !selectedVariant) || isPending}
                            onClick={handleBuyNow}
                            className="text-white rounded-md transition hover:bg-opacity-90 font-semibold text-sm py-3 px-5 sm:px-8 bg-orange-600 disabled:opacity-50"
                        >
                            {isPending ? "Connecting to Stripe..." : "Buy Now"}
                        </button>

                        <button
                            onClick={handleFavoriteChange}
                            aria-label="Toggle favorite"
                        >
                            {isFavorite ? (
                                <MdFavorite className="w-6 h-6 animate-fadeIn" />
                            ) : (
                                <MdFavoriteBorder className="w-6 h-6 animate-fadeIn" />
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Product;
