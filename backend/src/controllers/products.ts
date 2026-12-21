import stripe from "../config/stripe";
import { NextFunction, Request, Response } from "express";
import prisma from "../config/prisma-client";

interface ProductVariantInput {
    size?: string | null;
    color?: string | null;
    stockQuantity: number;
}

const parseVariants = (rawVariants: unknown): ProductVariantInput[] => {
    if (rawVariants === undefined || rawVariants === null || rawVariants === "") {
        return [];
    }

    let variants: unknown;

    try {
        variants = typeof rawVariants === "string"
            ? JSON.parse(rawVariants)
            : rawVariants;
    } catch {
        throw new Error("Invalid variants JSON");
    }

    if (!Array.isArray(variants)) {
        throw new Error("Variants must be an array");
    }

    const normalized: ProductVariantInput[] = variants.map((variant: any) => {
        const size = String(variant.size || "").trim();
        const color = String(variant.color || "").trim();
        const stockQuantity = Number(variant.stockQuantity);

        if (
            !Number.isSafeInteger(stockQuantity) ||
            stockQuantity < 0 ||
            (!size && !color)
        ) {
            throw new Error("Invalid product variant details");
        }

        return {
            size: size || null,
            color: color || null,
            stockQuantity
        };
    });

    const combinations = normalized.map(
        variant => `${variant.size || ""}__${variant.color || ""}`
    );

    if (new Set(combinations).size !== combinations.length) {
        throw new Error("Duplicate size and color combinations are not allowed");
    }

    return normalized;
};

const includeVariants = {
    variants: {
        orderBy: [
            { size: "asc" as const },
            { color: "asc" as const }
        ]
    }
};

export const getAllProducts = async (req: Request, res: Response) => {
    const products = await prisma.product.findMany({
        orderBy: { createdAt: "desc" },
        include: includeVariants
    });

    res.status(200).json(products);
};

export const getProductById = async (req: Request, res: Response) => {
    const product = await prisma.product.findUnique({
        where: { id: req.params.id },
        include: includeVariants
    });

    if (!product) {
        return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json(product);
};

export const searchForProducts = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        let { searchQuery } = req.body;

        if (typeof searchQuery !== "string") {
            return res.status(400).json({ message: "Invalid search query" });
        }

        if (searchQuery.length > 0 && !searchQuery.includes(" ")) {
            searchQuery = `${searchQuery}*`;
        }

        const products = await prisma.product.findMany({
            where: {
                name: { search: searchQuery },
                description: { search: searchQuery }
            },
            orderBy: {
                _relevance: {
                    fields: ["name"],
                    search: "database",
                    sort: "asc"
                }
            },
            include: includeVariants
        });

        res.status(200).json(products);
    } catch (error) {
        next({ message: "Unable to search for products", error });
    }
};

export const getProductsByCategory = async (
    req: Request,
    res: Response
) => {
    const products = await prisma.product.findMany({
        where: {
            categoryId: Number(req.params.id)
        },
        orderBy: { createdAt: "desc" },
        include: includeVariants
    });

    res.status(200).json(products);
};

export const createProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const name = String(req.body.name || "").trim();
        const description = String(req.body.description || "").trim();
        const price = Number(req.body.price);
        const stockQuantity = Number(req.body.stockQuantity);
        const category = String(req.body.category || "").trim();
        const image = req.image || "";
        const variants = parseVariants(req.body.variants);

        if (
            !name ||
            !description ||
            !category ||
            !Number.isFinite(price) ||
            price <= 0 ||
            !Number.isSafeInteger(stockQuantity) ||
            stockQuantity < 0
        ) {
            return res.status(400).json({ message: "Invalid product details" });
        }

        const stripeProduct = await stripe.products.create({
            name,
            description,
            default_price_data: {
                currency: "usd",
                unit_amount: Math.round(price * 100)
            },
            images: image ? [image] : []
        });

        const newProduct = await prisma.product.create({
            data: {
                id: stripeProduct.id,
                priceId: stripeProduct.default_price as string,
                name,
                description,
                price,
                stockQuantity,
                image,
                category: {
                    connectOrCreate: {
                        where: { name: category },
                        create: { name: category }
                    }
                },
                variants: {
                    create: variants
                }
            },
            include: includeVariants
        });

        res.status(201).json(newProduct);
    } catch (error) {
        next({ message: "Unable to create the product with given details", error });
    }
};

