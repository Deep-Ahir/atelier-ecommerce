import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Globe, Search, ShieldCheck } from 'lucide-react';

const PRODUCTION_STAGES = [
  {
    step: '01',
    title: 'Raw Fiber Sourcing',
    location: 'Biella • Inner Mongolia • Belgian Coastline',
    description:
      'Single-estate raw lots are selected for staple length and natural luster: RWS-certified pastoral merino fleece, Grade-A combed cashmere, and dew-retted Belgian flax harvested without artificial defoliants.',
  },
  {
    step: '02',
    title: 'Spinning & Dyeing',
    location: 'Lanificio San Maurizio & Prato Dye Works',
    description:
      'Fibers are scoured in mineral-free Alpine soft water and batch-dyed in closed-loop vessels utilizing AZO-free mineral pigments, recycling up to 94% of process water across each seasonal lot.',
  },
  {
    step: '03',
    title: 'Pattern Cutting & Tailoring',
    location: 'Via San Maurizio Studio — Milano',
    description:
      'Cloths rest for 48 hours on cedar tables prior to single-layer cutting. Seams are bound with Japanese cupro piping, reinforced canvas chest pieces, and ethically carved natural horn or corozo nut buttons.',
  },
  {
    step: '04',
    title: 'Quality Inspection & Packaging',
    location: 'Studio Inspection & Courier Dispatch',
    description:
      'Every finished garment undergoes a 42-point dimensional tolerance inspection before steaming, numbering, and wrapping in unbleached FSC archival linen garment sleeves for carbon-compensated courier delivery.',
  },
];

const SAMPLE_BATCHES = {
  'ATL-BIE-2604': {
    batchId: 'ATL-BIE-2604',
    garmentSeries: 'Double-Faced Wool Cocoon Coat',
    fiberOrigin: '100% Virgin Merino Wool (18.2 Micron) — Victoria & Biella',
    millCode: 'Lanificio San Maurizio • Loom Lot #B-409',
    tailoringAtelier: 'Milano Craft Workshop — Studio Line 02',
    dyeCompliance: 'OEKO-TEX® Standard 100 • AZO-Free Mineral Slate',
    carbonFootprint: '7.4 kg CO₂e / garment (38% below industry baseline)',
    waterSaved: '94% Closed-Loop Alpine Water Recovery',
    inspectionDate: '14 October 2026',
  },
  'ATL-PRT-2609': {
    batchId: 'ATL-PRT-2609',
    garmentSeries: 'Tapered Japanese Cotton & Belgian Linen Edit',
    fiberOrigin: '100% Organic Flax & Okayama Combed Cotton',
    millCode: 'Filatura Montalese • Prato Regenerated Lot #P-118',
    tailoringAtelier: 'Milano Trousers Atelier — Pattern Block 07',
    dyeCompliance: 'GOTS Certified Botanical Wash',
    carbonFootprint: '4.1 kg CO₂e / garment (44% below industry baseline)',
    waterSaved: '89% Rainwater & Steam Recirculation',
    inspectionDate: '02 November 2026',
  },
  'ATL-COM-2612': {
    batchId: 'ATL-COM-2612',
    garmentSeries: 'Sculpted Mockneck Cashmere & Silk Editions',
    fiberOrigin: 'Grade-A Combed Cashmere (15.5 Micron) & Como Mulberry Silk',
    millCode: 'Tessitura Valle Mosso • Knit Lot #K-882',
    tailoringAtelier: 'Biella Linking & Hand-Finish Bench 04',
    dyeCompliance: 'Unbleached Natural Fiber / Low-Impact Sand Bath',
    carbonFootprint: '5.8 kg CO₂e / garment (Net-Offset Transit)',
    waterSaved: '91% Soft-Water Scour Reuse',
    inspectionDate: '19 November 2026',
  },
};

