import { Route, Routes } from "react-router-dom";
import CheckoutSuccess from "./CheckoutSuccess";
import DemoCheckout from "./DemoCheckout";

export const CheckoutRoutes = () => {
    return (
        <Routes>
            <Route path="demo" element={<DemoCheckout />} />
            <Route path="success" element={<CheckoutSuccess />} />
        </Routes>
    );
};
