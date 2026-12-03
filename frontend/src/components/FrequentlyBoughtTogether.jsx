import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock, Plus, ShoppingBag } from 'lucide-react';
import {
  formatINR,
  getColorGalleryImages,
  getProductColorOptions,
  handleImageError,
  PLACEHOLDER_IMAGE_URL,
} from '../utils/format';
import { useCart } from '../context/CartContext';

const resolveDefaultCartSelection = (product, overrideSelection = null) => {
  if (!product) return null;
  const colors = getProductColorOptions(product);

  // Use explicit active selection from ProductDetail when in stock
  if (overrideSelection?.color && overrideSelection?.size) {
    const matchedVariant = product.variants?.find(
      (v) =>
        v.color.toLowerCase() ===
          String(overrideSelection.color).trim().toLowerCase() &&
        v.size === overrideSelection.size &&
        v.stock > 0
    );
    if (matchedVariant) {
      const imgs = getColorGalleryImages(
        product,
        overrideSelection.color,
        overrideSelection.colorHex || matchedVariant.colorHex || ''
      );
      return {
        color: overrideSelection.color,
        colorHex:
          overrideSelection.colorHex || matchedVariant.colorHex || '#1A1A1A',
        size: overrideSelection.size,
        image:
          overrideSelection.image ||
          imgs[0] ||
          product.images?.[0]?.url ||
          product.image ||
          PLACEHOLDER_IMAGE_URL,
        inStock: true,
      };
    }
  }

  const firstInStockVariant =
    product.variants?.find((v) => Number(v.stock) > 0) || product.variants?.[0];

  const resolvedColor =
    firstInStockVariant?.color ||
    product.colorVariants?.[0]?.colorName ||
    colors[0]?.color ||
    'Standard';

  const colorOption = colors.find(
    (c) => c.color.toLowerCase() === String(resolvedColor).toLowerCase()
  );
  const resolvedHex =
    colorOption?.colorHex || firstInStockVariant?.colorHex || '#1A1A1A';

  const gallery = getColorGalleryImages(product, resolvedColor, resolvedHex);
  const resolvedImage =
    gallery[0] ||
    product.colorVariants?.[0]?.images?.[0] ||
    product.images?.[0]?.url ||
    product.image ||
    PLACEHOLDER_IMAGE_URL;

  const resolvedSize = firstInStockVariant?.size || 'M';
  const inStock = Array.isArray(product.variants)
    ? product.variants.some((v) => Number(v.stock) > 0)
    : true;

  return {
    color: resolvedColor,
    colorHex: resolvedHex,
    size: resolvedSize,
    image: resolvedImage,
    inStock,
  };
};

