import React from 'react';
import { Link } from 'react-router-dom';
import ProductCard from './ProductCard';

const YouMayAlsoLike = ({ products = [], loading = false }) => {
  if (loading) {
    return (
      <section className="w-full px-5 lg:px-12 py-16 border-t border-[#E5E0D8]">
        <div className="mb-10 animate-pulse">
          <div className="h-3 bg-[#E9E8E5] w-36 mb-2" />
          <div className="h-7 bg-[#E9E8E5] w-64" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="animate-pulse">
              <div className="aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8]" />
              <div className="h-4 bg-[#E9E8E5] mt-3 w-3/4" />
              <div className="h-3 bg-[#EFEEEB] mt-2 w-1/2" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!Array.isArray(products) || products.length === 0) {
    return null;
  }

  return (
    <section className="w-full px-5 lg:px-12 py-16 border-t border-[#E5E0D8]">
      <div className="flex items-end justify-between mb-10 gap-4">
        <div>
          <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1">
            Curated Selection
          </span>
          <h2 className="font-headline-lg text-[#1A1A1A] uppercase tracking-tight">
            YOU MAY ALSO LIKE
          </h2>
        </div>
        <Link
          to="/catalog"
          className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity shrink-0"
        >
          Explore Archive
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {products.slice(0, 4).map((item) => (
          <ProductCard key={item._id} product={item} />
        ))}
      </div>
    </section>
  );
};

export default YouMayAlsoLike;
