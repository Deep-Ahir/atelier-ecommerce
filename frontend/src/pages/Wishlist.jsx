import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';

const Wishlist = () => {
  const { user, fetchWishlist } = useAuth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        await fetchWishlist();
      } catch (err) {
        console.error('Failed to load wishlist:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const savedItems = (user?.wishlist || []).filter(
    (item) => item && typeof item === 'object'
  );

  return (
    <div className="bg-[#FAF9F6] px-5 lg:px-12 py-12 min-h-[75vh]">
      <div className="border-b border-[#E5E0D8] pb-8 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-2">
            Private Client Curation
          </span>
          <h1 className="font-headline-lg text-[#1A1A1A] flex items-center gap-3">
            <span>Saved Archive</span>
            <span className="font-body-lg text-[#666666] tabular-nums">
              ({savedItems.length})
            </span>
          </h1>
        </div>

        <Link
          to="/catalog"
          className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity self-start sm:self-auto"
        >
          Continue Exploring →
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="animate-pulse">
              <div className="aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8]" />
              <div className="h-4 bg-[#E9E8E5] mt-3 w-3/4" />
            </div>
          ))}
        </div>
      ) : savedItems.length === 0 ? (
        <div className="py-24 text-center border border-[#E5E0D8] bg-[#FFFFFF]">
          <Heart
            className="w-7 h-7 text-[#666666] mx-auto mb-4"
            strokeWidth={1.25}
          />
          <h2 className="font-headline-sm text-[#1A1A1A] mb-2">
            Your Saved Archive is Empty
          </h2>
          <p className="font-body-md text-[#666666] mb-7 max-w-md mx-auto">
            Curate your seasonal wardrobe by saving tailored pieces and
            essentials as you browse.
          </p>
          <Link
            to="/catalog"
            className="inline-block bg-[#1A1A1A] text-[#FAF9F6] font-label-lg uppercase tracking-[0.16em] px-8 py-4 hover:bg-[#333333] transition-colors"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedItems.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
