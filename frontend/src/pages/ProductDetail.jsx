import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  ChevronDown,
  Heart,
  MapPin,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import api from '../utils/api';
import {
  formatINR,
  getColorGalleryImages,
  getProductColorOptions,
  getProductSizes,
  handleImageError,
  PLACEHOLDER_IMAGE_URL,
  shouldShowColorSwatches,
} from '../utils/format';
import {
  calculateDeliveryEstimate,
  getISTCutoffStatus,
  isValidIndianPincode,
  PINCODE_STORAGE_KEY,
} from '../utils/delivery';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import SizeGuideModal from '../components/SizeGuideModal';
import FrequentlyBoughtTogether from '../components/FrequentlyBoughtTogether';
import YouMayAlsoLike from '../components/YouMayAlsoLike';
import RecentlyViewed from '../components/RecentlyViewed';
import { recordRecentlyViewed } from '../utils/recentlyViewed';

const ProductDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user, isAuthenticated, toggleWishlist } = useAuth();

  const [product, setProduct] = useState(null);
  const [fbtProducts, setFbtProducts] = useState([]);
  const [youMayAlsoLike, setYouMayAlsoLike] = useState([]);
  const [recsLoading, setRecsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedColor, setSelectedColor] = useState('');
  const [hoveredColor, setHoveredColor] = useState('');
  const [currentGalleryImages, setCurrentGalleryImages] = useState([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [openAccordion, setOpenAccordion] = useState('composition');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Pincode & Estimated Delivery state
  const [pincodeInput, setPincodeInput] = useState(() => {
    try {
      return localStorage.getItem(PINCODE_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [checkedPincode, setCheckedPincode] = useState(() => {
    try {
      const saved = localStorage.getItem(PINCODE_STORAGE_KEY) || '';
      return isValidIndianPincode(saved) ? saved : '';
    } catch {
      return '';
    }
  });
  const [pincodeError, setPincodeError] = useState('');

  const deliveryEstimate = useMemo(
    () => (checkedPincode ? calculateDeliveryEstimate(checkedPincode) : null),
    [checkedPincode]
  );
  const cutoffStatus = useMemo(() => getISTCutoffStatus(), []);

  const handleCheckPincode = (e) => {
    e.preventDefault();
    const clean = pincodeInput.trim();
    if (!isValidIndianPincode(clean)) {
      setPincodeError('Please enter a valid 6-digit Indian pincode.');
      return;
    }
    setPincodeError('');
    setCheckedPincode(clean);
    try {
      localStorage.setItem(PINCODE_STORAGE_KEY, clean);
    } catch {
      // Ignore storage quota errors
    }
  };

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewFit, setReviewFit] = useState('True to Size');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/products/${slug}`);
        const prod = data.product;
        setProduct(prod);

        const colors = getProductColorOptions(prod);
        const preferredColor =
          prod.colorVariants?.[0]?.colorName ||
          prod.variants?.find((v) => v.stock > 0)?.color ||
          colors[0]?.color ||
          '';
        const matchingSizeVariant =
          prod.variants?.find(
            (v) =>
              v.color.toLowerCase() === preferredColor.toLowerCase() &&
              v.stock > 0
          ) ||
          prod.variants?.find((v) => v.stock > 0) ||
          prod.variants?.[0];
        const initialColor = preferredColor || matchingSizeVariant?.color || '';
        const initialHex =
          colors.find(
            (c) => c.color.toLowerCase() === initialColor.toLowerCase()
          )?.colorHex || '';
        setSelectedColor(initialColor);
        setCurrentGalleryImages(
          getColorGalleryImages(prod, initialColor, initialHex)
        );
        setActiveImageIndex(0);
        const productSizeList = getProductSizes(prod);
        const isOnlyOneSize =
          productSizeList.length === 1 && productSizeList[0] === 'ONE SIZE';
        setSelectedSize(
          isOnlyOneSize ? 'ONE SIZE' : matchingSizeVariant?.size || ''
        );

        recordRecentlyViewed(prod);

        setRecsLoading(true);
        try {
          const recsRes = await api.get(`/products/${prod._id}/recommendations`);
          setFbtProducts(recsRes.data?.frequentlyBoughtTogether || []);
          setYouMayAlsoLike(recsRes.data?.youMayAlsoLike || []);
        } catch (recErr) {
          console.error('Failed to load recommendations:', recErr);
          setFbtProducts([]);
          setYouMayAlsoLike([]);
        } finally {
          setRecsLoading(false);
        }
      } catch (err) {
        console.error('Failed to load product detail:', err);
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
    window.scrollTo(0, 0);
  }, [slug]);

  const colors = useMemo(
    () => getProductColorOptions(product),
    [product]
  );
  const showSwatches = useMemo(
    () => shouldShowColorSwatches(product),
    [product]
  );

  const selectedColorOption = useMemo(
    () =>
      colors.find(
        (c) => c.color.toLowerCase() === String(selectedColor || '').toLowerCase()
      ) || null,
    [colors, selectedColor]
  );

  const galleryImages = useMemo(() => {
    if (currentGalleryImages.length > 0) return currentGalleryImages;
    return getColorGalleryImages(
      product,
      selectedColor,
      selectedColorOption?.colorHex || ''
    );
  }, [currentGalleryImages, product, selectedColor, selectedColorOption]);

  const productSizes = useMemo(() => getProductSizes(product), [product]);
  const isSingleOneSize =
    productSizes.length === 1 && productSizes[0] === 'ONE SIZE';

  const sizeAvailability = useMemo(() => {
    const map = {};
    productSizes.forEach((s) => {
      const match = product?.variants?.find(
        (v) =>
          v.color.toLowerCase() === String(selectedColor || '').toLowerCase() &&
          String(v.size || '').trim().toUpperCase() === s
      );
      map[s] = match ? match.stock : 0;
    });
    return map;
  }, [product, productSizes, selectedColor]);

  const activeVariantStock = selectedSize
    ? sizeAvailability[selectedSize] || 0
    : 0;

  const handleColorSelect = (colorInput) => {
    const colorName =
      typeof colorInput === 'string' ? colorInput : colorInput?.color || '';
    const option =
      typeof colorInput === 'object' && colorInput !== null
        ? colorInput
        : colors.find(
            (c) =>
              c.color.toLowerCase() === String(colorName).trim().toLowerCase()
          );

    const resolvedName = option?.color || colorName;
    const resolvedHex = option?.colorHex || '';

    setSelectedColor(resolvedName);
    setCurrentGalleryImages(
      getColorGalleryImages(product, resolvedName, resolvedHex)
    );
    setActiveImageIndex(0);

    if (isSingleOneSize) {
      setSelectedSize('ONE SIZE');
      return;
    }

    const matchingForColor = product?.variants?.filter(
      (v) =>
        v.color.toLowerCase() === String(resolvedName || '').toLowerCase() &&
        v.stock > 0
    );
    if (
      !matchingForColor?.some(
        (v) =>
          String(v.size || '').trim().toUpperCase() ===
          String(selectedSize || '').trim().toUpperCase()
      )
    ) {
      setSelectedSize(matchingForColor?.[0]?.size || '');
    }
  };

  const handleAddToBag = () => {
    if (!product || !selectedColor || !selectedSize || activeVariantStock <= 0) {
      return;
    }
    const primaryColorImage =
      galleryImages[0] || product.images?.[0]?.url || product.image || '';
    addToCart(
      product,
      selectedColor,
      selectedSize,
      1,
      primaryColorImage,
      selectedColorOption?.colorHex || ''
    );
  };

  const isWishlisted = user?.wishlist?.some(
    (item) => (typeof item === 'string' ? item : item._id) === product?._id
  );

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    await toggleWishlist(product._id);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setReviewError('');
    setReviewSuccess('');
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/products/${product._id}/reviews`, {
        rating: reviewRating,
        fitFeedback: reviewFit,
        comment: reviewComment.trim(),
      });
      setProduct(data.product);
      setReviewComment('');
      setReviewSuccess('Thank you. Your fit review has been recorded.');
    } catch (err) {
      setReviewError(
        err.response?.data?.message || 'Unable to submit review.'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="px-5 lg:px-12 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7 aspect-[3/4] bg-[#EFEEEB] animate-pulse" />
        <div className="lg:col-span-5 space-y-4">
          <div className="h-8 bg-[#E9E8E5] w-3/4 animate-pulse" />
          <div className="h-6 bg-[#EFEEEB] w-1/3 animate-pulse" />
          <div className="h-32 bg-[#EFEEEB] w-full animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="px-5 lg:px-12 py-24 text-center">
        <h1 className="font-headline-lg text-[#1A1A1A] mb-3">
          Piece Not Found
        </h1>
        <p className="font-body-md text-[#666666] mb-6">
          This garment may have been archived from the current season.
        </p>
        <Link
          to="/catalog"
          className="inline-block bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.16em] px-8 py-4"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const displayGallery = galleryImages.length
    ? galleryImages
    : [PLACEHOLDER_IMAGE_URL];
  const safeImageIndex =
    activeImageIndex < displayGallery.length ? activeImageIndex : 0;
  const activeMainImage = displayGallery[safeImageIndex];

  return (
    <div className="flex flex-col w-full bg-[#FAF9F6]">
      {/* Provenance Ticker */}
      <div className="w-full bg-[#F4F3F1] px-5 lg:px-12 py-2.5 flex items-center justify-between text-[#666666] font-caption uppercase tracking-[0.16em] border-b border-[#E5E0D8]">
        <div className="flex items-center gap-3">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#1A1A1A]" />
          <span>Autumn / Winter Permanent Collection</span>
          <span className="hidden md:inline">|</span>
          <span className="hidden md:inline text-[#1A1A1A]">
            {product.category}
          </span>
        </div>
        <div className="flex items-center gap-6">
          <span className="hidden sm:inline">Origin: Biella, Piedmont</span>
          <span className="text-[#1A1A1A] font-medium">
            Bespoke Atelier Courier
          </span>
        </div>
      </div>

      {/* Main 60/40 Split */}
      <section className="w-full px-5 lg:px-12 pt-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column (7 cols): Multi-Image Gallery per Selected Color */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Main Active Preview Image */}
            <div className="relative w-full bg-[#FFFFFF] border border-[#E5E0D8] overflow-hidden group">
              <span className="absolute top-4 left-4 z-10 font-caption tracking-[0.16em] uppercase bg-[#FAF9F6]/90 px-2.5 py-1 text-[#1A1A1A] backdrop-blur-sm">
                Figure 0{safeImageIndex + 1} /{' '}
                {selectedColor || (safeImageIndex === 0 ? 'Profile Silhouette' : 'Atelier Detail')}
              </span>
              <img
                key={`${selectedColor}-${activeMainImage}`}
                src={activeMainImage}
                alt={`${product.title} ${selectedColor ? `in ${selectedColor}` : ''} view ${safeImageIndex + 1}`}
                onError={handleImageError}
                className="w-full aspect-[3/4] object-cover transition-opacity duration-500 ease-out group-hover:scale-[1.01]"
              />
            </div>

            {/* Thumbnail Strip for Active Color */}
            {displayGallery.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-6 gap-3">
                {displayGallery.map((imgUrl, idx) => {
                  const isThumbActive = idx === safeImageIndex;
                  return (
                    <button
                      key={`${selectedColor}-thumb-${idx}-${imgUrl}`}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      onMouseEnter={() => setActiveImageIndex(idx)}
                      aria-label={`View angle ${idx + 1}${selectedColor ? ` in ${selectedColor}` : ''}`}
                      className={`relative aspect-[3/4] bg-[#EFEEEB] overflow-hidden border transition-all ${
                        isThumbActive
                          ? 'border-[#1A1A1A] ring-1 ring-[#1A1A1A]'
                          : 'border-[#E5E0D8] opacity-75 hover:opacity-100 hover:border-[#8A857C]'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.title} thumbnail ${idx + 1}`}
                        onError={handleImageError}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between text-[#666666] font-caption uppercase tracking-[0.14em] py-4 border-t border-[#E5E0D8]">
              <span>Photographed at Salone di Como / Studio Archives</span>
              <span>Series Catalogue No. 04</span>
            </div>
          </div>

          {/* Right Column (5 cols): Sticky Purchase Console */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 flex flex-col gap-6 self-start">
            <div className="flex flex-col gap-2">
              <nav className="flex items-center flex-wrap gap-2 font-caption uppercase tracking-[0.16em] text-[#666666]">
                <Link to="/catalog" className="hover:text-[#1A1A1A]">
                  Collections
                </Link>
                {product.department && (
                  <>
                    <span>/</span>
                    <Link
                      to={`/catalog?department=${product.department}`}
                      className="hover:text-[#1A1A1A]"
                    >
                      {product.department}
                    </Link>
                  </>
                )}
                <span>/</span>
                <Link
                  to={
                    product.department
                      ? `/catalog?department=${product.department}&category=${encodeURIComponent(product.category)}`
                      : `/catalog?category=${encodeURIComponent(product.category)}`
                  }
                  className="hover:text-[#1A1A1A]"
                >
                  {product.category}
                </Link>
                <span>/</span>
                <span className="text-[#1A1A1A] font-medium">Edition 04</span>
              </nav>
              <div className="mt-1">
                <span className="inline-block py-0.5 px-2.5 bg-[#E9E8E5] text-[#1A1A1A] font-label-sm uppercase tracking-[0.16em]">
                  Archive Series 04 — Milan Atelier
                </span>
              </div>
            </div>

            {/* Title & Price */}
            <div className="flex flex-col gap-2 border-b border-[#E5E0D8] pb-6">
              <h1 className="font-headline-lg text-[#1A1A1A] leading-tight">
                {product.title}
              </h1>
              <div className="flex items-baseline justify-between pt-2">
                <span className="font-body-lg text-[#1A1A1A] font-medium tabular-nums">
                  {formatINR(product.price)}
                </span>
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666]">
                  Incl. of all duties &amp; taxes
                </span>
              </div>
            </div>

            {/* Description */}
            <p className="font-body-md text-[#444748] leading-relaxed">
              {product.description}
            </p>

            {/* Color Selection */}
            {showSwatches && (
              <div className="flex flex-col gap-3 border-t border-[#E5E0D8] pt-6">
                <div className="flex items-center justify-between font-label-lg tracking-[0.14em] uppercase">
                  <span className="text-[#1A1A1A]">
                    Color:{' '}
                    <span className="text-[#666666] font-normal">
                      {hoveredColor || selectedColor}
                    </span>
                  </span>
                  <span className="font-caption text-[#666666] tracking-[0.14em]">
                    {colors.length} Archive {colors.length === 1 ? 'Hue' : 'Hues'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {colors.map((c) => {
                    const active =
                      c.color.toLowerCase() ===
                      String(selectedColor || '').toLowerCase();
                    return (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => handleColorSelect(c)}
                        onMouseEnter={() => setHoveredColor(c.color)}
                        onMouseLeave={() => setHoveredColor('')}
                        title={c.color}
                        aria-label={`Color ${c.color}`}
                        className={`group/swatch relative w-8 h-8 rounded-full p-0.5 transition-all outline-none ${
                          active
                            ? 'ring-1 ring-[#1A1A1A] ring-offset-2 ring-offset-[#FAF9F6]'
                            : 'hover:ring-1 hover:ring-[#747878] ring-offset-2 ring-offset-[#FAF9F6]'
                        }`}
                      >
                        <span
                          className="block w-full h-full rounded-full border border-[#B8B4AC]"
                          style={{ backgroundColor: c.colorHex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selection */}
            <div className="flex flex-col gap-3 border-t border-[#E5E0D8] pt-6">
              <div className="flex items-center justify-between">
                <span className="font-label-lg uppercase tracking-[0.14em] text-[#1A1A1A]">
                  Select Size
                </span>
                {!isSingleOneSize && (
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 font-caption uppercase tracking-[0.14em] text-[#1A1A1A] underline underline-offset-4 hover:opacity-60"
                  >
                    <Ruler className="w-3.5 h-3.5" strokeWidth={1.35} />
                    Size Guide &amp; Fit Assistance
                  </button>
                )}
              </div>

              <div
                className={
                  isSingleOneSize
                    ? 'flex flex-wrap gap-2'
                    : productSizes.length >= 6
                    ? 'grid grid-cols-3 sm:grid-cols-6 gap-2'
                    : 'grid grid-cols-5 gap-2'
                }
              >
                {productSizes.map((s) => {
                  const stock = sizeAvailability[s] || 0;
                  const disabled = stock <= 0;
                  const active = selectedSize === s && !disabled;

                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedSize(s)}
                      className={`h-11 ${
                        isSingleOneSize ? 'px-6' : 'px-2'
                      } whitespace-nowrap font-label-sm uppercase tracking-[0.14em] border transition-colors ${
                        disabled
                          ? 'size-disabled border-[#E5E0D8] text-[#A09B93] cursor-not-allowed bg-[#FAF9F6]'
                          : active
                          ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                          : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#E5E0D8] hover:border-[#1A1A1A]'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>

              <p className="font-caption uppercase tracking-[0.12em] text-[#666666]">
                {activeVariantStock > 0
                  ? activeVariantStock <= 4
                    ? `Limited Archive Availability — Only ${activeVariantStock} left${
                        showSwatches && selectedColor ? ` in ${selectedColor}` : ''
                      } (${selectedSize})`
                    : `In Stock — ${activeVariantStock} pieces available${
                        showSwatches && selectedColor ? ` in ${selectedColor}` : ''
                      } (${selectedSize})`
                  : 'Select an available size above'}
              </p>
            </div>

            {/* Primary CTA + Wishlist */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={!selectedSize || activeVariantStock <= 0}
                onClick={handleAddToBag}
                className="flex-1 bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.16em] py-4 px-6 flex items-center justify-between hover:bg-[#333333] transition-colors disabled:bg-[#8A857C] disabled:cursor-not-allowed"
              >
                <span>
                  {activeVariantStock > 0 ? 'Add to Bag' : 'Unavailable'}
                </span>
                <span className="tabular-nums">{formatINR(product.price)}</span>
              </button>

              <button
                type="button"
                onClick={handleWishlist}
                aria-label="Save to Wishlist"
                className="w-14 border border-[#1A1A1A] flex items-center justify-center text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white transition-colors"
              >
                <Heart
                  className="w-4 h-4"
                  strokeWidth={1.35}
                  fill={isWishlisted ? 'currentColor' : 'none'}
                />
              </button>
            </div>

            {/* Delivery Estimate & Pincode Availability */}
            <div className="border border-[#E5E0D8] bg-[#FFFFFF] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A]">
                  <MapPin className="w-3.5 h-3.5 text-[#1A1A1A]" strokeWidth={1.35} />
                  <span>Delivery &amp; Pincode Availability</span>
                </div>
                {deliveryEstimate && (
                  <span className="font-caption uppercase tracking-[0.12em] text-[#666666]">
                    {deliveryEstimate.isFastZone ? 'Priority Zone' : 'Standard'}
                  </span>
                )}
              </div>

              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincodeInput}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setPincodeInput(digits);
                    if (pincodeError) setPincodeError('');
                  }}
                  placeholder="Enter 6-digit pincode (e.g. 400001)"
                  aria-label="Delivery Pincode"
                  className="flex-1 bg-[#FAF9F6] border border-[#E5E0D8] focus:border-[#1A1A1A] px-3 py-2 font-body-md text-xs tracking-[0.08em] focus:outline-none tabular-nums"
                />
                <button
                  type="submit"
                  className="px-4 py-2 border border-[#1A1A1A] bg-[#FAF9F6] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#FAF9F6] transition-colors font-caption uppercase tracking-[0.16em] shrink-0"
                >
                  Check
                </button>
              </form>

              {pincodeError && (
                <p className="font-caption text-[#BA1A1A]">{pincodeError}</p>
              )}

              {deliveryEstimate ? (
                <div className="pt-2 border-t border-[#E5E0D8] space-y-1.5">
                  <div className="flex items-start gap-2 text-[#1A1A1A]">
                    <Truck
                      className="w-4 h-4 shrink-0 mt-0.5 text-[#1A1A1A]"
                      strokeWidth={1.35}
                    />
                    <p className="font-body-md text-xs text-[#1A1A1A]">
                      Estimated Delivery by{' '}
                      <span className="font-medium underline underline-offset-4">
                        {deliveryEstimate.dateRangeLabel}
                      </span>{' '}
                      <span className="text-[#666666]">
                        ({deliveryEstimate.minDays}–{deliveryEstimate.maxDays} business days)
                      </span>
                    </p>
                  </div>
                  <p className="font-caption text-[#666666] pl-6">
                    Order before 6:00 PM IST for same-day dispatch •{' '}
                    <span className="text-[#1A1A1A]">
                      {deliveryEstimate.cutoff.countdownText}
                    </span>
                  </p>
                  <p className="font-caption uppercase tracking-[0.12em] text-[#444748] pl-6">
                    Free Standard Delivery • Cash on Delivery Available
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="font-caption text-[#666666]">
                    Order before 6:00 PM IST for same-day dispatch • {cutoffStatus.countdownText}
                  </p>
                  <p className="font-caption uppercase tracking-[0.12em] text-[#444748]">
                    Free Standard Delivery • Cash on Delivery Available
                  </p>
                </div>
              )}
            </div>

            {/* 3 Value Pillars */}
            <div className="grid grid-cols-3 gap-3 py-4 border-y border-[#E5E0D8] text-center">
              <div className="flex flex-col items-center gap-1.5">
                <Award className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.25} />
                <span className="font-caption uppercase tracking-[0.12em] text-[#666666]">
                  Archival Quality
                </span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.25} />
                <span className="font-caption uppercase tracking-[0.12em] text-[#666666]">
                  White-Glove Transit
                </span>
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <RefreshCw
                  className="w-4 h-4 text-[#1A1A1A]"
                  strokeWidth={1.25}
                />
                <span className="font-caption uppercase tracking-[0.12em] text-[#666666]">
                  7-Day Exchange &amp; Refund
                </span>
              </div>
            </div>

            {/* Accordions */}
            <div className="divide-y divide-[#E5E0D8] border-b border-[#E5E0D8]">
              {[
                {
                  key: 'composition',
                  title: 'Composition & Care',
                  body:
                    product.compositionAndCare ||
                    '100% Natural Atelier Fiber. Store folded or on cedar hanger. Specialist dry clean only.',
                },
                {
                  key: 'shipping',
                  title: 'Shipping, 7-Day Exchange & Refund Policy',
                  points: [
                    {
                      label: '7-Day Exchange & Refund Window',
                      text: 'Easy size/color exchange or full refund within 7 days of delivery.',
                    },
                    {
                      label: 'Condition Requirement',
                      text: 'Garments must be unworn, unwashed, with original ATELIER tags and packaging intact.',
                    },
                    {
                      label: 'Refund Timeline',
                      text: 'Prepaid (Razorpay) refunds are credited back to the original payment method within 5–7 business days after pickup verification; COD refunds are processed via bank transfer/UPI.',
                    },
                    {
                      label: 'Complimentary Doorstep Pickup',
                      text: 'Free reverse pickup across serviceable pincodes.',
                    },
                  ],
                },
                {
                  key: 'traceability',
                  title: 'Sustainability & Traceability',
                  body: 'Woven in certified family-owned mills with full batch traceability, zero synthetic fillers, and natural horn or corozo fastenings.',
                },
              ].map((section) => {
                const isOpen = openAccordion === section.key;
                return (
                  <div key={section.key} className="py-4">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenAccordion(isOpen ? null : section.key)
                      }
                      className="w-full flex items-center justify-between text-left"
                    >
                      <span className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A]">
                        {section.title}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#1A1A1A] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        strokeWidth={1.35}
                      />
                    </button>
                    {isOpen &&
                      (Array.isArray(section.points) ? (
                        <ul className="mt-3 space-y-2.5 font-body-md text-[#666666] leading-relaxed">
                          {section.points.map((pt) => (
                            <li
                              key={pt.label}
                              className="flex items-start gap-2.5"
                            >
                              <span className="mt-2 w-1 h-1 bg-[#1A1A1A] shrink-0" />
                              <span>
                                <strong className="font-medium text-[#1A1A1A]">
                                  {pt.label}:
                                </strong>{' '}
                                {pt.text}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 font-body-md text-[#666666] leading-relaxed">
                          {section.body}
                        </p>
                      ))}
                  </div>
                );
              })}
            </div>

            {/* Atelier Concierge */}
            <div className="bg-[#F4F3F1] border border-[#E5E0D8] p-5 flex items-start gap-3.5">
              <ShieldCheck
                className="w-5 h-5 text-[#1A1A1A] shrink-0 mt-0.5"
                strokeWidth={1.35}
              />
              <div>
                <span className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] block mb-1">
                  Atelier Concierge
                </span>
                <p className="font-body-md text-[#666666] mb-2">
                  Require bespoke garment measurements or silhouette advice?
                  Connect with our Private Client Advisor.
                </p>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="font-caption uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-0.5 hover:opacity-60"
                >
                  Inspect Measurements →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Bought Together / Complete The Look */}
      <FrequentlyBoughtTogether
        currentProduct={product}
        currentSelection={{
          color: selectedColor,
          colorHex: selectedColorOption?.colorHex || '',
          size: selectedSize,
          image: galleryImages[0] || '',
        }}
        companionProducts={fbtProducts}
        loading={recsLoading}
      />

      {/* Customer Reviews & Verified Fit Section */}
      <section className="w-full px-5 lg:px-12 py-16 border-t border-[#E5E0D8] bg-[#FAF9F6]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left: Summary & Fit Consensus + Submission Form */}
          <div className="lg:col-span-5 space-y-8">
            <div className="border-b border-[#E5E0D8] pb-6">
              <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-2">
                Verified Client Feedback
              </span>
              <h2 className="font-headline-lg text-[#1A1A1A]">
                Customer Reviews &amp; Fit
              </h2>
              <div className="flex items-center gap-4 mt-4">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className="w-4 h-4 text-[#1A1A1A]"
                      strokeWidth={1.35}
                      fill={
                        star <= Math.round(product.averageRating || 0)
                          ? '#1A1A1A'
                          : 'none'
                      }
                    />
                  ))}
                </div>
                <span className="font-body-md text-[#1A1A1A] tabular-nums">
                  {product.numReviews > 0
                    ? `${product.averageRating.toFixed(1)} / 5.0 (${product.numReviews} ${
                        product.numReviews === 1 ? 'Review' : 'Reviews'
                      })`
                    : 'No reviews yet'}
                </span>
              </div>
            </div>

            {/* Fit Consensus Bars */}
            <div className="bg-[#FFFFFF] border border-[#E5E0D8] p-6 space-y-3">
              <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-2">
                Silhouette Fit Consensus
              </span>
              {['Runs Small', 'True to Size', 'Runs Large'].map((fitLabel) => {
                const reviews = product.reviews || [];
                const count = reviews.filter(
                  (r) => r.fitFeedback === fitLabel
                ).length;
                const pct = reviews.length
                  ? Math.round((count / reviews.length) * 100)
                  : 0;
                return (
                  <div key={fitLabel}>
                    <div className="flex justify-between font-caption uppercase tracking-[0.14em] mb-1">
                      <span className="text-[#1A1A1A]">{fitLabel}</span>
                      <span className="text-[#666666] tabular-nums">
                        {pct}% ({count})
                      </span>
                    </div>
                    <div className="h-1 bg-[#EFEEEB] w-full">
                      <div
                        className="h-full bg-[#1A1A1A]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Submit Review Form */}
            <div className="bg-[#FFFFFF] border border-[#E5E0D8] p-6">
              <h3 className="font-headline-sm text-[#1A1A1A] mb-4">
                Share Your Fit Impression
              </h3>

              {!isAuthenticated ? (
                <div>
                  <p className="font-body-md text-[#666666] mb-4">
                    Sign in to submit a verified rating and silhouette fit
                    review.
                  </p>
                  <Link
                    to="/login"
                    className="inline-block border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#FAF9F6] transition-colors font-caption uppercase tracking-[0.16em] px-5 py-3"
                  >
                    Sign In to Review
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="space-y-5">
                  <div>
                    <span className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-2">
                      Rating
                    </span>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          aria-label={`Rate ${star} stars`}
                          className="p-0.5"
                        >
                          <Star
                            className="w-5 h-5 text-[#1A1A1A]"
                            strokeWidth={1.35}
                            fill={star <= reviewRating ? '#1A1A1A' : 'none'}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-2">
                      How Does It Fit?
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {['Runs Small', 'True to Size', 'Runs Large'].map(
                        (option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setReviewFit(option)}
                            className={`py-2 px-2 font-caption uppercase tracking-[0.12em] border transition-colors ${
                              reviewFit === option
                                ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                                : 'bg-[#FAF9F6] text-[#1A1A1A] border-[#E5E0D8] hover:border-[#1A1A1A]'
                            }`}
                          >
                            {option}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-1.5">
                      Review Note
                    </label>
                    <textarea
                      rows="3"
                      required
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Comment on fabric weight, drape, and sizing..."
                      className="w-full bg-transparent border border-[#E5E0D8] focus:border-[#1A1A1A] p-3 font-body-md focus:outline-none"
                    />
                  </div>

                  {reviewError && (
                    <p className="font-caption text-[#BA1A1A]">{reviewError}</p>
                  )}
                  {reviewSuccess && (
                    <p className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A]">
                      {reviewSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full bg-[#1A1A1A] text-[#FAF9F6] font-label-sm uppercase tracking-[0.16em] py-3.5 hover:bg-[#333333] transition-colors disabled:bg-[#747878]"
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right: Reviews Feed */}
          <div className="lg:col-span-7">
            {(product.reviews || []).length === 0 ? (
              <div className="border border-[#E5E0D8] bg-[#FFFFFF] p-12 text-center">
                <p className="font-serif text-xl text-[#1A1A1A] mb-2">
                  Be the first to review this piece.
                </p>
                <p className="font-body-md text-[#666666]">
                  Share how the cut, drape, and sizing align with your frame.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E5E0D8] border border-[#E5E0D8] bg-[#FFFFFF]">
                {product.reviews.map((rev) => (
                  <div key={rev._id} className="p-6 sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <div>
                        <p className="font-body-md font-medium text-[#1A1A1A]">
                          {rev.name}
                        </p>
                        <span className="font-caption uppercase tracking-[0.14em] text-[#666666]">
                          {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-0.5 border border-[#E5E0D8] bg-[#FAF9F6] font-caption uppercase tracking-[0.14em] text-[#1A1A1A]">
                          {rev.fitFeedback}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className="w-3.5 h-3.5 text-[#1A1A1A]"
                              strokeWidth={1.35}
                              fill={star <= rev.rating ? '#1A1A1A' : 'none'}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    <p className="font-body-md text-[#444748] leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* You May Also Like */}
      <YouMayAlsoLike products={youMayAlsoLike} loading={recsLoading} />

      {/* Recently Viewed Carousel */}
      <RecentlyViewed excludeProductId={product._id} refreshKey={product._id} />

      <SizeGuideModal
        isOpen={sizeGuideOpen && !isSingleOneSize}
        onClose={() => setSizeGuideOpen(false)}
        productTitle={product.title}
        productCategory={product.category}
        productSizes={productSizes}
      />
    </div>
  );
};

export default ProductDetail;
