export const convertToFormData = (
    data: Partial<IProduct> | Partial<IUser>
) => {
    const formData = new FormData();

    for (const [key, value] of Object.entries(data)) {
        if (value === undefined || value === null) {
            continue;
        }

        if (value instanceof Blob) {
            formData.append(key, value);
        } else if (typeof value === "object") {
            formData.append(key, JSON.stringify(value));
        } else {
            formData.append(key, String(value));
        }
    }

    return formData;
};
