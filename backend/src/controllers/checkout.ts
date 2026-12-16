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
            quantity: Number(item.quantity)
        }));

        for (const item of normalizedItems) {
            if (
                !item.productId ||
                !Number.isSafeInteger(item.quantity) ||
                item.quantity < 1 ||
                item.quantity > 20
            ) {
                return res.status(400).json({ message: "Invalid cart item" });
            }
        }

        const productIds = normalizedItems.map((item) => item.productId);

        if (new Set(productIds).size !== productIds.length) {
            return res.status(400).json({ message: "Duplicate cart products are not allowed" });
        }

        const products = await prisma.product.findMany({
            where: { id: { in: productIds } }
        });

        if (products.length !== normalizedItems.length) {
            return res.status(400).json({ message: "One or more products are unavailable" });
        }

        const lineItems = normalizedItems.map((item) => {
            const product = products.find((p) => p.id === item.productId);

            if (!product || product.stockQuantity < item.quantity) {
                throw new Error(`Insufficient stock for product ${item.productId}`);
            }

            const unitAmount = Math.round(product.price * 100);

            if (!Number.isSafeInteger(unitAmount) || unitAmount < 1) {
                throw new Error(`Invalid price for product ${item.productId}`);
            }

            return {
                quantity: item.quantity,
                price_data: {
                    currency: "inr",
                    unit_amount: unitAmount,
                    product_data: {
                        name: product.name
                    }
                }
            };
        });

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
                cartItems: JSON.stringify(normalizedItems)
            }
        });

        res.status(201).json({ sessionId: session.id });
    } catch (error) {
        next({ message: "Unable to create the checkout session", error });
    }
};
