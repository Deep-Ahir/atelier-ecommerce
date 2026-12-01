import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, Download, LogOut, MapPin, Package, Plus, Shield, Trash2, X } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { ADMIN_PATH } from '../utils/adminPath';
import { formatINR, handleImageError } from '../utils/format';
import { generateInvoice } from '../utils/generateInvoice';

const TRACKING_STEPS = ['Placed', 'Packed', 'Shipped', 'Delivered'];

const Profile = () => {
  const {
    user,
    isAdmin,
    logout,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    toggleWishlist,
  } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [deleteAddressTarget, setDeleteAddressTarget] = useState(null);
  const [deletingAddress, setDeletingAddress] = useState(false);
  const [deleteAddressError, setDeleteAddressError] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [addressForm, setAddressForm] = useState({
    fullName: user?.name || '',
    phone: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false,
  });

  const savedAddresses = user?.savedAddresses?.length
    ? user.savedAddresses
    : user?.addresses || [];

  const location = useLocation();
  const navigate = useNavigate();
  const newOrderId = location.state?.newOrderId;

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data } = await api.get('/orders/my-orders');
        setOrders(data.orders || []);
      } catch (err) {
        console.error('Failed to load orders:', err);
      } finally {
        setLoadingOrders(false);
      }
    };
    fetchOrders();
  }, []);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 4500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError('');
    try {
      const { data } = await api.put(`/orders/${cancelTarget._id}/cancel`);
      const updatedOrder = data.order;
      setOrders((prev) =>
        prev.map((o) => (o._id === cancelTarget._id ? updatedOrder : o))
      );
      const ref = `#ATL-${cancelTarget._id.slice(-6).toUpperCase()}`;
      setCancelTarget(null);
      if (updatedOrder?.paymentStatus === 'Refunded') {
        setToastMessage(
          `Order ${ref} cancelled. Refund${
            updatedOrder.refundId ? ` (${updatedOrder.refundId})` : ''
          } initiated (5–7 business days).`
        );
      } else {
        setToastMessage(`Order ${ref} has been cancelled.`);
      }
    } catch (err) {
      setCancelError(
        err.response?.data?.message || 'Unable to cancel this order.'
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await addAddress(addressForm);
      setShowAddressForm(false);
      setAddressForm({
        fullName: user?.name || '',
        phone: '',
        street: '',
        city: '',
        state: '',
        pincode: '',
        isDefault: false,
      });
      setToastMessage('Address saved to your client profile.');
    } catch (err) {
      console.error('Failed to save address:', err);
    }
  };

  const handleConfirmDeleteAddress = async () => {
    if (!deleteAddressTarget) return;
    setDeletingAddress(true);
    setDeleteAddressError('');
    try {
      await deleteAddress(deleteAddressTarget._id);
      setDeleteAddressTarget(null);
      setToastMessage('Saved address removed.');
    } catch (err) {
      setDeleteAddressError(
        err.response?.data?.message || 'Unable to delete this address.'
      );
    } finally {
      setDeletingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (addressId) => {
    try {
      await setDefaultAddress(addressId);
      setToastMessage('Default delivery address updated.');
    } catch (err) {
      console.error('Failed to update default address:', err);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="bg-[#FAF9F6] px-5 lg:px-12 py-12">
      {/* Header */}
      <div className="border-b border-[#E5E0D8] pb-8 mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-2">
            Atelier Client Ledger
          </span>
          <h1 className="font-headline-lg text-[#1A1A1A]">
            {user?.name}
          </h1>
          <p className="font-body-md text-[#666666] mt-1">{user?.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <Link
              to={ADMIN_PATH}
              className="inline-flex items-center gap-2 border border-[#1A1A1A] bg-[#1A1A1A] text-white font-label-sm uppercase tracking-[0.16em] px-5 py-3 hover:bg-[#333333] transition-colors"
            >
              <Shield className="w-4 h-4" strokeWidth={1.35} />
              Open Studio Console
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-[#1A1A1A] text-[#1A1A1A] font-label-sm uppercase tracking-[0.16em] px-5 py-3 hover:bg-[#1A1A1A] hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.35} />
            Sign Out
          </button>
        </div>
      </div>

      {newOrderId && (
        <div className="mb-10 border border-[#1A1A1A] bg-[#FFFFFF] p-6">
          <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
            Acquisition Confirmed
          </span>
          <p className="font-headline-sm text-[#1A1A1A]">
            Thank you. Order #{newOrderId.slice(-6).toUpperCase()} has been
            entered into our atelier dispatch queue.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Order History & Live Tracking */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#E5E0D8]">
            <Package className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.35} />
            <h2 className="font-headline-sm text-[#1A1A1A]">
              Order Tracking &amp; History ({orders.length})
            </h2>
          </div>

          {loadingOrders ? (
            <div className="py-12 border border-[#E5E0D8] bg-[#FFFFFF] text-center font-caption uppercase tracking-[0.16em] text-[#666666]">
              Loading client order ledger...
            </div>
          ) : orders.length === 0 ? (
            <div className="py-16 border border-[#E5E0D8] bg-[#FFFFFF] text-center">
              <p className="font-serif text-xl text-[#1A1A1A] mb-2">
                No archival orders recorded yet.
              </p>
              <Link
                to="/catalog"
                className="inline-block mt-4 bg-[#1A1A1A] text-white font-label-sm uppercase tracking-[0.16em] px-7 py-3.5"
              >
                Browse Collection
              </Link>
            </div>
          ) : (
            orders.map((order) => {
              const currentStepIdx = TRACKING_STEPS.indexOf(order.orderStatus);
              return (
                <div
                  key={order._id}
                  className="bg-[#FFFFFF] border border-[#E5E0D8] p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E5E0D8]">
                    <div>
                      <span className="font-caption uppercase tracking-[0.16em] text-[#666666] block">
                        Order #{order._id.slice(-6).toUpperCase()} •{' '}
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      <p className="font-body-md text-[#1A1A1A] mt-1">
                        {order.paymentMethod} —{' '}
                        <span className="uppercase font-caption tracking-[0.14em]">
                          {order.paymentStatus}
                        </span>
                      </p>
                      {order.refundId && (
                        <p className="font-caption uppercase tracking-[0.12em] text-[#8C1D18] mt-1">
                          Refund ID: {order.refundId} • Credited in 5–7 business days
                        </p>
                      )}
                      {order.orderStatus === 'Delivered' ? (
                        <p className="font-caption uppercase tracking-[0.12em] text-[#1A1A1A] mt-1.5">
                          Delivered on{' '}
                          {new Date(order.updatedAt || order.createdAt).toLocaleDateString(
                            'en-IN',
                            {
                              weekday: 'short',
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            }
                          )}
                        </p>
                      ) : (
                        order.orderStatus !== 'Cancelled' &&
                        order.estimatedDeliveryDate && (
                          <p className="font-caption uppercase tracking-[0.12em] text-[#444748] mt-1.5">
                            Arriving by{' '}
                            <span className="text-[#1A1A1A] font-medium">
                              {order.estimatedDeliveryDate}
                            </span>{' '}
                            ({order.deliveryWindow || '10:00 AM – 8:00 PM'})
                          </p>
                        )
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-headline-sm text-[#1A1A1A] tabular-nums block">
                        {formatINR(order.totalAmount)}
                      </span>
                      <span
                        className={`inline-block mt-1 px-2.5 py-0.5 font-caption uppercase tracking-[0.16em] ${
                          order.orderStatus === 'Cancelled'
                            ? 'bg-[#E9E8E5] text-[#666666] border border-[#E5E0D8]'
                            : 'bg-[#1A1A1A] text-white'
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </div>
                  </div>

                  {/* Stepper */}
                  {order.orderStatus !== 'Cancelled' && (
                    <div className="py-6 border-b border-[#E5E0D8]">
                      <div className="grid grid-cols-4 gap-2">
                        {TRACKING_STEPS.map((step, idx) => {
                          const completed = idx <= currentStepIdx;
                          return (
                            <div key={step} className="flex flex-col gap-2">
                              <div
                                className={`h-1 w-full ${
                                  completed ? 'bg-[#1A1A1A]' : 'bg-[#E5E0D8]'
                                }`}
                              />
                              <span
                                className={`font-caption uppercase tracking-[0.14em] ${
                                  completed
                                    ? 'text-[#1A1A1A] font-medium'
                                    : 'text-[#8A857C]'
                                }`}
                              >
                                {step}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Items */}
                  <div className="divide-y divide-[#E5E0D8]">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="py-4 flex items-center gap-4">
                        <div className="w-14 aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8] shrink-0 overflow-hidden">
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
                          <p className="font-body-md font-medium text-[#1A1A1A] truncate">
                            {item.title}
                          </p>
                          <p className="font-caption uppercase tracking-[0.12em] text-[#666666]">
                            {item.color} • Size {item.size} • Qty {item.quantity}
                          </p>
                        </div>
                        <span className="font-body-md text-[#1A1A1A] tabular-nums">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-5 mt-2 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => generateInvoice(order)}
                      className="inline-flex items-center gap-2 border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#FAF9F6] transition-colors font-caption uppercase tracking-[0.16em] px-4 py-2"
                    >
                      <Download className="w-3.5 h-3.5" strokeWidth={1.35} />
                      <span>Download Invoice</span>
                    </button>

                    {['Placed', 'Packed'].includes(order.orderStatus) && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelError('');
                          setCancelTarget(order);
                        }}
                        className="border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#FAF9F6] transition-colors font-caption uppercase tracking-[0.16em] px-4 py-2 shrink-0"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Addresses & Wishlist */}
        <div className="lg:col-span-4 space-y-8">
          {/* Saved Addresses */}
          <div className="bg-[#FFFFFF] border border-[#E5E0D8] p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E5E0D8] mb-5">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.35} />
                <h3 className="font-headline-sm text-[#1A1A1A]">
                  Saved Addresses
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddressForm((prev) => !prev)}
                className="inline-flex items-center gap-1 font-caption uppercase tracking-[0.14em] text-[#1A1A1A] border-b border-[#1A1A1A]"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            {showAddressForm && (
              <form onSubmit={handleAddAddress} className="space-y-4 mb-6 pb-6 border-b border-[#E5E0D8]">
                <input
                  type="text"
                  required
                  placeholder="FULL NAME"
                  value={addressForm.fullName}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, fullName: e.target.value })
                  }
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-caption uppercase focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="PHONE"
                  value={addressForm.phone}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, phone: e.target.value })
                  }
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-caption uppercase focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="STREET ADDRESS"
                  value={addressForm.street}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, street: e.target.value })
                  }
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-caption uppercase focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="CITY"
                    value={addressForm.city}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, city: e.target.value })
                    }
                    className="bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-caption uppercase focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="STATE"
                    value={addressForm.state}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, state: e.target.value })
                    }
                    className="bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-caption uppercase focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="PIN"
                    value={addressForm.pincode}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, pincode: e.target.value })
                    }
                    className="bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-caption uppercase focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-[#1A1A1A] text-white font-caption uppercase tracking-[0.16em] py-2.5"
                >
                  Save Destination
                </button>
              </form>
            )}

            {savedAddresses.length > 0 ? (
              <div className="space-y-3">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr._id}
                    className="p-4 border border-[#E5E3DD] bg-[#FAF9F6]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-body-md font-medium text-[#1A1A1A]">
                        {addr.fullName}
                      </span>
                      {addr.isDefault && (
                        <span className="px-2 py-0.5 bg-[#1A1A1A] text-[#FAF9F6] font-caption uppercase tracking-[0.14em] shrink-0">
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

                    <div className="mt-3 pt-3 border-t border-[#E5E3DD] flex items-center justify-between gap-3">
                      {!addr.isDefault ? (
                        <button
                          type="button"
                          onClick={() => handleSetDefaultAddress(addr._id)}
                          className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A] border-b border-[#1A1A1A] hover:opacity-60"
                        >
                          Set as Default
                        </button>
                      ) : (
                        <span className="font-caption uppercase tracking-[0.12em] text-[#666666]">
                          Primary Destination
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setDeleteAddressError('');
                          setDeleteAddressTarget(addr);
                        }}
                        aria-label="Delete address"
                        className="inline-flex items-center gap-1 font-caption uppercase tracking-[0.14em] text-[#666666] hover:text-[#BA1A1A] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.35} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-body-md text-[#666666]">
                No saved delivery addresses yet.
              </p>
            )}
          </div>

          {/* Saved Wishlist */}
          <div className="bg-[#FFFFFF] border border-[#E5E0D8] p-6">
            <h3 className="font-headline-sm text-[#1A1A1A] pb-4 border-b border-[#E5E0D8] mb-5">
              Saved Archive ({user?.wishlist?.length || 0})
            </h3>
            {user?.wishlist?.length ? (
              <div className="divide-y divide-[#E5E0D8]">
                {user.wishlist.map((item) => {
                  if (typeof item === 'string') return null;
                  return (
                    <div key={item._id} className="py-3 flex items-center gap-3">
                      <Link
                        to={`/product/${item.slug}`}
                        className="w-12 aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8] shrink-0 overflow-hidden"
                      >
                        {item.images?.[0]?.url && (
                          <img
                            src={item.images[0].url}
                            alt={item.title}
                            onError={handleImageError}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </Link>
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/product/${item.slug}`}
                          className="font-body-md text-[#1A1A1A] truncate block hover:opacity-60"
                        >
                          {item.title}
                        </Link>
                        <span className="font-caption text-[#666666] tabular-nums">
                          {formatINR(item.price)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item._id)}
                        className="font-caption uppercase text-[#666666] hover:text-[#1A1A1A] underline"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="font-body-md text-[#666666]">
                Pieces saved from the catalog appear here.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Cancel Order Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => !cancelling && setCancelTarget(null)}
            className="fixed inset-0 bg-[#1A1A1A]/25 backdrop-blur-[1px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Order Cancellation"
            className="relative z-10 w-full max-w-md bg-[#FFFFFF] border border-[#E5E0D8] p-8"
          >
            <div className="flex items-start justify-between border-b border-[#E5E0D8] pb-4 mb-5">
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                  Order #{cancelTarget._id.slice(-6).toUpperCase()}
                </span>
                <h3 className="font-headline-sm text-[#1A1A1A]">
                  Cancel Acquisition
                </h3>
              </div>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                aria-label="Close modal"
                className="text-[#1A1A1A] hover:opacity-60 p-1"
              >
                <X className="w-4 h-4" strokeWidth={1.35} />
              </button>
            </div>

            <p className="font-body-md text-[#444748] leading-relaxed mb-6">
              {String(cancelTarget.paymentMethod || '').toUpperCase() ===
                'RAZORPAY' &&
              String(cancelTarget.paymentStatus || '').toUpperCase() ===
                'PAID' ? (
                <>
                  Are you sure you want to cancel this order? Reserved garments
                  will be returned to the Atelier archive and an{' '}
                  <span className="font-medium text-[#1A1A1A]">
                    instant Razorpay refund of{' '}
                    {formatINR(cancelTarget.totalAmount)}
                  </span>{' '}
                  will be automatically initiated (credited in 5–7 business
                  days).
                </>
              ) : (
                <>
                  Are you sure you want to cancel this order? Reserved garments
                  will be returned to the Atelier archive.
                </>
              )}
            </p>

            {cancelError && (
              <div className="mb-5 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-4 py-2.5 font-body-md text-[#93000A]">
                {cancelError}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="flex-1 border border-[#E5E0D8] text-[#1A1A1A] hover:border-[#1A1A1A] font-caption uppercase tracking-[0.16em] py-3.5 transition-colors"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="flex-1 bg-[#1A1A1A] text-[#FAF9F6] hover:bg-[#333333] font-caption uppercase tracking-[0.16em] py-3.5 transition-colors disabled:bg-[#747878]"
              >
                {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Address Confirmation Modal */}
      {deleteAddressTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => !deletingAddress && setDeleteAddressTarget(null)}
            className="fixed inset-0 bg-[#1A1A1A]/25 backdrop-blur-[1px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Address Deletion"
            className="relative z-10 w-full max-w-md bg-[#FFFFFF] border border-[#E5E3DD] p-8"
          >
            <div className="flex items-start justify-between border-b border-[#E5E3DD] pb-4 mb-5">
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                  Client Address Ledger
                </span>
                <h3 className="font-headline-sm text-[#1A1A1A]">
                  Remove Saved Address
                </h3>
              </div>
              <button
                type="button"
                disabled={deletingAddress}
                onClick={() => setDeleteAddressTarget(null)}
                className="text-[#1A1A1A] hover:opacity-60 p-1"
              >
                <X className="w-4 h-4" strokeWidth={1.35} />
              </button>
            </div>

            <p className="font-body-md text-[#444748] leading-relaxed mb-6">
              Are you sure you want to delete the saved destination for{' '}
              <span className="font-medium text-[#1A1A1A]">
                {deleteAddressTarget.fullName}
              </span>{' '}
              ({deleteAddressTarget.city})?
            </p>

            {deleteAddressError && (
              <div className="mb-5 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-4 py-2.5 font-body-md text-[#93000A]">
                {deleteAddressError}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={deletingAddress}
                onClick={() => setDeleteAddressTarget(null)}
                className="flex-1 border border-[#E5E3DD] text-[#1A1A1A] hover:border-[#1A1A1A] font-caption uppercase tracking-[0.16em] py-3.5 transition-colors"
              >
                Keep Address
              </button>
              <button
                type="button"
                disabled={deletingAddress}
                onClick={handleConfirmDeleteAddress}
                className="flex-1 bg-[#1A1A1A] text-[#FAF9F6] hover:bg-[#333333] font-caption uppercase tracking-[0.16em] py-3.5 transition-colors disabled:bg-[#747878]"
              >
                {deletingAddress ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-[#1A1A1A] text-[#FAF9F6] border border-[#1A1A1A] px-5 py-3.5 flex items-center gap-3"
        >
          <Check className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          <span className="font-caption uppercase tracking-[0.14em]">
            {toastMessage}
          </span>
          <button
            type="button"
            onClick={() => setToastMessage('')}
            aria-label="Dismiss notification"
            className="text-[#FAF9F6]/70 hover:text-[#FAF9F6] ml-2"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  );
};

export default Profile;
