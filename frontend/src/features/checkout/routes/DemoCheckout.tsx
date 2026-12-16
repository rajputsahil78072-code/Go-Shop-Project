import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Navbar from "../../../components/Elements/Navbar";
import { selectCartItems, clearCart } from "../../cart/cartSlice";
import CartProductsList from "../../cart/components/CartProductsList";
import { AppDispatch } from "../../../app/store";
import { FaCheckCircle, FaShieldAlt } from "react-icons/fa";

type PaymentMethod = "upi" | "qr" | "card" | "netbanking" | "wallet";

const DemoCheckout = () => {
    const cartItems = useSelector(selectCartItems);
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();

    const [step, setStep] = useState<"address" | "payment" | "success">("address");
    const [method, setMethod] = useState<PaymentMethod>("upi");
    const [processing, setProcessing] = useState(false);
    const [orderId, setOrderId] = useState("");
    const [paidAmount, setPaidAmount] = useState(0);
    const [address, setAddress] = useState({
        name: "",
        phone: "",
        house: "",
        city: "",
        state: "",
        pincode: ""
    });
    const [upiId, setUpiId] = useState("");
    const [cardNumber, setCardNumber] = useState("");
    const [expiry, setExpiry] = useState("");
    const [cvv, setCvv] = useState("");
    const [bank, setBank] = useState("");

    const subtotal = cartItems.reduce(
        (total, item) => total + item.product.price * item.quantity, 0
    );
    const shipping = subtotal >= 500 ? 0 : 40;
    const total = subtotal + shipping;

    const updateAddress = (e: ChangeEvent<HTMLInputElement>) => {
        setAddress({ ...address, [e.target.name]: e.target.value });
    };

    const placeDemoOrder = (e: FormEvent) => {
        e.preventDefault();
        if (!cartItems.length || processing) return;

        setProcessing(true);
        setPaidAmount(total);

        // Demo only: no payment gateway, bank request or real transaction.
        const newOrderId = "GS" + Date.now().toString().slice(-9);
        setOrderId(newOrderId);

        window.setTimeout(() => {
            dispatch(clearCart());
            setProcessing(false);
            setStep("success");
        }, 1200);
    };

    if (step === "success") {
        return (
            <div className="container min-h-screen">
                <Navbar />
                <div className="max-w-xl mx-auto bg-white border rounded-2xl shadow-sm p-8 sm:p-12 text-center mt-10">
                    <FaCheckCircle className="text-green-500 text-6xl mx-auto mb-5" />
                    <h1 className="text-3xl font-bold">Order Placed Successfully!</h1>
                    <p className="text-secondary mt-3">
                        Your GoShop demo order has been confirmed.
                    </p>
                    <div className="bg-green-50 rounded-xl p-5 my-7 text-left">
                        <p className="text-sm text-secondary">Demo Order ID</p>
                        <p className="font-bold text-xl mt-1">{orderId}</p>
                        <div className="border-t border-green-200 my-4" />
                        <div className="flex justify-between">
                            <span>Payment Status</span>
                            <span className="text-green-700 font-semibold">Demo Successful</span>
                        </div>
                        <div className="flex justify-between mt-3">
                            <span>Payment Method</span>
                            <span className="font-semibold uppercase">{method}</span>
                        </div>
                        <div className="flex justify-between mt-3">
                            <span>Order Total</span>
                            <span className="font-bold">₹{paidAmount.toFixed(2)}</span>
                        </div>
                    </div>
                    <p className="text-xs text-secondary mb-6">
                        This was a simulated transaction. No money was transferred.
                    </p>
                    <button
                        onClick={() => navigate("/products/shop")}
                        className="bg-primary text-white px-8 py-3 rounded-lg font-semibold"
                    >
                        Continue Shopping
                    </button>
                </div>
            </div>
        );
    }

    if (!cartItems.length) {
        return (
            <div className="container min-h-screen">
                <Navbar />
                <div className="bg-white border rounded-xl p-10 text-center mt-8">
                    <h2 className="text-2xl font-bold">Your cart is empty</h2>
                    <button
                        onClick={() => navigate("/products/shop")}
                        className="bg-primary text-white rounded-lg px-6 py-3 mt-5"
                    >
                        Start Shopping
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="container min-h-screen pb-12">
            <Navbar />

            <h1 className="text-2xl sm:text-3xl font-bold mb-6">Secure Checkout</h1>

            <div className="flex flex-wrap gap-2 mb-7">
                {[
                    { id: "address", label: "1. Delivery Address" },
                    { id: "payment", label: "2. Payment" }
                ].map(item => (
                    <div
                        key={item.id}
                        className={`px-5 py-3 rounded-lg font-semibold text-sm ${
                            step === item.id
                                ? "bg-primary text-white"
                                : "bg-white border text-secondary"
                        }`}
                    >
                        {item.label}
                    </div>
                ))}
            </div>

            <div className="flex flex-col lg:flex-row gap-6 items-start">
                <div className="w-full lg:flex-1 bg-white border rounded-xl p-5 sm:p-7">
                    {step === "address" ? (
                        <>
                            <h2 className="text-xl font-bold mb-2">Delivery Address</h2>
                            <p className="text-secondary text-sm mb-6">
                                Where should we deliver your order?
                            </p>

                            <form
                                onSubmit={e => {
                                    e.preventDefault();
                                    setStep("payment");
                                }}
                                className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                            >
                                {[
                                    { name: "name", label: "Full Name", placeholder: "Enter your name" },
                                    { name: "phone", label: "Mobile Number", placeholder: "10-digit mobile number" },
                                    { name: "house", label: "House / Street Address", placeholder: "House number and street" },
                                    { name: "city", label: "City", placeholder: "Your city" },
                                    { name: "state", label: "State", placeholder: "Your state" },
                                    { name: "pincode", label: "PIN Code", placeholder: "6-digit PIN code" }
                                ].map(field => (
                                    <label key={field.name} className="text-sm font-medium">
                                        {field.label}
                                        <input
                                            required
                                            name={field.name}
                                            value={address[field.name as keyof typeof address]}
                                            onChange={updateAddress}
                                            placeholder={field.placeholder}
                                            pattern={field.name === "phone" ? "[0-9]{10}" : field.name === "pincode" ? "[0-9]{6}" : undefined}
                                            className="mt-2 w-full border rounded-lg px-4 py-3 outline-none focus:border-blue-500"
                                        />
                                    </label>
                                ))}

                                <button className="sm:col-span-2 bg-primary text-white rounded-lg py-3.5 font-semibold mt-2">
                                    Deliver to this Address →
                                </button>
                            </form>
                        </>
                    ) : (
                        <>
                            <h2 className="text-xl font-bold mb-2">Select Payment Method</h2>
                            <p className="text-secondary text-sm mb-5">
                                Choose how you want to pay (demo simulation).
                            </p>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                                {([
                                    ["upi", "UPI"],
                                    ["qr", "Scan QR"],
                                    ["card", "Credit / Debit Card"],
                                    ["netbanking", "Net Banking"],
                                    ["wallet", "Wallets"]
                                ] as [PaymentMethod, string][]).map(([id, label]) => (
                                    <button
                                        type="button"
                                        key={id}
                                        onClick={() => setMethod(id)}
                                        className={`border rounded-lg p-3 text-sm font-semibold ${
                                            method === id
                                                ? "border-blue-600 bg-blue-50 text-blue-700"
                                                : "hover:border-gray-400"
                                        }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>

                            <form onSubmit={placeDemoOrder}>
                                {method === "upi" && (
                                    <div className="space-y-3">
                                        <label className="font-medium text-sm block">
                                            Enter UPI ID
                                            <input
                                                required
                                                value={upiId}
                                                onChange={e => setUpiId(e.target.value)}
                                                placeholder="example@upi"
                                                className="mt-2 w-full border rounded-lg px-4 py-3"
                                            />
                                        </label>
                                        <p className="text-xs text-secondary">
                                            Demo only. No collect request will be sent to any UPI app.
                                        </p>
                                    </div>
                                )}

                                {method === "qr" && (
                                    <div className="text-center border rounded-xl p-5">
                                        <div className="mx-auto w-44 h-44 border-8 border-white shadow bg-gray-100 flex items-center justify-center">
                                            <div className="grid grid-cols-7 gap-1 w-32 h-32">
                                                {Array.from({ length: 49 }, (_, i) => (
                                                    <div
                                                        key={i}
                                                        className={(i * 7 + i * i + 3) % 5 < 2 ? "bg-black" : "bg-white"}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                        <p className="font-semibold mt-4">Demo QR Preview</p>
                                        <p className="text-xs text-secondary mt-1">
                                            Decorative only — this QR cannot accept payments.
                                        </p>
                                    </div>
                                )}

                                {method === "card" && (
                                    <div className="space-y-4">
                                        <p className="text-sm text-amber-700 bg-amber-50 rounded-lg p-3">
                                            Demo form only. Do not enter your real card details.
                                        </p>
                                        <label className="block text-sm font-medium">
                                            Demo Card Number
                                            <input
                                                required
                                                value={cardNumber}
                                                onChange={e => setCardNumber(e.target.value)}
                                                placeholder="1234 5678 9012 3456"
                                                className="mt-2 w-full border rounded-lg px-4 py-3"
                                            />
                                        </label>
                                        <div className="grid grid-cols-2 gap-4">
                                            <label className="text-sm font-medium">
                                                Expiry
                                                <input
                                                    required
                                                    value={expiry}
                                                    onChange={e => setExpiry(e.target.value)}
                                                    placeholder="MM/YY"
                                                    className="mt-2 w-full border rounded-lg px-4 py-3"
                                                />
                                            </label>
                                            <label className="text-sm font-medium">
                                                CVV
                                                <input
                                                    required
                                                    value={cvv}
                                                    onChange={e => setCvv(e.target.value)}
                                                    placeholder="123"
                                                    maxLength={3}
                                                    className="mt-2 w-full border rounded-lg px-4 py-3"
                                                />
                                            </label>
                                        </div>
                                    </div>
                                )}

                                {method === "netbanking" && (
                                    <label className="block text-sm font-medium">
                                        Select Bank
                                        <select
                                            required
                                            value={bank}
                                            onChange={e => setBank(e.target.value)}
                                            className="mt-2 w-full border rounded-lg px-4 py-3 bg-white"
                                        >
                                            <option value="">Choose your bank</option>
                                            <option>State Bank of India</option>
                                            <option>HDFC Bank</option>
                                            <option>ICICI Bank</option>
                                            <option>Axis Bank</option>
                                            <option>Punjab National Bank</option>
                                        </select>
                                    </label>
                                )}

                                {method === "wallet" && (
                                    <div className="space-y-3">
                                        <p className="font-medium text-sm">Select Demo Wallet</p>
                                        <select className="w-full border rounded-lg px-4 py-3 bg-white">
                                            <option>Paytm Wallet (Demo)</option>
                                            <option>Amazon Pay (Demo)</option>
                                            <option>PhonePe Wallet (Demo)</option>
                                        </select>
                                    </div>
                                )}

                                <div className="flex flex-col sm:flex-row gap-3 mt-7">
                                    <button
                                        type="button"
                                        onClick={() => setStep("address")}
                                        className="border rounded-lg px-6 py-3 font-semibold"
                                    >
                                        Back
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="flex-1 bg-primary text-white rounded-lg py-3 font-semibold disabled:opacity-60"
                                    >
                                        {processing ? "Processing Demo Payment..." : `Pay ₹${total.toFixed(2)} Now`}
                                    </button>
                                </div>
                            </form>
                        </>
                    )}
                </div>

                <div className="w-full lg:w-[360px] space-y-5">
                    <div className="bg-white border rounded-xl p-5">
                        <h3 className="font-bold text-lg mb-4">Order Summary</h3>
                        <div className="flex justify-between text-sm py-2">
                            <span>Price ({cartItems.length} items)</span>
                            <span>₹{subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm py-2">
                            <span>Delivery Charges</span>
                            <span>{shipping === 0 ? "FREE" : `₹${shipping}`}</span>
                        </div>
                        <div className="flex justify-between border-t mt-3 pt-4 font-bold text-lg">
                            <span>Total Payable</span>
                            <span>₹{total.toFixed(2)}</span>
                        </div>
                    </div>

                    <div className="bg-white border rounded-xl p-5">
                        <h3 className="font-bold mb-4">Items in your order</h3>
                        <CartProductsList context="checkout" />
                    </div>

                    <div className="bg-green-50 rounded-xl p-4 flex gap-3 text-sm text-green-800">
                        <FaShieldAlt className="text-xl shrink-0" />
                        <p>Demo checkout. No real money, bank account or UPI transaction is involved.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DemoCheckout;
