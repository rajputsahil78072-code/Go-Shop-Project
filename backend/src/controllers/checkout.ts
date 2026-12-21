import stripe from "../config/stripe";
import prisma from "../config/prisma-client";
import { NextFunction, Request, Response } from "express";

export const getCheckoutSession = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const session = await stripe.checkout.sessions.retrieve(req.params.id);

        if (session.metadata?.customerId !== req.uid) {
            return res.status(403).json({ message: "Unauthorized checkout session" });
        }

        res.status(200).json(session);
    } catch (error) {
        next({ message: "Unable to retrieve the checkout session", error });
    }
};

export const getCheckoutItems = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const session = await stripe.checkout.sessions.retrieve(req.params.id);

        if (session.metadata?.customerId !== req.uid) {
            return res.status(403).json({ message: "Unauthorized checkout session" });
        }

        const items = JSON.parse(session.metadata?.cartItems || "[]");
        res.status(200).json(items);
    } catch (error) {
        next({ message: "Unable to retrieve the checkout items", error });
    }
};

export const createCheckoutSession = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const cartItems = req.body.cartItems;

        if (!Array.isArray(cartItems) || cartItems.length === 0) {
            return res.status(400).json({ message: "Cart is empty" });
        }

        if (cartItems.length > 20) {
            return res.status(400).json({ message: "Too many products in cart" });
        }

        const normalizedItems = cartItems.map((item: any) => ({
            productId: String(item.productId || ""),
            quantity: Number(item.quantity),
            ...(item.variantId ? { variantId: String(item.variantId) } : {})
        }));

        for (const item of normalizedItems) {
            if (
                !item.productId ||
                !Number.isSafeInteger(item.quantity) ||
                item.quantity < 1 ||
                item.quantity > 20 ||
                (item.variantId !== undefined && !item.variantId)
            ) {
                return res.status(400).json({ message: "Invalid cart item" });
            }
        }

        const itemKeys = normalizedItems.map(
            item => `${item.productId}:${item.variantId || "legacy"}`
        );

        if (new Set(itemKeys).size !== itemKeys.length) {
            return res.status(400).json({
                message: "Duplicate product variants are not allowed"
            });
        }

        const productIds = [...new Set(normalizedItems.map(item => item.productId))];

        const products = await prisma.product.findMany({
            where: { id: { in: productIds } },
            include: { variants: true }
        });

        if (products.length !== productIds.length) {
            return res.status(400).json({
                message: "One or more products are unavailable"
            });
        }

        const lineItems = [];

        for (const item of normalizedItems) {
            const product = products.find(p => p.id === item.productId);

            if (!product) {
                return res.status(400).json({ message: "Product is unavailable" });
            }

            let productName = product.name;

            if (item.variantId) {
                const variant = product.variants.find(
                    v => v.id === item.variantId
                );

                if (!variant) {
                    return res.status(400).json({
                        message: `Selected variant is invalid for ${product.name}`
                    });
                }

                if (variant.stockQuantity < item.quantity) {
                    return res.status(400).json({
                        message: `Insufficient stock for ${product.name}`
                    });
                }

                const options = [
                    variant.size ? `Size: ${variant.size}` : "",
                    variant.color ? `Color: ${variant.color}` : ""
                ].filter(Boolean).join(", ");

                if (options) productName += ` (${options})`;
            } else {
                if (product.variants.length > 0) {
                    return res.status(400).json({
                        message: `Please select a variant for ${product.name}`
                    });
                }

                if (product.stockQuantity < item.quantity) {
                    return res.status(400).json({
                        message: `Insufficient stock for ${product.name}`
                    });
                }
            }

            const unitAmount = Math.round(product.price * 100);

            if (!Number.isSafeInteger(unitAmount) || unitAmount < 1) {
                return res.status(400).json({
                    message: `Invalid price for ${product.name}`
                });
            }

            lineItems.push({
                quantity: item.quantity,
                price_data: {
                    currency: "inr",
                    unit_amount: unitAmount,
                    product_data: {
                        name: productName
                    }
                }
            });
        }

        const cartMetadata = JSON.stringify(normalizedItems);

        // Stripe allows a maximum of 500 characters per metadata value.
        if (cartMetadata.length > 500) {
            return res.status(400).json({
                message: "Cart details are too large for checkout. Please reduce the number of cart items."
            });
        }

        const session = await stripe.checkout.sessions.create({
            mode: "payment",
            payment_method_types: ["card"],
            line_items: lineItems,
            billing_address_collection: "required",
            shipping_address_collection: {
                allowed_countries: ["IN"]
            },
            success_url:
                `${process.env.FRONTEND_URL || "http://localhost:5173"}/checkout/success?id={CHECKOUT_SESSION_ID}`,
            cancel_url:
                `${process.env.FRONTEND_URL || "http://localhost:5173"}/cart?payment=cancelled`,
            metadata: {
                customerId: req.uid || "",
                cartItems: cartMetadata
            }
        });

        res.status(201).json({ sessionId: session.id });
    } catch (error) {
        next({ message: "Unable to create the checkout session", error });
    }
};