const FrequentlyBoughtTogether = ({
  currentProduct,
  currentSelection,
  companionProducts = [],
  loading = false,
}) => {
  const { addToCart } = useCart();
  const [selectedCompanionIds, setSelectedCompanionIds] = useState([]);
  const [addedNotice, setAddedNotice] = useState(false);

  useEffect(() => {
    setSelectedCompanionIds(
      (companionProducts || []).map((item) => String(item._id))
    );
    setAddedNotice(false);
  }, [companionProducts, currentProduct?._id]);

  const toggleCompanion = (id) => {
    const strId = String(id);
    setSelectedCompanionIds((prev) =>
      prev.includes(strId) ? prev.filter((x) => x !== strId) : [...prev, strId]
    );
  };

  const currentResolved = useMemo(
    () => resolveDefaultCartSelection(currentProduct, currentSelection),
    [currentProduct, currentSelection]
  );

  const companionEntries = useMemo(
    () =>
      (companionProducts || []).slice(0, 2).map((item) => ({
        product: item,
        selection: resolveDefaultCartSelection(item),
      })),
    [companionProducts]
  );

  const checkedCompanions = useMemo(
    () =>
      companionEntries.filter(({ product }) =>
        selectedCompanionIds.includes(String(product._id))
      ),
    [companionEntries, selectedCompanionIds]
  );

  const totalPrice = useMemo(() => {
    const base = Number(currentProduct?.price) || 0;
    const extras = checkedCompanions.reduce(
      (sum, { product }) => sum + (Number(product.price) || 0),
      0
    );
    return base + extras;
  }, [currentProduct, checkedCompanions]);

  const selectedCount = 1 + checkedCompanions.length;

  const handleAddBundleToBag = () => {
    if (!currentProduct || !currentResolved) return;

    const bundleItems = [
      { product: currentProduct, selection: currentResolved },
      ...checkedCompanions,
    ];

    let addedAny = false;
    bundleItems.forEach(({ product, selection }) => {
      if (!product || !selection || !selection.inStock) return;
      addToCart(
        product,
        selection.color,
        selection.size,
        1,
        selection.image,
        selection.colorHex
      );
      addedAny = true;
    });

    if (addedAny) {
      setAddedNotice(true);
      setTimeout(() => setAddedNotice(false), 2500);
    }
  };

  if (loading) {
    return (
      <section className="w-full px-5 lg:px-12 py-14 border-t border-[#E5E0D8] bg-[#FAF9F6]">
        <div className="animate-pulse space-y-6">
          <div className="h-6 bg-[#E9E8E5] w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="aspect-[3/4] bg-[#EFEEEB]" />
              ))}
            </div>
            <div className="lg:col-span-4 h-48 bg-[#EFEEEB]" />
          </div>
        </div>
      </section>
    );
  }

  if (!currentProduct || companionEntries.length === 0) {
    return null;
  }

  return (
    <section className="w-full px-5 lg:px-12 py-16 border-t border-[#E5E0D8] bg-[#FAF9F6]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-10">
        <div>
          <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1.5">
            Complete The Look
          </span>
          <h2 className="font-headline-lg text-[#1A1A1A] uppercase tracking-tight">
            Frequently Bought Together
          </h2>
        </div>
        <span className="font-caption uppercase tracking-[0.16em] text-[#666666]">
          Stylist Pairing • {selectedCount}{' '}
          {selectedCount === 1 ? 'Piece' : 'Pieces'} Selected
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Product Pairing Row */}
        <div className="lg:col-span-8 flex flex-col md:flex-row items-stretch gap-4">
          {/* Current Product (Locked/Checked) */}
          <div className="flex-1 min-w-0 bg-[#FFFFFF] border border-[#1A1A1A] p-3.5 flex flex-col">
            <div className="relative aspect-[3/4] w-full shrink-0 bg-[#EFEEEB] overflow-hidden border border-[#E5E0D8] mb-3">
              <img
                src={currentResolved?.image || PLACEHOLDER_IMAGE_URL}
                alt={currentProduct.title}
                onError={handleImageError}
                className="w-full h-full object-cover object-center"
              />
              <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 bg-[#1A1A1A] text-[#FAF9F6] px-2 py-1 font-caption uppercase tracking-[0.14em] text-[10px]">
                <Lock className="w-2.5 h-2.5" strokeWidth={1.6} />
                Current Piece
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <span
                aria-label="Current piece included"
                className="mt-0.5 w-4 h-4 shrink-0 bg-[#1A1A1A] border border-[#1A1A1A] flex items-center justify-center text-[#FAF9F6]"
              >
                <Check className="w-3 h-3" strokeWidth={2} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-body-md font-medium text-[#1A1A1A] truncate">
                  {currentProduct.title}
                </p>
                <p className="font-caption uppercase tracking-[0.12em] text-[#666666] mt-0.5 truncate">
                  {currentResolved?.color} • Size {currentResolved?.size}
                </p>
                <p className="font-body-md text-[#1A1A1A] tabular-nums mt-1.5">
                  {formatINR(currentProduct.price)}
                </p>
              </div>
            </div>
          </div>

          {/* Companion Products */}
          {companionEntries.map(({ product, selection }) => {
            const isChecked = selectedCompanionIds.includes(
              String(product._id)
            );
            return (
              <React.Fragment key={product._id}>
                <div className="flex items-center justify-center py-1 md:py-0 shrink-0">
                  <span className="w-7 h-7 border border-[#E5E0D8] bg-[#FFFFFF] flex items-center justify-center text-[#666666]">
                    <Plus className="w-3.5 h-3.5" strokeWidth={1.35} />
                  </span>
                </div>

                <div
                  className={`flex-1 min-w-0 bg-[#FFFFFF] border p-3.5 flex flex-col transition-colors ${
                    isChecked
                      ? 'border-[#1A1A1A]'
                      : 'border-[#E5E0D8] opacity-70'
                  }`}
                >
                  <Link
                    to={`/product/${product.slug}`}
                    className="relative aspect-[3/4] w-full shrink-0 bg-[#EFEEEB] overflow-hidden border border-[#E5E0D8] mb-3 block group"
                  >
                    <img
                      src={selection?.image || PLACEHOLDER_IMAGE_URL}
                      alt={product.title}
                      loading="lazy"
                      onError={handleImageError}
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-2.5 left-2.5 bg-[#FAF9F6]/95 px-2 py-1 font-caption uppercase tracking-[0.14em] text-[#1A1A1A] text-[10px]">
                      {product.category}
                    </span>
                  </Link>

                  <div className="flex items-start gap-2.5">
                    <label className="relative mt-0.5 flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCompanion(product._id)}
                        aria-label={`Include ${product.title}`}
                        className="sr-only"
                      />
                      <span
                        className={`w-4 h-4 border flex items-center justify-center transition-colors ${
                          isChecked
                            ? 'bg-[#1A1A1A] border-[#1A1A1A] text-[#FAF9F6]'
                            : 'bg-[#FFFFFF] border-[#B8B4AC] hover:border-[#1A1A1A]'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3" strokeWidth={2} />}
                      </span>
                    </label>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/product/${product.slug}`}
                        className="font-body-md font-medium text-[#1A1A1A] truncate block hover:opacity-70 transition-opacity"
                      >
                        {product.title}
                      </Link>
                      <p className="font-caption uppercase tracking-[0.12em] text-[#666666] mt-0.5 truncate">
                        {selection?.color} • Size {selection?.size}
                      </p>
                      <p className="font-body-md text-[#1A1A1A] tabular-nums mt-1.5">
                        {formatINR(product.price)}
                      </p>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* Summary & Combined Add-to-Bag Box */}
        <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#E5E0D8] p-6 sm:p-7 space-y-5">
          <div className="border-b border-[#E5E0D8] pb-4">
            <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
              Ensemble Summary
            </span>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-serif text-lg text-[#1A1A1A]">
                Total Price ({selectedCount}{' '}
                {selectedCount === 1 ? 'item' : 'items'})
              </span>
              <span className="font-serif text-2xl text-[#1A1A1A] tabular-nums">
                {formatINR(totalPrice)}
              </span>
            </div>
          </div>

          <ul className="space-y-2.5 text-sm">
            <li className="flex items-center justify-between gap-3 text-[#1A1A1A]">
              <span className="truncate font-body-md">
                {currentProduct.title}
              </span>
              <span className="tabular-nums shrink-0 font-body-md">
                {formatINR(currentProduct.price)}
              </span>
            </li>
            {checkedCompanions.map(({ product }) => (
              <li
                key={product._id}
                className="flex items-center justify-between gap-3 text-[#444748]"
              >
                <span className="truncate font-body-md">+ {product.title}</span>
                <span className="tabular-nums shrink-0 font-body-md">
                  {formatINR(product.price)}
                </span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={handleAddBundleToBag}
            className="w-full bg-[#1A1A1A] text-[#FAF9F6] font-label-lg uppercase tracking-[0.16em] py-4 px-5 hover:bg-[#333333] transition-colors flex items-center justify-center gap-2.5"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.35} />
            <span>ADD SELECTED TO BAG ({formatINR(totalPrice)})</span>
          </button>

          {addedNotice ? (
            <p className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A] text-center">
              Selected ensemble added to your bag.
            </p>
          ) : (
            <p className="font-caption uppercase tracking-[0.14em] text-[#666666] text-center">
              Defaults to first available size • Editable inside bag
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

export default FrequentlyBoughtTogether;
