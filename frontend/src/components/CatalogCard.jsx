import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import {
  formatINR,
  getColorGalleryImages,
  getProductColorOptions,
  getTotalStock,
  handleImageError,
  PLACEHOLDER_IMAGE_URL,
  shouldShowColorSwatches,
} from '../utils/format';
import { useAuth } from '../context/AuthContext';

const deriveFabricOrFitBadge = (product) => {
  if (!product) return null;
  const totalStock = getTotalStock(product.variants);
  if (totalStock === 0) return 'ARCHIVED';

  const haystack = `${product.title || ''} ${product.compositionAndCare || ''} ${
    product.description || ''
  }`.toLowerCase();

  if (/cashmere/.test(haystack)) return 'GRADE-A CASHMERE';
  if (/mulberry silk|silk-wool|silk/.test(haystack)) return 'SILK BLEND';
  if (/linen|flax/.test(haystack)) return 'LINEN BLEND';
  if (/merino/.test(haystack)) return 'MERINO WOOL';
  if (/virgin wool/.test(haystack)) return 'VIRGIN WOOL';
  if (/supima|pima/.test(haystack)) return 'SUPIMA COTTON';
  if (/organic cotton/.test(haystack)) return 'ORGANIC COTTON';
  if (/wide-leg|relaxed/.test(haystack)) return 'RELAXED FIT';
  if (/tailored|pleated|structured/.test(haystack)) return 'TAILORED FIT';
  if (product.isFeatured) return 'NEW EDITION';
  return null;
};

const CatalogCard = ({ product }) => {
  const { user, isAuthenticated, toggleWishlist } = useAuth();
  const navigate = useNavigate();

  const colors = getProductColorOptions(product);
  const showSwatches = shouldShowColorSwatches(product);
  const [selectedColor, setSelectedColor] = useState(colors[0]?.color || '');
  const [hoveredColor, setHoveredColor] = useState('');

  const activeColorName = hoveredColor || selectedColor || colors[0]?.color;
  const activeColorOption = colors.find(
    (c) => c.color.toLowerCase() === String(activeColorName || '').toLowerCase()
  );
  const gallery = getColorGalleryImages(
    product,
    activeColorName,
    activeColorOption?.colorHex || ''
  );

  const primaryImage =
    gallery[0] ||
    product.images?.[0]?.url ||
    product.image ||
    PLACEHOLDER_IMAGE_URL;
  const secondaryImage = gallery[1] || null;
  const fabricBadge = deriveFabricOrFitBadge(product);

  const isWishlisted = user?.wishlist?.some(
    (item) => (typeof item === 'string' ? item : item._id) === product._id
  );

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

  return (
    <article className="group flex flex-col">
      <Link
        to={`/product/${product.slug}`}
        className="relative block w-full aspect-[3/4] bg-[#EFEEEB] overflow-hidden border border-[#E5E0D8]"
      >
        <img
          src={primaryImage}
          alt={
            activeColorName
              ? `${product.title} — ${activeColorName}`
              : product.title
          }
          loading="lazy"
          onError={handleImageError}
          className={`w-full h-full object-cover object-center transition-all duration-500 ease-out ${
            secondaryImage
              ? 'lg:group-hover:opacity-0'
              : 'group-hover:scale-[1.03]'
          }`}
        />

        {secondaryImage && (
          <img
            src={secondaryImage}
            alt={`${product.title} alternate view`}
            loading="lazy"
            onError={handleImageError}
            className="hidden lg:block absolute inset-0 w-full h-full object-cover object-center opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
          />
        )}

        {fabricBadge && (
          <span className="absolute top-2.5 left-2.5 bg-[#FAF9F6]/95 px-2 py-0.5 lg:px-2.5 lg:py-1 font-caption text-[9px] lg:text-[10px] uppercase tracking-[0.14em] text-[#1A1A1A] border border-[#E5E0D8]/70">
            {fabricBadge}
          </span>
        )}

        {/* Desktop top-right circular Wishlist button */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
          className={`hidden lg:flex absolute top-3 right-3 w-8 h-8 rounded-full items-center justify-center transition-all border ${
            isWishlisted
              ? 'bg-[#1A1A1A] border-[#1A1A1A] text-[#FAF9F6] opacity-100'
              : 'bg-[#FAF9F6]/90 border-[#E5E0D8] text-[#1A1A1A] opacity-90 hover:bg-[#1A1A1A] hover:text-white hover:border-[#1A1A1A]'
          }`}
        >
          <Heart
            className="w-3.5 h-3.5"
            strokeWidth={1.35}
            fill={isWishlisted ? 'currentColor' : 'none'}
          />
        </button>
      </Link>

      {/* Card Footer */}
      <div className="pt-2.5 lg:pt-3.5 flex flex-col gap-1">
        {/* Title + Mobile Inline Heart Icon */}
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/product/${product.slug}`}
            className="font-body-md text-[13px] lg:text-[14px] font-medium text-[#1A1A1A] leading-snug line-clamp-1 hover:opacity-70 transition-opacity"
          >
            {product.title}
          </Link>
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={
              isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'
            }
            className="lg:hidden text-[#1A1A1A] p-0.5 shrink-0"
          >
            <Heart
              className="w-4 h-4"
              strokeWidth={1.35}
              fill={isWishlisted ? '#1A1A1A' : 'none'}
            />
          </button>
        </div>

        {/* Sub-category label */}
        <span className="font-caption uppercase tracking-[0.12em] text-[#666666] text-[10px] truncate">
          {product.department ? `${product.department} • ` : ''}
          {product.category}
        </span>

        {/* Price + Interactive Color Variant Swatches */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="font-body-md text-[13px] lg:text-[14px] text-[#1A1A1A] tabular-nums">
            {formatINR(product.price)}
          </span>

          {showSwatches && (
            <div className="flex items-center gap-1.5 shrink-0">
              {colors.slice(0, 5).map((c) => {
                const isSelected =
                  String(selectedColor || colors[0]?.color || '').toLowerCase() ===
                  c.color.toLowerCase();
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
                    className={`w-3 h-3 lg:w-3.5 lg:h-3.5 rounded-full border border-[#B8B4AC] transition-all ${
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
    </article>
  );
};

export default CatalogCard;
