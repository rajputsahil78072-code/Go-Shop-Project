import { Request, Response } from "express";
import stripe from "../config/stripe";
import prisma from "../config/prisma-client";
import Stripe from "stripe";
import { Prisma } from "@prisma/client";
import { processOrderAddress } from "../utils/processOrderAddress";

export const webhook = async (req: Request, res: Response) => {
    const signature = req.headers["stripe-signature"];

    if (!signature || typeof signature !== "string") {
        return res.status(400).json({ message: "Missing Stripe signature" });
    }

    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            signature,
            process.env.ENDPOINT_SECRET || ""
        );
    } catch (error) {
        return res.status(400).json({ message: "Invalid webhook signature" });
    }

    if (event.type !== "checkout.session.completed") {
        return res.status(200).json({ received: true });
    }

    const session = event.data.object as Stripe.Checkout.Session;

    if (session.payment_status !== "paid") {
        return res.status(200).json({
            received: true,
            message: "Payment not completed"
        });
    }

    try {
        const existingOrder = await prisma.order.findUnique({
            where: { sessionId: session.id }
        });

        if (existingOrder) {
            return res.status(200).json({
                received: true,
                message: "Order already exists"
            });
        }

        const userId = session.metadata?.customerId;
        let cartItems: Array<{
            productId: string;
            quantity: number;
            variantId?: string;
        }>;

        try {
            cartItems = JSON.parse(session.metadata?.cartItems || "[]");
        } catch {
            return res.status(400).json({ message: "Invalid checkout metadata" });
        }

        if (!userId || !Array.isArray(cartItems) || cartItems.length === 0) {
            return res.status(400).json({ message: "Invalid checkout metadata" });
        }

        const user = await prisma.user.findUnique({
            where: { firebaseId: userId }
        });

        if (!user) {
            return res.status(400).json({ message: "Customer account not found" });
        }

        const shippingAddress =
            session.shipping_details?.address ||
            session.customer_details?.address ||
            null;

        if (!shippingAddress) {
            return res.status(400).json({ message: "Shipping address is missing" });
        }

        const order = await prisma.$transaction(async tx => {
            const orderItems = [];

            for (const item of cartItems) {
                if (
                    typeof item.productId !== "string" ||
                    !Number.isSafeInteger(item.quantity) ||
                    item.quantity < 1 ||
                    item.quantity > 20 ||
                    (item.variantId !== undefined &&
                        (typeof item.variantId !== "string" || !item.variantId))
                ) {
                    throw new Error("Invalid order item");
                }

                const product = await tx.product.findUnique({
                    where: { id: item.productId },
                    include: { variants: true }
                });

                if (!product) {
                    throw new Error(`Product ${item.productId} not found`);
                }

                let selectedSize: string | null = null;
                let selectedColor: string | null = null;
                let selectedVariantId: string | null = null;

                if (item.variantId) {
                    const variant = product.variants.find(
                        v => v.id === item.variantId
                    );

                    if (!variant) {
                        throw new Error(`Invalid variant for ${product.name}`);
                    }

                    const stockUpdate = await tx.productVariant.updateMany({
                        where: {
                            id: variant.id,
                            productId: product.id,
                            stockQuantity: { gte: item.quantity }
                        },
                        data: {
                            stockQuantity: { decrement: item.quantity }
                        }
                    });

                    if (stockUpdate.count !== 1) {
                        throw new Error(
                            `Insufficient stock for ${product.name} (${variant.size || ""} ${variant.color || ""})`
                        );
                    }

                    selectedSize = variant.size;
                    selectedColor = variant.color;
                    selectedVariantId = variant.id;
                } else {
                    if (product.variants.length > 0) {
                        throw new Error(
                            `Variant selection is required for ${product.name}`
                        );
                    }

                    const stockUpdate = await tx.product.updateMany({
                        where: {
                            id: product.id,
                            stockQuantity: { gte: item.quantity }
                        },
                        data: {
                            stockQuantity: { decrement: item.quantity }
                        }
                    });

                    if (stockUpdate.count !== 1) {
                        throw new Error(`Insufficient stock for ${product.name}`);
                    }
                }

                orderItems.push({
                    productId: product.id,
                    variantId: selectedVariantId,
                    size: selectedSize,
                    color: selectedColor,
                    name: product.name,
                    price: product.price,
                    image: product.image,
                    quantity: item.quantity
                });
            }

            return tx.order.create({
                data: {
                    amount: (session.amount_total || 0) / 100,
                    userId,
                    items: orderItems as Prisma.InputJsonValue,
                    country: shippingAddress.country || "",
                    address: processOrderAddress(
                        shippingAddress as Stripe.Address
                    ),
                    sessionId: session.id,
                    createdAt: new Date(session.created * 1000)
                }
            });
        });

        return res.status(200).json({
            received: true,
            orderId: order.id
        });
    } catch (error) {
        console.error("Stripe webhook processing failed:", error);
        return res.status(500).json({ message: "Order processing failed" });
    }
};
