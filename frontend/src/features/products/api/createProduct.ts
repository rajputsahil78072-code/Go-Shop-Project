
import { api } from "../../../app/api";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { convertToFormData } from "../../../utils/convertToFormData";

const createProduct = (
    product: Partial<IProduct> & { imagePath: string },
    token: string
): Promise<IProduct> => {
    const { imagePath, ...productData } = product;

    return api.post(
        "/products",
        convertToFormData(productData),
        {
            headers: {
                "Content-Type": "multipart/form-data",
                "Authorization": `Bearer ${token}`
            }
        }
    ).then(response => response.data);
};

export const useCreateProductMutation = (token: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (product: Partial<IProduct> & { imagePath: string }) =>
            createProduct(product, token),

        onSettled: () => {
            queryClient.invalidateQueries(["products", "all"]);
        }
    });
};
