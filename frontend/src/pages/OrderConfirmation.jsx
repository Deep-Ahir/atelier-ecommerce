import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Check, Download, Package } from 'lucide-react';
import api from '../utils/api';
import { formatINR, handleImageError } from '../utils/format';
import { generateInvoice } from '../utils/generateInvoice';

const OrderConfirmation = () => {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (order) return;
    const fetchOrder = async () => {
      try {
        const { data } = await api.get('/orders/my-orders');
        const found = (data.orders || []).find((o) => o._id === id);
        setOrder(found || null);
      } catch (err) {
        console.error('Failed to load order confirmation:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id, order]);

  if (loading) {
    return (
      <div className="min-h-[65vh] bg-[#FAF9F6] flex items-center justify-center">
        <span className="font-caption uppercase tracking-[0.18em] text-[#666666]">
          Preparing Acquisition Confirmation...
        </span>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-[65vh] bg-[#FAF9F6] px-5 lg:px-12 py-20 text-center">
        <h1 className="font-headline-lg text-[#1A1A1A] mb-3">
          Order Record Not Found
        </h1>
        <Link
          to="/profile"
          className="inline-block mt-4 bg-[#1A1A1A] text-[#FAF9F6] font-label-sm uppercase tracking-[0.16em] px-8 py-4"
        >
          View Client Profile
        </Link>
      </div>
    );
  }

  const orderRef = `#AUR-${order._id.slice(-6).toUpperCase()}`;
  const taxableValue = Math.round(order.totalAmount / 1.18);
  const gstAmount = Math.max(0, order.totalAmount - taxableValue);

  return (
    <div className="bg-[#FAF9F6] px-5 lg:px-12 py-14 min-h-[80vh]">
      <div className="max-w-3xl mx-auto bg-[#FFFFFF] border border-[#E5E0D8] p-8 sm:p-12">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-8 border-b border-[#E5E0D8]">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#1A1A1A] text-[#FAF9F6] font-caption uppercase tracking-[0.18em] mb-4">
              <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Acquisition Confirmed</span>
            </div>
            <h1 className="font-headline-lg text-[#1A1A1A]">
              Thank You for Your Order
            </h1>
            <p className="font-body-md text-[#666666] mt-2">
              Order {orderRef} has been registered with our Milan &amp; Mumbai
              dispatch studio. An itemized confirmation has been sent to your
              email.
            </p>
          </div>

          <button
            type="button"
            onClick={() => generateInvoice(order)}
            className="inline-flex items-center justify-center gap-2 border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#FAF9F6] transition-colors font-caption uppercase tracking-[0.16em] px-5 py-3 shrink-0"
          >
            <Download className="w-4 h-4" strokeWidth={1.35} />
            <span>Download Invoice</span>
          </button>
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 py-6 border-b border-[#E5E0D8]">
          <div>
            <span className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1">
              Order Reference
            </span>
            <span className="font-body-md font-medium text-[#1A1A1A]">
              {orderRef}
            </span>
          </div>
          <div>
            <span className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1">
              Payment
            </span>
            <span className="font-body-md text-[#1A1A1A]">
              {order.paymentMethod} ({order.paymentStatus})
            </span>
          </div>
          <div>
            <span className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1">
              Delivery Destination
            </span>
            <span className="font-body-md text-[#1A1A1A]">
              {order.shippingAddress?.city}, {order.shippingAddress?.state}
            </span>
          </div>
          <div>
            <span className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1">
              Estimated Delivery
            </span>
            <span className="font-body-md font-medium text-[#1A1A1A] block">
              {order.estimatedDeliveryDate || '3–5 Business Days'}
            </span>
            <span className="font-caption uppercase tracking-[0.12em] text-[#666666] block">
              {order.deliveryWindow || '10:00 AM – 8:00 PM'}
            </span>
          </div>
        </div>

        {/* Items */}
        <div className="divide-y divide-[#E5E0D8]">
          {order.items?.map((item, idx) => (
            <div key={idx} className="py-5 flex items-center gap-4">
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
                <p className="font-serif text-[16px] text-[#1A1A1A] truncate">
                  {item.title}
                </p>
                <p className="font-caption uppercase tracking-[0.12em] text-[#666666] mt-1">
                  {item.color} • Size {item.size} • Qty {item.quantity}
                </p>
              </div>
              <span className="font-body-md text-[#1A1A1A] tabular-nums">
                {formatINR(item.price * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        {/* Totals & GST */}
        <div className="pt-6 border-t border-[#E5E0D8] space-y-2">
          {order.discountAmount > 0 && (
            <div className="flex justify-between font-body-md text-[#1A1A1A]">
              <span>Promo Discount ({order.couponCode})</span>
              <span className="tabular-nums">
                −{formatINR(order.discountAmount)}
              </span>
            </div>
          )}
          <div className="flex justify-between font-caption uppercase tracking-[0.12em] text-[#666666]">
            <span>Includes 18% GST (Taxable: {formatINR(taxableValue)})</span>
            <span className="tabular-nums">{formatINR(gstAmount)}</span>
          </div>
          <div className="pt-3 border-t border-[#E5E0D8] flex items-baseline justify-between">
            <span className="font-label-lg uppercase tracking-[0.16em] text-[#1A1A1A]">
              Grand Total
            </span>
            <span className="font-headline-sm text-[#1A1A1A] tabular-nums">
              {formatINR(order.totalAmount)}
            </span>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 bg-[#1A1A1A] text-[#FAF9F6] font-label-sm uppercase tracking-[0.16em] px-6 py-3.5 hover:bg-[#333333] transition-colors"
          >
            <Package className="w-4 h-4" strokeWidth={1.35} />
            <span>Track Order in Profile</span>
          </Link>
          <Link
            to="/catalog"
            className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-0.5 hover:opacity-60"
          >
            Continue Browsing
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
