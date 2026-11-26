import React, { useState } from 'react';
import { X } from 'lucide-react';

const MEASUREMENTS_CM = [
  { size: 'XS', chest: '86–90', shoulder: '41.5', length: '68.0' },
  { size: 'S', chest: '91–95', shoulder: '43.0', length: '70.0' },
  { size: 'M', chest: '96–101', shoulder: '45.0', length: '72.0' },
  { size: 'L', chest: '102–107', shoulder: '47.0', length: '74.0' },
  { size: 'XL', chest: '108–114', shoulder: '49.0', length: '76.0' },
];

const MEASUREMENTS_IN = [
  { size: 'XS', chest: '33.8–35.4', shoulder: '16.3', length: '26.8' },
  { size: 'S', chest: '35.8–37.4', shoulder: '16.9', length: '27.6' },
  { size: 'M', chest: '37.8–39.8', shoulder: '17.7', length: '28.3' },
  { size: 'L', chest: '40.2–42.1', shoulder: '18.5', length: '29.1' },
  { size: 'XL', chest: '42.5–44.9', shoulder: '19.3', length: '29.9' },
];

const SizeGuideModal = ({ isOpen, onClose, productTitle }) => {
  const [unit, setUnit] = useState('CM');

  if (!isOpen) return null;

  const rows = unit === 'CM' ? MEASUREMENTS_CM : MEASUREMENTS_IN;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#1A1A1A]/25 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Size Guide"
        className="relative z-10 w-full max-w-2xl bg-[#FFFFFF] border border-[#E5E0D8] p-8"
      >
        <div className="flex items-start justify-between border-b border-[#E5E0D8] pb-5 mb-6">
          <div>
            <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
              Atelier Sizing &amp; Proportions
            </span>
            <h3 className="font-headline-sm text-[#1A1A1A]">
              {productTitle || 'Garment Size Specification'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Size Guide"
            className="text-[#1A1A1A] hover:opacity-60 p-1"
          >
            <X className="w-5 h-5" strokeWidth={1.35} />
          </button>
        </div>

        <div className="flex items-center justify-between mb-4">
          <p className="font-body-md text-[#666666]">
            Select your standard size for the intended architectural silhouette.
          </p>
          <div className="inline-flex border border-[#E5E0D8]">
            {['CM', 'IN'].map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className={`px-3 py-1 font-caption uppercase tracking-[0.14em] transition-colors ${
                  unit === u
                    ? 'bg-[#1A1A1A] text-white'
                    : 'bg-[#FAF9F6] text-[#666666] hover:text-[#1A1A1A]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border border-[#E5E0D8]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F4F3F1] border-b border-[#E5E0D8] font-caption uppercase tracking-[0.16em] text-[#666666]">
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Chest ({unit.toLowerCase()})</th>
                <th className="py-3 px-4">Shoulder ({unit.toLowerCase()})</th>
                <th className="py-3 px-4">Length ({unit.toLowerCase()})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8] font-body-md tabular-nums">
              {rows.map((row) => (
                <tr key={row.size} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4 font-medium text-[#1A1A1A]">
                    {row.size}
                  </td>
                  <td className="py-3 px-4 text-[#444748]">{row.chest}</td>
                  <td className="py-3 px-4 text-[#444748]">{row.shoulder}</td>
                  <td className="py-3 px-4 text-[#444748]">{row.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="font-caption uppercase tracking-[0.12em] text-[#666666] mt-5">
          Tailored outerwear features generous shoulder allowance for layering
          over fine knitwear.
        </p>
      </div>
    </div>
  );
};

export default SizeGuideModal;
