import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, CreditCard, Lock, Tag, Truck } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatINR, handleImageError } from '../utils/format';
import {
  calculateDeliveryEstimate,
  isValidIndianPincode,
  PINCODE_STORAGE_KEY,
} from '../utils/delivery';

const Checkout = () => {
  const { user, addAddress } = useAuth();
  const {
    items,
    subtotal,
    appliedCoupon,
    discountAmount,
    finalTotal,
    promoError,
    applyPromoCode,
    removePromoCode,
    clearCart,
  } = useCart();
  const navigate = useNavigate();

  const savedAddresses = user?.savedAddresses?.length
    ? user.savedAddresses
    : user?.addresses || [];

  const defaultAddr =
    savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null;

  const [selectedAddressId, setSelectedAddressId] = useState(
    defaultAddr?._id || 'new'
  );
  const [shippingAddress, setShippingAddress] = useState({
    fullName: defaultAddr?.fullName || user?.name || '',
    phone: defaultAddr?.phone || '',
    street: defaultAddr?.street || '',
    city: defaultAddr?.city || '',
    state: defaultAddr?.state || '',
    pincode: defaultAddr?.pincode || '',
  });
  const [saveAddress, setSaveAddress] = useState(!defaultAddr);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [promoInput, setPromoInput] = useState('');
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const effectivePincode = useMemo(() => {
    const typed = String(shippingAddress.pincode || '').trim();
    if (isValidIndianPincode(typed)) return typed;
    try {
      const stored = localStorage.getItem(PINCODE_STORAGE_KEY) || '';
      return isValidIndianPincode(stored) ? stored : '';
    } catch {
      return '';
    }
  }, [shippingAddress.pincode]);

  const deliveryEstimate = useMemo(
    () => (effectivePincode ? calculateDeliveryEstimate(effectivePincode) : null),
    [effectivePincode]
  );

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setValidatingPromo(true);
    try {
      await applyPromoCode(promoInput.trim());
      setPromoInput('');
    } catch {
      // Error surfaced via promoError
    } finally {
      setValidatingPromo(false);
    }
  };

  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr._id);
    setShippingAddress({
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
    });
    setSaveAddress(false);
  };

  const handleUseNewAddress = () => {
    setSelectedAddressId('new');
    setShippingAddress({
      fullName: user?.name || '',
      phone: '',
      street: '',
      city: '',
      state: '',
      pincode: '',
    });
    setSaveAddress(true);
  };

  const buildOrderItemsPayload = () =>
    items.map((item) => ({
      product: item.productId,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
    }));

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    setError('');
    setSubmitting(true);

    try {
      if (saveAddress) {
        try {
          await addAddress({ ...shippingAddress, isDefault: true });
        } catch {
          // Proceed even if address save fails
        }
      }

      if (paymentMethod === 'COD') {
        const { data } = await api.post('/orders', {
          items: buildOrderItemsPayload(),
          shippingAddress,
          paymentMethod: 'COD',
          couponCode: appliedCoupon?.code || '',
          estimatedDeliveryDate: deliveryEstimate?.expectedDateLabel || '',
          deliveryWindow: deliveryEstimate?.windowLabel || '',
        });

        clearCart();
        navigate(`/order-confirmation/${data.order?._id}`, {
          state: { order: data.order },
          replace: true,
        });
        return;
      }

      // Razorpay Flow
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error(
          'Razorpay checkout script failed to load. Please refresh or select Cash on Delivery.'
        );
      }

      const { data: rzpData } = await api.post('/payment/create-order', {
        amount: finalTotal,
      });

      const options = {
        key: rzpData.keyId,
        amount: rzpData.order.amount,
        currency: rzpData.order.currency || 'INR',
        name: 'ATELIER',
        description: 'Minimalist Luxury Ready-to-Wear',
        order_id: rzpData.order.id,
        prefill: {
          name: shippingAddress.fullName,
          email: user?.email || '',
          contact: shippingAddress.phone,
        },
        theme: {
          color: '#1A1A1A',
        },
        handler: async (response) => {
          try {
            const { data: orderRes } = await api.post('/orders', {
              items: buildOrderItemsPayload(),
              shippingAddress,
              paymentMethod: 'Razorpay',
              couponCode: appliedCoupon?.code || '',
              estimatedDeliveryDate: deliveryEstimate?.expectedDateLabel || '',
              deliveryWindow: deliveryEstimate?.windowLabel || '',
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            clearCart();
            navigate(`/order-confirmation/${orderRes.order?._id}`, {
              state: { order: orderRes.order },
              replace: true,
            });
          } catch (verifyErr) {
            setError(
              verifyErr.response?.data?.message ||
                'Payment verification failed.'
            );
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on('payment.failed', (failure) => {
        setError(
          failure?.error?.description ||
            'Razorpay payment failed. Please retry or select Cash on Delivery.'
        );
        setSubmitting(false);
      });
      razorpayInstance.open();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Unable to process checkout.';
      setError(
        paymentMethod === 'Razorpay'
          ? `${msg} (If testing without live Razorpay test keys in backend/.env, select Cash on Delivery.)`
          : msg
      );
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-[70vh] px-5 lg:px-12 py-20 flex flex-col items-center justify-center text-center bg-[#FAF9F6]">
        <h1 className="font-headline-lg text-[#1A1A1A] mb-3">
          Your Shopping Bag is Empty
        </h1>
        <p className="font-body-md text-[#666666] mb-8 max-w-md">
          Add garments from the seasonal archive before proceeding to checkout.
        </p>
        <Link
          to="/catalog"
          className="bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.16em] px-8 py-4 hover:bg-[#333333] transition-colors"
        >
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF9F6] px-5 lg:px-12 py-12">
      <div className="border-b border-[#E5E0D8] pb-6 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-2">
            Atelier Client Acquisition
          </span>
          <h1 className="font-headline-lg text-[#1A1A1A]">Checkout</h1>
        </div>
        <div className="flex items-center gap-2 font-caption uppercase tracking-[0.16em] text-[#666666]">
          <Lock className="w-3.5 h-3.5 text-[#1A1A1A]" strokeWidth={1.35} />
          <span>Encrypted Vault Transaction</span>
        </div>
      </div>

      {error && (
        <div className="mb-8 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-5 py-4 font-body-md text-[#93000A]">
          {error}
        </div>
      )}

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
      >
        {/* Left: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-10">
          {/* Saved Addresses */}
          {savedAddresses.length > 0 && (
            <div className="bg-[#FFFFFF] border border-[#E5E3DD] p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666]">
                  Saved Client Addresses
                </span>
                <button
                  type="button"
                  onClick={handleUseNewAddress}
                  className={`font-caption uppercase tracking-[0.14em] border-b pb-0.5 transition-opacity ${
                    selectedAddressId === 'new'
                      ? 'text-[#1A1A1A] border-[#1A1A1A]'
                      : 'text-[#666666] border-transparent hover:text-[#1A1A1A]'
                  }`}
                >
                  + Enter New Address
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => {
                  const isSelected = selectedAddressId === addr._id;
                  return (
                    <button
                      key={addr._id}
                      type="button"
                      onClick={() => handleSelectSavedAddress(addr)}
                      className={`text-left p-4 border transition-colors ${
                        isSelected
                          ? 'border-[#1A1A1A] bg-[#FFFFFF]'
                          : 'border-[#E5E3DD] hover:border-[#1A1A1A] bg-[#FAF9F6]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-body-md font-medium text-[#1A1A1A]">
                          {addr.fullName}
                        </p>
                        {addr.isDefault && (
                          <span className="px-2 py-0.5 bg-[#1A1A1A] text-[#FAF9F6] font-caption uppercase tracking-[0.12em]">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="font-caption text-[#666666] mt-1">
                        {addr.street}, {addr.city}, {addr.state} — {addr.pincode}
                      </p>
                      <p className="font-caption text-[#666666] mt-1">
                        {addr.phone}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Shipping Form */}
          <div className="bg-[#FFFFFF] border border-[#E5E0D8] p-8">
            <h2 className="font-headline-sm text-[#1A1A1A] mb-6 pb-4 border-b border-[#E5E0D8]">
              1. Delivery Destination
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
                  Recipient Full Name
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress.fullName}
                  onChange={(e) =>
                    setShippingAddress({
                      ...shippingAddress,
                      fullName: e.target.value,
                    })
                  }
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>
              <div>
                <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={shippingAddress.phone}
                  onChange={(e) =>
                    setShippingAddress({
                      ...shippingAddress,
                      phone: e.target.value,
                    })
                  }
                  placeholder="+91 98765 43210"
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
                  Street Address / Residence
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress.street}
                  onChange={(e) =>
                    setShippingAddress({
                      ...shippingAddress,
                      street: e.target.value,
                    })
                  }
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>
              <div>
                <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress.city}
                  onChange={(e) =>
                    setShippingAddress({
                      ...shippingAddress,
                      city: e.target.value,
                    })
                  }
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>
              <div>
                <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
                  State
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress.state}
                  onChange={(e) =>
                    setShippingAddress({
                      ...shippingAddress,
                      state: e.target.value,
                    })
                  }
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>
              <div>
                <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
                  PIN Code
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress.pincode}
                  onChange={(e) =>
                    setShippingAddress({
                      ...shippingAddress,
                      pincode: e.target.value,
                    })
                  }
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>
            </div>

            <label className="mt-6 inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
                className="accent-[#1A1A1A] w-3.5 h-3.5"
              />
              <span className="font-caption uppercase tracking-[0.14em] text-[#444748]">
                Save destination to my client profile
              </span>
            </label>
          </div>

          {/* Payment Method */}
          <div className="bg-[#FFFFFF] border border-[#E5E0D8] p-8">
            <h2 className="font-headline-sm text-[#1A1A1A] mb-6 pb-4 border-b border-[#E5E0D8]">
              2. Payment Method
            </h2>
            <div className="space-y-4">
              <label
                className={`flex items-start gap-4 p-5 border cursor-pointer transition-colors ${
                  paymentMethod === 'COD'
                    ? 'border-[#1A1A1A] bg-[#FAF9F6]'
                    : 'border-[#E5E0D8]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-1 accent-[#1A1A1A]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-label-lg uppercase tracking-[0.14em] text-[#1A1A1A]">
                      White-Glove Cash on Delivery (COD)
                    </span>
                    <Truck className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.35} />
                  </div>
                  <p className="font-body-md text-[#666666] mt-1">
                    Settle upon private courier presentation at your residence.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-4 p-5 border cursor-pointer transition-colors ${
                  paymentMethod === 'Razorpay'
                    ? 'border-[#1A1A1A] bg-[#FAF9F6]'
                    : 'border-[#E5E0D8]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'Razorpay'}
                  onChange={() => setPaymentMethod('Razorpay')}
                  className="mt-1 accent-[#1A1A1A]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-label-lg uppercase tracking-[0.14em] text-[#1A1A1A]">
                      Razorpay — Cards, UPI &amp; NetBanking (Test Mode)
                    </span>
                    <CreditCard
                      className="w-4 h-4 text-[#1A1A1A]"
                      strokeWidth={1.35}
                    />
                  </div>
                  <p className="font-body-md text-[#666666] mt-1">
                    Encrypted checkout powered by Razorpay Test Mode gateway.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5E0D8] p-8 lg:sticky lg:top-28">
          <h2 className="font-headline-sm text-[#1A1A1A] pb-4 border-b border-[#E5E0D8] mb-6">
            Archive Summary ({items.reduce((s, i) => s + i.quantity, 0)})
          </h2>

          <div className="divide-y divide-[#E5E0D8] max-h-80 overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.color}-${item.size}`}
                className="py-4 flex gap-4"
              >
                <div className="w-16 aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8] shrink-0 overflow-hidden">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.title}
                      onError={handleImageError}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <p className="font-body-md font-medium text-[#1A1A1A] truncate">
                      {item.title}
                    </p>
                    <span className="font-body-md text-[#1A1A1A] tabular-nums shrink-0">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                  <p className="font-caption uppercase tracking-[0.12em] text-[#666666] mt-1">
                    {item.color} • Size {item.size} • Qty {item.quantity}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Promo Code */}
          <div className="pt-5 mt-4 border-t border-[#E5E0D8]">
            <span className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-2.5">
              Promo Code
            </span>
            {appliedCoupon ? (
              <div className="flex items-center justify-between border border-[#1A1A1A] bg-[#FAF9F6] px-3 py-2">
                <div className="flex items-center gap-2">
                  <Tag className="w-3.5 h-3.5 text-[#1A1A1A]" strokeWidth={1.35} />
                  <span className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A]">
                    {appliedCoupon.code} ({appliedCoupon.discountPercent}% OFF)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={removePromoCode}
                  className="font-caption uppercase tracking-[0.12em] text-[#666666] hover:text-[#1A1A1A] underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-3">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyPromo();
                    }
                  }}
                  placeholder="ATELIER10 OR WELCOME15"
                  className="flex-1 bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-caption uppercase tracking-[0.12em] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={validatingPromo}
                  onClick={handleApplyPromo}
                  className="font-caption uppercase tracking-[0.14em] border border-[#1A1A1A] px-3.5 py-1.5 hover:bg-[#1A1A1A] hover:text-[#FAF9F6] transition-colors disabled:opacity-50"
                >
                  {validatingPromo ? '...' : 'Apply'}
                </button>
              </div>
            )}
            {promoError && (
              <p className="font-caption text-[#BA1A1A] mt-2">{promoError}</p>
            )}
          </div>

          <div className="pt-6 mt-5 border-t border-[#E5E0D8] space-y-2.5">
            <div className="flex justify-between font-body-md text-[#444748]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatINR(subtotal)}</span>
            </div>
            {appliedCoupon && discountAmount > 0 && (
              <div className="flex justify-between font-body-md text-[#1A1A1A]">
                <span>Promo ({appliedCoupon.code})</span>
                <span className="tabular-nums">−{formatINR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-body-md text-[#444748]">
              <span>White-Glove Courier</span>
              <span>Complimentary</span>
            </div>
            {deliveryEstimate && (
              <div className="pt-2 flex justify-between gap-4 font-body-md text-[#1A1A1A]">
                <span className="text-[#444748]">Estimated Delivery</span>
                <div className="text-right">
                  <span className="block font-medium">
                    {deliveryEstimate.dateRangeLabel}
                  </span>
                  <span className="font-caption uppercase tracking-[0.12em] text-[#666666] block">
                    {deliveryEstimate.windowLabel}
                  </span>
                </div>
              </div>
            )}
            <div className="pt-4 border-t border-[#E5E0D8] flex items-baseline justify-between">
              <span className="font-label-lg uppercase tracking-[0.14em] text-[#1A1A1A]">
                Total
              </span>
              <span className="font-headline-sm text-[#1A1A1A] tabular-nums">
                {formatINR(finalTotal)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-7 bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.16em] py-4 hover:bg-[#333333] transition-colors disabled:bg-[#747878]"
          >
            {submitting
              ? 'Confirming Acquisition...'
              : paymentMethod === 'Razorpay'
              ? `Pay ${formatINR(finalTotal)}`
              : `Confirm Order — ${formatINR(finalTotal)}`}
          </button>

          <div className="mt-4 flex items-center justify-center gap-2 font-caption uppercase tracking-[0.12em] text-[#666666]">
            <Check className="w-3.5 h-3.5 text-[#1A1A1A]" strokeWidth={1.35} />
            <span>Complimentary archival garment sleeve included</span>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Checkout;
