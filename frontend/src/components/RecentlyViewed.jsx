import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatINR, handleImageError, PLACEHOLDER_IMAGE_URL } from '../utils/format';
import { getRecentlyViewed, RECENTLY_VIEWED_KEY } from '../utils/recentlyViewed';

const RecentlyViewed = ({ excludeProductId = null, refreshKey = '' }) => {
  const [items, setItems] = useState(() =>
    getRecentlyViewed(excludeProductId)
  );

  useEffect(() => {
    setItems(getRecentlyViewed(excludeProductId));
  }, [excludeProductId, refreshKey]);

  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key || e.key === RECENTLY_VIEWED_KEY) {
        setItems(getRecentlyViewed(excludeProductId));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [excludeProductId]);

  // Hide automatically if fewer than 2 items exist
  if (items.length < 2) {
    return null;
  }

  return (
    <section className="w-full px-5 lg:px-12 py-16 border-t border-[#E5E0D8] bg-[#FAF9F6]">
      <div className="flex items-end justify-between mb-10 gap-4">
        <div>
          <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1">
            Your Viewing History
          </span>
          <h2 className="font-headline-lg text-[#1A1A1A] uppercase tracking-tight">
            RECENTLY VIEWED
          </h2>
        </div>
        <Link
          to="/catalog"
          className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity shrink-0"
        >
          View Catalog
        </Link>
      </div>

      <div className="flex overflow-x-auto gap-5 pb-2 lg:grid lg:grid-cols-6 lg:overflow-visible">
        {items.map((item) => {
          const primaryImage =
            item.colorVariants?.[0]?.images?.[0] ||
            item.image ||
            PLACEHOLDER_IMAGE_URL;
          const displayName = item.name || item.title || 'Atelier Piece';

          return (
            <Link
              key={item._id}
              to={`/product/${item.slug}`}
              className="group flex flex-col min-w-[190px] w-[58%] sm:w-[34%] lg:w-auto shrink-0"
            >
              <div className="relative aspect-[3/4] bg-[#EFEEEB] overflow-hidden border border-[#E5E0D8]">
                <img
                  src={primaryImage}
                  alt={displayName}
                  loading="lazy"
                  onError={handleImageError}
                  className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>

              <div className="pt-3 flex flex-col gap-1">
                <p className="font-body-md font-medium text-[#1A1A1A] truncate group-hover:opacity-70 transition-opacity">
                  {displayName}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-caption uppercase tracking-[0.12em] text-[#666666] truncate">
                    {item.category}
                  </span>
                  <span className="font-body-md text-[#1A1A1A] tabular-nums shrink-0">
                    {formatINR(item.price)}
                  </span>
                </div>
                {Array.isArray(item.colorVariants) &&
                  item.colorVariants.length > 0 && (
                    <div className="flex items-center gap-1 pt-0.5">
                      {item.colorVariants.slice(0, 4).map((cv) => (
                        <span
                          key={cv.colorName || cv.colorHex}
                          title={cv.colorName}
                          className="w-2.5 h-2.5 rounded-full border border-[#B8B4AC]"
                          style={{ backgroundColor: cv.colorHex || '#1A1A1A' }}
                        />
                      ))}
                    </div>
                  )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default RecentlyViewed;