export const updateProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const foundProduct = await prisma.product.findUnique({
            where: { id: req.params.id }
        });

        if (!foundProduct) {
            return res.status(404).json({ message: "Product not found" });
        }

        const name = String(req.body.name || foundProduct.name).trim();
        const description = String(
            req.body.description || foundProduct.description
        ).trim();
        const price = req.body.price !== undefined
            ? Number(req.body.price)
            : foundProduct.price;
        const stockQuantity = req.body.stockQuantity !== undefined
            ? Number(req.body.stockQuantity)
            : foundProduct.stockQuantity;
        const category = String(req.body.category || "").trim();
        const image = req.image || foundProduct.image;
        const variants = req.body.variants !== undefined
            ? parseVariants(req.body.variants)
            : undefined;

        if (
            !name ||
            !description ||
            !Number.isFinite(price) ||
            price <= 0 ||
            !Number.isSafeInteger(stockQuantity) ||
            stockQuantity < 0
        ) {
            return res.status(400).json({ message: "Invalid product details" });
        }

        // Keep the existing Stripe product ID stable.
        await stripe.products.update(foundProduct.id, {
            name,
            description,
            images: image ? [image] : []
        });

        let priceId = foundProduct.priceId;

        if (price !== foundProduct.price) {
            const newStripePrice = await stripe.prices.create({
                product: foundProduct.id,
                currency: "usd",
                unit_amount: Math.round(price * 100)
            });

            await stripe.products.update(foundProduct.id, {
                default_price: newStripePrice.id
            });

            priceId = newStripePrice.id;
        }

        const updatedProduct = await prisma.$transaction(async (tx) => {
            await tx.product.update({
                where: { id: foundProduct.id },
                data: {
                    name,
                    description,
                    price,
                    priceId,
                    stockQuantity,
                    image,
                    ...(category
                        ? {
                            category: {
                                connectOrCreate: {
                                    where: { name: category },
                                    create: { name: category }
                                }
                            }
                        }
                        : {})
                }
            });

            if (variants !== undefined) {
                const existingVariants = await tx.productVariant.findMany({
                    where: { productId: foundProduct.id }
                });

                const existingByCombination = new Map(
                    existingVariants.map(variant => [
                        JSON.stringify([
                            variant.size ?? null,
                            variant.color ?? null
                        ]),
                        variant
                    ])
                );

                const retainedIds: string[] = [];

                for (const variant of variants) {
                    const combinationKey = JSON.stringify([
                        variant.size ?? null,
                        variant.color ?? null
                    ]);

                    const existingVariant =
                        existingByCombination.get(combinationKey);

                    if (existingVariant) {
                        await tx.productVariant.update({
                            where: { id: existingVariant.id },
                            data: {
                                stockQuantity: variant.stockQuantity
                            }
                        });

                        retainedIds.push(existingVariant.id);
                    } else {
                        const newVariant = await tx.productVariant.create({
                            data: {
                                productId: foundProduct.id,
                                size: variant.size,
                                color: variant.color,
                                stockQuantity: variant.stockQuantity
                            }
                        });

                        retainedIds.push(newVariant.id);
                    }
                }

                if (retainedIds.length > 0) {
                    await tx.productVariant.deleteMany({
                        where: {
                            productId: foundProduct.id,
                            id: { notIn: retainedIds }
                        }
                    });
                } else {
                    await tx.productVariant.deleteMany({
                        where: { productId: foundProduct.id }
                    });
                }
            }

            return tx.product.findUnique({
                where: { id: foundProduct.id },
                include: includeVariants
            });
        });

        res.status(200).json(updatedProduct);
    } catch (error) {
        next({ message: "Unable to update the product with given details", error });
    }
};

export const deleteProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const foundProduct = await prisma.product.findUnique({
            where: { id: req.params.id }
        });

        if (!foundProduct) {
            return res.status(404).json({ message: "Product not found" });
        }

        const deletedProduct = await prisma.product.delete({
            where: { id: req.params.id }
        });

        await prisma.category.deleteMany({
            where: {
                products: { none: {} }
            }
        });

        await stripe.products.update(foundProduct.id, {
            active: false
        });

        res.status(200).json(deletedProduct);
    } catch (error) {
        next({ message: "Unable to delete the product", error });
    }
};