const TraceabilityManifest = () => {
  const [batchQuery, setBatchQuery] = useState('ATL-BIE-2604');
  const [activeBatchKey, setActiveBatchKey] = useState('ATL-BIE-2604');
  const [lookupError, setLookupError] = useState('');

  const handleLookup = (e) => {
    e.preventDefault();
    const normalized = batchQuery.trim().toUpperCase();
    if (SAMPLE_BATCHES[normalized]) {
      setActiveBatchKey(normalized);
      setLookupError('');
    } else {
      setLookupError(
        'Batch reference not found in public preview. Select one of the verified Volume 04 archive batches below.'
      );
    }
  };

  const activeRecord = SAMPLE_BATCHES[activeBatchKey];

  return (
    <div className="w-full bg-[#F8F7F4] text-[#1A1A1A]">
      {/* Breadcrumb */}
      <section className="px-5 lg:px-12 pt-6 pb-3 border-b border-[#E5E0D8] bg-[#FAF9F6]">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 font-caption uppercase tracking-[0.16em] text-[#666666]"
        >
          <Link to="/" className="hover:text-[#1A1A1A]">
            Atelier
          </Link>
          <span>/</span>
          <span>Provenance</span>
          <span>/</span>
          <span className="text-[#1A1A1A] font-medium">
            Traceability Manifest
          </span>
        </nav>
      </section>

      {/* Hero */}
      <section className="px-5 lg:px-12 py-16 lg:py-24 border-b border-[#E5E0D8]">
        <div className="max-w-5xl">
          <span className="font-caption uppercase tracking-[0.22em] text-[#666666] block mb-4">
            Supply-Chain Ledger • Full Chain of Custody
          </span>
          <h1 className="font-display-lg-mobile lg:font-display-lg text-[#1A1A1A] mb-6">
            GARMENT PROVENANCE &amp;{' '}
            <span className="italic">TRACEABILITY MANIFEST</span>
          </h1>
          <p className="font-body-lg text-[#444748] max-w-3xl leading-relaxed">
            Every permanent-collection garment issued by Atelier carries an
            internal woven lot code linking raw agricultural fiber, spinning
            mill, dye house chemistry, and pattern bench inspection in a
            transparent, verifiable ledger.
          </p>
        </div>
      </section>

      {/* 4 Production Stages */}
      <section className="px-5 lg:px-12 py-16 lg:py-20 bg-[#FFFFFF] border-b border-[#E5E0D8]">
        <div className="mb-12">
          <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-2">
            From Fiber to Wardrobe
          </span>
          <h2 className="font-headline-lg text-[#1A1A1A]">
            Four Stages of Atelier Production
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-[#E5E0D8] border border-[#E5E0D8]">
          {PRODUCTION_STAGES.map((stage, idx) => (
            <div
              key={stage.step}
              className="bg-[#FAF9F6] p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E5E0D8]">
                  <span className="font-serif text-2xl text-[#1A1A1A]">
                    {stage.step}
                  </span>
                  {idx < PRODUCTION_STAGES.length - 1 && (
                    <ArrowRight
                      className="w-4 h-4 text-[#8A857C] hidden lg:block"
                      strokeWidth={1.35}
                    />
                  )}
                </div>
                <h3 className="font-headline-sm text-[#1A1A1A] mb-2">
                  {stage.title}
                </h3>
                <p className="font-caption uppercase tracking-[0.14em] text-[#666666] mb-4">
                  {stage.location}
                </p>
                <p className="font-body-md text-[#444748] leading-relaxed">
                  {stage.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Batch ID Lookup & Preview Card */}
      <section className="px-5 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block">
              Digital Passport Registry
            </span>
            <h2 className="font-headline-lg text-[#1A1A1A]">
              Inspect A Mill Batch Code
            </h2>
            <p className="font-body-md text-[#444748] leading-relaxed">
              Select a Volume 04 reference batch or enter your woven garment lot
              code to review verified fiber origin, dyeing chemistry, and carbon
              intensity metrics.
            </p>

            <form onSubmit={handleLookup} className="flex gap-2 pt-2">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.35}
                />
                <input
                  type="text"
                  value={batchQuery}
                  onChange={(e) => setBatchQuery(e.target.value)}
                  placeholder="E.G. ATL-BIE-2604"
                  className="w-full bg-[#FFFFFF] border border-[#E5E0D8] focus:border-[#1A1A1A] pl-9 pr-3 py-2.5 font-caption uppercase tracking-[0.14em] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#1A1A1A] text-[#FAF9F6] hover:bg-[#333333] font-caption uppercase tracking-[0.16em] transition-colors shrink-0"
              >
                Verify Lot
              </button>
            </form>

            {lookupError && (
              <p className="font-caption text-[#BA1A1A]">{lookupError}</p>
            )}

            <div className="pt-2">
              <span className="font-caption uppercase tracking-[0.16em] text-[#666666] block mb-2.5">
                Sample Verified Batches
              </span>
              <div className="flex flex-wrap gap-2">
                {Object.keys(SAMPLE_BATCHES).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setBatchQuery(code);
                      setActiveBatchKey(code);
                      setLookupError('');
                    }}
                    className={`px-3 py-1.5 border font-caption uppercase tracking-[0.14em] transition-colors ${
                      activeBatchKey === code
                        ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                        : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#E5E0D8] hover:border-[#1A1A1A]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5E0D8] p-8 lg:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E5E0D8]">
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                  Verified Certificate of Provenance
                </span>
                <h3 className="font-headline-sm text-[#1A1A1A]">
                  {activeRecord.garmentSeries}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF9F6] border border-[#1A1A1A] font-caption uppercase tracking-[0.16em] text-[#1A1A1A]">
                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.35} />
                {activeRecord.batchId}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-[#E5E0D8]">
              <div>
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Material Origin
                </span>
                <p className="font-body-md text-[#1A1A1A]">
                  {activeRecord.fiberOrigin}
                </p>
              </div>
              <div>
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Mill Batch Reference
                </span>
                <p className="font-body-md text-[#1A1A1A]">
                  {activeRecord.millCode}
                </p>
              </div>
              <div>
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Assembly &amp; Finishing
                </span>
                <p className="font-body-md text-[#1A1A1A]">
                  {activeRecord.tailoringAtelier}
                </p>
              </div>
              <div>
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Dye &amp; Chemical Standard
                </span>
                <p className="font-body-md text-[#1A1A1A]">
                  {activeRecord.dyeCompliance}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6">
              <div className="p-4 bg-[#FAF9F6] border border-[#E5E0D8]">
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Carbon Footprint
                </span>
                <p className="font-body-md font-medium text-[#1A1A1A]">
                  {activeRecord.carbonFootprint}
                </p>
              </div>
              <div className="p-4 bg-[#FAF9F6] border border-[#E5E0D8]">
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Hydro Stewardship
                </span>
                <p className="font-body-md font-medium text-[#1A1A1A]">
                  {activeRecord.waterSaved}
                </p>
              </div>
              <div className="p-4 bg-[#FAF9F6] border border-[#E5E0D8]">
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Studio Release Audit
                </span>
                <p className="font-body-md font-medium text-[#1A1A1A]">
                  {activeRecord.inspectionDate}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 font-caption uppercase tracking-[0.14em] text-[#666666]">
                <ShieldCheck className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.35} />
                <span>Independently Audited Chain of Custody</span>
              </div>
              <Link
                to="/provenance/heritage-mills"
                className="inline-flex items-center gap-1.5 font-label-sm uppercase tracking-[0.14em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-0.5 hover:opacity-60"
              >
                <Globe className="w-3.5 h-3.5" strokeWidth={1.35} />
                <span>Visit Partner Mills</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default TraceabilityManifest;
