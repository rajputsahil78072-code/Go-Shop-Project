interface IOrderItem {
    productId?: string;
    variantId?: string | null;
    size?: string | null;
    color?: string | null;
    name?: string;
    price?: number;
    image?: string;
    quantity: number;

    // Backward compatibility with older orders
    product?: IProduct;
}

interface IOrder {
    id: number | string;
    amount: number;
    userId: string;
    items: IOrderItem[];
    user?: User;
    address: string;
    country: string;
    sessionId: string;
    createdAt: string;
}
