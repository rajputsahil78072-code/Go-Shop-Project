import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import PreviewImage from "../../../components/Elements/PreviewImage";
import { useState } from "react";

type Props = {
    product?: IProduct;
    categoryName?: string;
    onFormSubmit: (data: ProductFormType, preview: string) => void;
};

const fieldRequiredError = "This field is required.";

const productValidationSchema = yup.object().shape({
    name: yup.string().required(fieldRequiredError),
    description: yup.string().required(fieldRequiredError),
    price: yup.number().required(fieldRequiredError).positive(),
    stockQuantity: yup.number().required(fieldRequiredError).min(0).integer(),
    category: yup.string().required(fieldRequiredError),
    image: yup.mixed().required(fieldRequiredError)
});

type ProductBaseFormType = yup.InferType<typeof productValidationSchema>;

export type ProductFormType = ProductBaseFormType & {
    variants: IProductVariant[];
};

const ProductForm = (props: Props) => {
    const {
        register,
        handleSubmit,
        formState: { errors },
        control,
        setValue
    } = useForm<ProductBaseFormType>({
        resolver: yupResolver(productValidationSchema) as any,
        defaultValues: {
            category: props.categoryName,
            ...props.product
        }
    });

    const [preview, setPreview] = useState<
        string | ArrayBuffer | null | undefined
    >(props.product?.image as string);

    const [variants, setVariants] = useState<IProductVariant[]>(
        props.product?.variants?.map(variant => ({
            id: variant.id,
            size: variant.size || "",
            color: variant.color || "",
            stockQuantity: variant.stockQuantity
        })) || []
    );

    const [variantError, setVariantError] = useState("");

    const addVariant = () => {
        setVariantError("");
        setVariants(current => [
            ...current,
            {
                size: "",
                color: "",
                stockQuantity: 0
            }
        ]);
    };

    const updateVariant = (
        index: number,
        field: keyof IProductVariant,
        value: string | number
    ) => {
        setVariants(current =>
            current.map((variant, variantIndex) =>
                variantIndex === index
                    ? { ...variant, [field]: value }
                    : variant
            )
        );
        setVariantError("");
    };

    const removeVariant = (index: number) => {
        setVariants(current =>
            current.filter((_, variantIndex) => variantIndex !== index)
        );
        setVariantError("");
    };

    const onSubmit = (data: ProductBaseFormType) => {
        const normalizedVariants = variants.map(variant => ({
            id: variant.id,
            size: String(variant.size || "").trim() || null,
            color: String(variant.color || "").trim() || null,
            stockQuantity: Number(variant.stockQuantity)
        }));

        for (const variant of normalizedVariants) {
            if (
                (!variant.size && !variant.color) ||
                !Number.isSafeInteger(variant.stockQuantity) ||
                variant.stockQuantity < 0
            ) {
                setVariantError(
                    "Every variant needs a size or color and a valid stock quantity."
                );
                return;
            }
        }

        const combinations = normalizedVariants.map(
            variant => `${variant.size || ""}__${variant.color || ""}`
        );

        if (new Set(combinations).size !== combinations.length) {
            setVariantError("Duplicate size and color combinations are not allowed.");
            return;
        }

        props.onFormSubmit(
            {
                ...data,
                variants: normalizedVariants
            },
            preview as string
        );
    };

    return (
        <div className="w-full max-w-3xl">
            <form
                className="flex flex-col gap-4"
                onSubmit={handleSubmit(onSubmit)}
            >
                <PreviewImage
                    control={control}
                    setValue={setValue}
                    error={errors.image?.message}
                    preview={preview}
                    setPreview={setPreview}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col">
                        <label htmlFor="productName" className="text-dark text-sm font-medium">
                            Product Name
                        </label>
                        <input
                            {...register("name")}
                            type="text"
                            id="productName"
                            placeholder="Enter product name"
                            className="px-4 py-3 rounded-lg mt-1 border border-gray-200 focus:border-primary focus:outline-none"
                        />
                        {errors.name && (
                            <span className="text-red-500 text-xs mt-1">{errors.name.message}</span>
                        )}
                    </div>

                    <div className="flex flex-col">
                        <label htmlFor="productCategory" className="text-dark text-sm font-medium">
                            Category
                        </label>
                        <input
                            {...register("category")}
                            type="text"
                            id="productCategory"
                            placeholder="e.g. Clothing"
                            className="px-4 py-3 rounded-lg mt-1 border border-gray-200 focus:border-primary focus:outline-none"
                        />
                        {errors.category && (
                            <span className="text-red-500 text-xs mt-1">{errors.category.message}</span>
                        )}
                    </div>
                </div>

                <div className="flex flex-col">
                    <label htmlFor="productDescription" className="text-dark text-sm font-medium">
                        Description
                    </label>
                    <textarea
                        {...register("description")}
                        id="productDescription"
                        rows={3}
                        placeholder="Describe the product"
                        className="px-4 py-3 rounded-lg mt-1 border border-gray-200 focus:border-primary focus:outline-none"
                    />
                    {errors.description && (
                        <span className="text-red-500 text-xs mt-1">{errors.description.message}</span>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col">
                        <label htmlFor="productPrice" className="text-dark text-sm font-medium">
                            Price (₹)
                        </label>
                        <input
                            {...register("price")}
                            type="number"
                            min="0.01"
                            step="0.01"
                            id="productPrice"
                            placeholder="Enter price"
                            className="px-4 py-3 rounded-lg mt-1 border border-gray-200 focus:border-primary focus:outline-none"
                        />
                        {errors.price && (
                            <span className="text-red-500 text-xs mt-1">{errors.price.message}</span>
                        )}
                    </div>

                    <div className="flex flex-col">
                        <label htmlFor="productStockQuantity" className="text-dark text-sm font-medium">
                            General Stock (without variants)
                        </label>
                        <input
                            {...register("stockQuantity")}
                            type="number"
                            min="0"
                            id="productStockQuantity"
                            placeholder="Enter stock quantity"
                            className="px-4 py-3 rounded-lg mt-1 border border-gray-200 focus:border-primary focus:outline-none"
                        />
                        {errors.stockQuantity && (
                            <span className="text-red-500 text-xs mt-1">{errors.stockQuantity.message}</span>
                        )}
                    </div>
                </div>

                <div className="border border-gray-200 rounded-xl p-4 mt-2">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                        <div>
                            <h3 className="font-semibold text-gray-800">
                                Product Variants
                            </h3>
                            <p className="text-xs text-gray-500 mt-1">
                                Add separate stock for each size and color combination.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={addVariant}
                            className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover"
                        >
                            + Add Variant
                        </button>
                    </div>

                    {variants.length === 0 && (
                        <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500 mt-3">
                            No variants added. This product will use its general stock quantity.
                        </div>
                    )}

                    <div className="space-y-3 mt-3">
                        {variants.map((variant, index) => (
                            <div
                                key={variant.id || index}
                                className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_110px_auto] gap-2 items-end bg-gray-50 p-3 rounded-lg"
                            >
                                <div className="flex flex-col">
                                    <label className="text-xs font-medium text-gray-600 mb-1">
                                        Size
                                    </label>
                                    <input
                                        value={variant.size || ""}
                                        onChange={event =>
                                            updateVariant(index, "size", event.target.value)
                                        }
                                        placeholder="S, M, L, XL"
                                        className="w-full min-w-0 px-3 py-2 rounded-md border border-gray-200 focus:border-primary focus:outline-none"
                                    />
                                </div>

                                <div className="flex flex-col">
                                    <label className="text-xs font-medium text-gray-600 mb-1">
                                        Color
                                    </label>
                                    <input
                                        value={variant.color || ""}
                                        onChange={event =>
                                            updateVariant(index, "color", event.target.value)
                                        }
                                        placeholder="Black, White"
                                        className="w-full min-w-0 px-3 py-2 rounded-md border border-gray-200 focus:border-primary focus:outline-none"
                                    />
                                </div>

                                <div className="flex flex-col">
                                    <label className="text-xs font-medium text-gray-600 mb-1">
                                        Stock
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={variant.stockQuantity}
                                        onChange={event =>
                                            updateVariant(
                                                index,
                                                "stockQuantity",
                                                Number(event.target.value)
                                            )
                                        }
                                        className="w-full min-w-0 px-3 py-2 rounded-md border border-gray-200 focus:border-primary focus:outline-none"
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => removeVariant(index)}
                                    className="px-3 py-2 text-red-600 hover:bg-red-100 rounded-md text-sm"
                                    aria-label="Remove variant"
                                >
                                    Remove
                                </button>
                            </div>
                        ))}
                    </div>

                    {variantError && (
                        <p className="text-red-600 text-sm mt-3">{variantError}</p>
                    )}
                </div>

                <button
                    id="submitProductForm"
                    type="submit"
                    className="px-5 py-3 text-sm rounded-lg bg-primary text-white font-semibold mt-1 hover:bg-primary-hover transition-colors"
                >
                    {props.product ? "Save Product Changes" : "Add Product"}
                </button>
            </form>
        </div>
    );
};

export default ProductForm;
