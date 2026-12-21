interface IProductVariant {
    id?: string;
    size: string | null;
    color: string | null;
    stockQuantity: number;
}

interface IProduct {
    id: string;
    priceId: string;
    name: string;
    description: string;
    price: number;
    stockQuantity: number;
    image: string | Blob;
    categoryId: number;
    createdAt: Date;
    variants?: IProductVariant[];
}
