import React, { useState } from 'react';
import { X } from 'lucide-react';

const TOPS_CM = [
  ['XS', '86–90', '41.5', '68.0'],
  ['S', '91–95', '43.0', '70.0'],
  ['M', '96–101', '45.0', '72.0'],
  ['L', '102–107', '47.0', '74.0'],
  ['XL', '108–114', '49.0', '76.0'],
];

const TOPS_IN = [
  ['XS', '33.8–35.4', '16.3', '26.8'],
  ['S', '35.8–37.4', '16.9', '27.6'],
  ['M', '37.8–39.8', '17.7', '28.3'],
  ['L', '40.2–42.1', '18.5', '29.1'],
  ['XL', '42.5–44.9', '19.3', '29.9'],
];

const BOTTOMS_CM = [
  ['XS', '72–76', '90–94', '78.0'],
  ['S', '77–81', '95–99', '79.0'],
  ['M', '82–87', '100–105', '80.0'],
  ['L', '88–93', '106–111', '81.0'],
  ['XL', '94–100', '112–118', '82.0'],
];

const BOTTOMS_IN = [
  ['XS', '28.3–29.9', '35.4–37.0', '30.7'],
  ['S', '30.3–31.9', '37.4–39.0', '31.1'],
  ['M', '32.3–34.3', '39.4–41.3', '31.5'],
  ['L', '34.6–36.6', '41.7–43.7', '31.9'],
  ['XL', '37.0–39.4', '44.1–46.5', '32.3'],
];

const BELTS_ROWS = [
  ['28', '70–74', '27.5–29.0', '90 cm'],
  ['30', '75–79', '29.5–31.0', '95 cm'],
  ['32', '80–84', '31.5–33.0', '100 cm'],
  ['34', '85–89', '33.5–35.0', '105 cm'],
  ['36', '90–94', '35.5–37.0', '110 cm'],
  ['38', '95–100', '37.5–39.5', '115 cm'],
];

const FOOTWEAR_ROWS = [
  ['UK 6', '40', '7', '25.0'],
  ['UK 7', '41', '8', '25.8'],
  ['UK 8', '42', '9', '26.5'],
  ['UK 9', '43', '10', '27.3'],
  ['UK 10', '44', '11', '28.0'],
  ['UK 11', '45', '12', '28.8'],
];

const resolveSizeChartType = (productCategory, productTitle, productSizes) => {
  const sizes = Array.isArray(productSizes) ? productSizes : [];
  const hasBeltSizes = sizes.some((s) =>
    /^(28|30|32|34|36|38)$/.test(String(s || '').trim())
  );
  const hasFootwearSizes = sizes.some((s) =>
    /^UK\s/i.test(String(s || '').trim())
  );
  const text = `${productCategory || ''} ${productTitle || ''}`.toLowerCase();

  if (hasBeltSizes || /\bbelt\b|\bbelts\b/.test(text)) return 'belts';
  if (hasFootwearSizes || /sneaker|footwear|shoe|boot|loafer|sandal/.test(text)) {
    return 'footwear';
  }
  if (/trouser|pant|bottom|chino|denim|jean|short|skirt/.test(text)) {
    return 'bottoms';
  }
  return 'tops';
};

const getChartConfig = (chartType, unit) => {
  const u = unit.toLowerCase();
  if (chartType === 'belts') {
    return {
      eyebrow: 'Waist & Belt Sizing',
      intro:
        'Measure your waist over the trouser band where the belt will sit.',
      hasUnitToggle: false,
      headers: ['Belt Size', 'Waist (CM)', 'Waist (IN)', 'Total Strap Length'],
      rows: BELTS_ROWS,
      note: 'SELECT ONE SIZE UP FROM YOUR TROUSER WAIST MEASUREMENT FOR AN OPTIMAL CENTER-HOLE FIT.',
    };
  }
  if (chartType === 'footwear') {
    return {
      eyebrow: 'Footwear Sizing',
      intro:
        'Measure your foot from heel to longest toe against a flat wall.',
      hasUnitToggle: false,
      headers: ['UK Size', 'EU Size', 'US Size', 'Foot Length (CM)'],
      rows: FOOTWEAR_ROWS,
      note: 'ARCHITECTURAL LAST FITS TRUE TO SIZE; HALF SIZES RECOMMENDED TO SIZE UP.',
    };
  }
  if (chartType === 'bottoms') {
    return {
      eyebrow: 'Tailored Bottoms Sizing',
      intro:
        'Select your standard size for the intended pleated or relaxed trouser drape.',
      hasUnitToggle: true,
      headers: ['Size', `Waist (${u})`, `Hip (${u})`, `Inseam (${u})`],
      rows: unit === 'CM' ? BOTTOMS_CM : BOTTOMS_IN,
      note: 'Tailored trousers feature balanced hip allowance and clean vertical leg drape.',
    };
  }
  return {
    eyebrow: 'Atelier Sizing & Proportions',
    intro:
      'Select your standard size for the intended architectural silhouette.',
    hasUnitToggle: true,
    headers: ['Size', `Chest (${u})`, `Shoulder (${u})`, `Length (${u})`],
    rows: unit === 'CM' ? TOPS_CM : TOPS_IN,
    note: 'Tailored outerwear features generous shoulder allowance for layering over fine knitwear.',
  };
};

const SizeGuideModal = ({
  isOpen,
  onClose,
  productTitle,
  productCategory = '',
  productSizes = [],
}) => {
  const [unit, setUnit] = useState('CM');

  if (!isOpen) return null;

  const chartType = resolveSizeChartType(
    productCategory,
    productTitle,
    productSizes
  );
  const chart = getChartConfig(chartType, unit);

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
              {chart.eyebrow}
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

        <div className="flex items-center justify-between gap-4 mb-4">
          <p className="font-body-md text-[#666666]">{chart.intro}</p>
          {chart.hasUnitToggle && (
            <div className="inline-flex border border-[#E5E0D8] shrink-0">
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
          )}
        </div>

        <div className="overflow-x-auto border border-[#E5E0D8]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F4F3F1] border-b border-[#E5E0D8] font-caption uppercase tracking-[0.16em] text-[#666666]">
                {chart.headers.map((header) => (
                  <th key={header} className="py-3 px-4">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8] font-body-md tabular-nums">
              {chart.rows.map((row) => (
                <tr key={row[0]} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4 font-medium text-[#1A1A1A]">
                    {row[0]}
                  </td>
                  <td className="py-3 px-4 text-[#444748]">{row[1]}</td>
                  <td className="py-3 px-4 text-[#444748]">{row[2]}</td>
                  <td className="py-3 px-4 text-[#444748]">{row[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="font-caption uppercase tracking-[0.12em] text-[#666666] mt-5">
          {chart.note}
        </p>
      </div>
    </div>
  );
};

export default SizeGuideModal;
