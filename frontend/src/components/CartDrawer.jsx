import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Tag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR, handleImageError } from '../utils/format';

const CartDrawer = () => {
  const {
    items,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
    cartCount,
    subtotal,
    appliedCoupon,
    discountAmount,
    finalTotal,
    promoError,
    applyPromoCode,
    removePromoCode,
  } = useCart();
  const [promoOpen, setPromoOpen] = useState(Boolean(appliedCoupon));
  const [promoInput, setPromoInput] = useState('');
  const [validatingPromo, setValidatingPromo] = useState(false);
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const handlePromoSubmit = async (e) => {
    e.preventDefault();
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

  const handleCheckout = () => {
    closeCart();
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* Dimmed Charcoal Backdrop */}
      <div
        onClick={closeCart}
        className="fixed inset-0 bg-[#1A1A1A]/30 backdrop-blur-[1px] transition-opacity"
      />

      {/* Right-pinned Monolithic Drawer */}
      <aside
        aria-label="Shopping Bag"
        role="dialog"
        aria-modal="true"
        className="fixed inset-y-0 right-0 w-full max-w-[460px] bg-[#FFFFFF] border-l border-[#E5E0D8] flex flex-col justify-between z-50"
      >
        {/* Header */}
        <div className="px-7 pt-7 pb-5 border-b border-[#E5E0D8]">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-2.5">
              <h2 className="font-headline-sm text-[#1A1A1A]">Shopping Bag</h2>
              <span className="font-body-md text-[#666666] tabular-nums">
                ({cartCount})
              </span>
            </div>
            <button
              type="button"
              onClick={closeCart}
              aria-label="Close shopping bag"
              className="p-1 text-[#1A1A1A] hover:opacity-60 transition-opacity"
            >
              <X className="w-5 h-5" strokeWidth={1.35} />
            </button>
          </div>
          <p className="font-caption uppercase text-[#666666] tracking-[0.14em] mt-2">
            Complimentary white-glove courier &amp; archival garment packaging
          </p>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto px-7">
          {items.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-serif text-xl text-[#1A1A1A] mb-2">
                Your shopping bag is empty.
              </p>
              <p className="font-body-md text-[#666666] mb-6">
                Explore our seasonal edit to discover timeless architectural pieces.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeCart();
                  navigate('/catalog');
                }}
                className="bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.14em] px-8 py-3.5 hover:bg-[#333333] transition-colors"
              >
                Explore Catalog
              </button>
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#E5E0D8]">
                {items.map((item) => (
                  <div
                    key={`${item.productId}-${item.color}-${item.size}`}
                    className="py-6 flex gap-4"
                  >
                    <div className="w-24 aspect-[3/4] bg-[#EFEEEB] shrink-0 overflow-hidden border border-[#E5E0D8]">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.title}
                          onError={handleImageError}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-[16px] text-[#1A1A1A] leading-snug">
                            {item.title}
                          </h3>
                          <span className="font-body-md text-[#1A1A1A] tabular-nums shrink-0">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </div>
                        <p className="font-caption uppercase text-[#666666] tracking-[0.12em] mt-1">
                          Color: {item.color} &nbsp;|&nbsp; Size: {item.size}
                        </p>
                      </div>

                      <div className="flex items-center justify-between mt-4">
                        <div className="inline-flex items-center border border-[#E5E0D8] bg-[#FAF9F6]">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.color,
                                item.size,
                                -1
                              )
                            }
                            className="w-7 h-7 flex items-center justify-center text-[#1A1A1A] hover:bg-[#EFEEEB] transition-colors"
                          >
                            <Minus className="w-3 h-3" strokeWidth={1.35} />
                          </button>
                          <span className="w-8 text-center font-body-md text-[#1A1A1A] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.color,
                                item.size,
                                1
                              )
                            }
                            className="w-7 h-7 flex items-center justify-center text-[#1A1A1A] hover:bg-[#EFEEEB] transition-colors"
                          >
                            <Plus className="w-3 h-3" strokeWidth={1.35} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(item.productId, item.color, item.size)
                          }
                          className="font-caption uppercase text-[#666666] hover:text-[#1A1A1A] underline underline-offset-4 transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code Toggle */}
              <div className="border-t border-b border-[#E5E0D8] py-4 mb-4">
                <button
                  type="button"
                  onClick={() => setPromoOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <span className="font-label-sm uppercase text-[#1A1A1A] tracking-[0.16em]">
                    Add Promo Code
                  </span>
                  {promoOpen ? (
                    <Minus className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.35} />
                  ) : (
                    <Plus className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.35} />
                  )}
                </button>

                {(promoOpen || appliedCoupon) && (
                  <div className="mt-3">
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
                      <form onSubmit={handlePromoSubmit} className="flex gap-3">
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          placeholder="ATELIER10 OR WELCOME15"
                          className="flex-1 bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-caption uppercase tracking-[0.12em] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={validatingPromo}
                          className="font-caption uppercase tracking-[0.14em] border border-[#1A1A1A] px-3 py-1 hover:bg-[#1A1A1A] hover:text-[#FAF9F6] transition-colors disabled:opacity-50"
                        >
                          {validatingPromo ? '...' : 'Apply'}
                        </button>
                      </form>
                    )}

                    {promoError && (
                      <p className="font-caption text-[#BA1A1A] mt-2">
                        {promoError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Sticky Footer */}
        {items.length > 0 && (
          <div className="px-7 py-6 border-t border-[#E5E0D8] bg-[#FAF9F6]">
            <div className="space-y-2 mb-5">
              <div className="flex justify-between font-body-md text-[#1A1A1A]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(subtotal)}</span>
              </div>
              {appliedCoupon && discountAmount > 0 && (
                <div className="flex justify-between font-body-md text-[#444748]">
                  <span>Promo ({appliedCoupon.code})</span>
                  <span className="tabular-nums">−{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-body-md text-[#666666]">
                <span>White-Glove Courier</span>
                <span>Complimentary</span>
              </div>
              <div className="pt-3 border-t border-[#E5E0D8] flex items-baseline justify-between">
                <div>
                  <span className="font-body-md font-medium text-[#1A1A1A] block">
                    Estimated Total
                  </span>
                  <span className="font-caption text-[#666666]">
                    Incl. all duties &amp; taxes
                  </span>
                </div>
                <span className="font-body-lg font-medium text-[#1A1A1A] tabular-nums">
                  {formatINR(finalTotal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.16em] py-4 hover:bg-[#333333] transition-colors"
            >
              Proceed to Checkout
            </button>
            <p className="text-center font-caption text-[#666666] mt-3">
              Complimentary 7-day exchange &amp; refund • Archival garment bag included.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};

export default CartDrawer;
