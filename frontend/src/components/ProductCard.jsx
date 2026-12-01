import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import {
  formatINR,
  getColorGalleryImages,
  getProductColorOptions,
  getTotalStock,
  handleImageError,
  PLACEHOLDER_IMAGE_URL,
  shouldShowColorSwatches,
} from '../utils/format';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const ProductCard = ({ product, badgeLabel }) => {
  const { addToCart } = useCart();
  const { user, isAuthenticated, toggleWishlist } = useAuth();
  const navigate = useNavigate();

  const colors = getProductColorOptions(product);
  const showSwatches = shouldShowColorSwatches(product);
  const [selectedColor, setSelectedColor] = useState(colors[0]?.color || '');
  const [hoveredColor, setHoveredColor] = useState('');
  const totalStock = getTotalStock(product.variants);
  const displayColorName = hoveredColor || selectedColor || colors[0]?.color;
  const activeColorName = selectedColor || colors[0]?.color;
  const activeColorOption = colors.find(
    (c) => c.color.toLowerCase() === String(displayColorName || '').toLowerCase()
  );
  const previewImages = getColorGalleryImages(
    product,
    displayColorName,
    activeColorOption?.colorHex || ''
  );
  const cardImageUrl = previewImages[0] || product.images?.[0]?.url || product.image || PLACEHOLDER_IMAGE_URL;

  const firstAvailableVariant =
    product.variants?.find(
      (v) =>
        v.color.toLowerCase() === String(activeColorName || '').toLowerCase() &&
        v.stock > 0
    ) ||
    product.variants?.find((v) => v.stock > 0) ||
    product.variants?.[0];

  const isWishlisted = user?.wishlist?.some(
    (item) => (typeof item === 'string' ? item : item._id) === product._id
  );

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstAvailableVariant || firstAvailableVariant.stock <= 0) {
      navigate(`/product/${product.slug}`);
      return;
    }
    const chosenImages = getColorGalleryImages(product, firstAvailableVariant.color);
    const chosenOption = colors.find(
      (c) =>
        c.color.toLowerCase() ===
        String(firstAvailableVariant.color || '').toLowerCase()
    );
    addToCart(
      product,
      firstAvailableVariant.color,
      firstAvailableVariant.size,
      1,
      chosenImages[0] || cardImageUrl,
      chosenOption?.colorHex || firstAvailableVariant.colorHex || ''
    );
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      await toggleWishlist(product._id);
    } catch {
      // Handled gracefully
    }
  };

  const tag =
    badgeLabel ||
    (totalStock === 0
      ? 'ARCHIVED'
      : product.isFeatured
      ? 'NEW EDITION'
      : null);

  return (
    <div className="group flex flex-col">
      <Link
        to={`/product/${product.slug}`}
        className="relative block w-full aspect-[3/4] bg-[#EFEEEB] overflow-hidden border border-[#E5E0D8]"
      >
        <img
          src={cardImageUrl}
          alt={
            displayColorName
              ? `${product.title} — ${displayColorName}`
              : product.title
          }
          loading="lazy"
          onError={handleImageError}
          className="w-full h-full object-cover object-center transition-all duration-500 ease-out group-hover:scale-105"
        />

        {tag && (
          <span className="absolute top-3 left-3 bg-[#FAF9F6]/95 px-2.5 py-1 font-caption uppercase tracking-[0.16em] text-[#1A1A1A]">
            {tag}
          </span>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
          className={`absolute top-3 right-3 w-8 h-8 flex items-center justify-center transition-all ${
            isWishlisted
              ? 'bg-[#1A1A1A] text-[#FAF9F6] opacity-100'
              : 'bg-[#FAF9F6]/90 text-[#1A1A1A] opacity-0 group-hover:opacity-100 hover:bg-[#1A1A1A] hover:text-white'
          }`}
        >
          <Heart
            className="w-3.5 h-3.5"
            strokeWidth={1.35}
            fill={isWishlisted ? 'currentColor' : 'none'}
          />
        </button>

        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={totalStock === 0}
          className="absolute bottom-0 inset-x-0 bg-[#1A1A1A] text-white font-label-sm uppercase py-3 tracking-[0.18em] opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center gap-2 hover:bg-[#333333] disabled:bg-[#747878]"
        >
          <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.35} />
          <span>
            {totalStock === 0
              ? 'OUT OF STOCK'
              : `QUICK ADD (${firstAvailableVariant?.size || 'M'})`}
          </span>
        </button>
      </Link>

      <div className="pt-3.5 flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <Link
            to={`/product/${product.slug}`}
            className="font-body-md font-medium text-[#1A1A1A] truncate hover:opacity-70 transition-opacity"
          >
            {product.title}
          </Link>
          <span className="font-body-md text-[#1A1A1A] tabular-nums shrink-0">
            {formatINR(product.price)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="font-caption uppercase tracking-[0.12em] text-[#666666] truncate">
            {showSwatches
              ? `${hoveredColor || activeColorName || product.department || product.category} • ${product.category}`
              : `${product.department ? `${product.department} • ` : ''}${product.category}`}
          </span>
          {showSwatches && (
            <div className="flex items-center gap-1.5 shrink-0">
              {colors.map((c) => {
                const isSelected = activeColorName === c.color;
                return (
                  <button
                    key={c.color}
                    type="button"
                    title={c.color}
                    aria-label={`Select color ${c.color}`}
                    onMouseEnter={() => setHoveredColor(c.color)}
                    onMouseLeave={() => setHoveredColor('')}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedColor(c.color);
                    }}
                    className={`w-3.5 h-3.5 rounded-full border border-[#B8B4AC] transition-all ${
                      isSelected
                        ? 'ring-1 ring-[#1A1A1A] ring-offset-1 ring-offset-[#FAF9F6]'
                        : 'hover:ring-1 hover:ring-[#8A857C] ring-offset-1 ring-offset-[#FAF9F6]'
                    }`}
                    style={{ backgroundColor: c.colorHex }}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
