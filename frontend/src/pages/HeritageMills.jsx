import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Check, ShieldCheck } from 'lucide-react';

const PARTNER_MILLS = [
  {
    code: 'MILL 01 — PIEDMONT',
    name: 'Lanificio San Maurizio',
    location: 'Biella, Italy • Est. 1924',
    specialty: 'Double-Faced Virgin Merino & Cashmere-Silk Blends',
    description:
      'Fed by mineral-free glacial runoff from the Biellese Alps, San Maurizio scours and spins 16.5 to 18.2 micron superfine wools without harsh softening agents, yielding a dense matte hand and natural crease recovery.',
    metrics: ['18.2 Micron Merino', 'Alpine Hydro Power', 'Zero Chlorine Bleach'],
  },
  {
    code: 'MILL 02 — BIELLESE VALLEY',
    name: 'Tessitura Valle Mosso',
    location: 'Valle Mosso, Italy • Est. 1951',
    specialty: 'High-Twist Cavalry Twill & Architectural Tropical Wool',
    description:
      'Operating restored shuttle-assist Dornier looms at low tension, Valle Mosso weaves breathable high-twist suiting and double-pleated trouser cloths engineered to fall vertically across humid and cool climates alike.',
    metrics: ['High-Twist 2-Ply', 'Low-Tension Weaving', '100% Mechanical Finish'],
  },
  {
    code: 'MILL 03 — TUSCANY',
    name: 'Filatura Montalese',
    location: 'Prato, Italy • Est. 1968',
    specialty: 'Regenerated Luxury Wools & Organic Gabardine Cottons',
    description:
      'Pioneers of Prato’s mechanical wool-regeneration craft, sorting pre-consumer tailoring offcuts strictly by natural shade to eliminate secondary dye baths alongside GOTS-certified tightly woven organic gabardine.',
    metrics: ['Up to 78% Water Saved', 'Optical Color Sorting', 'Closed-Loop Steam'],
  },
];

const CERTIFICATIONS = [
  {
    badge: 'GOTS',
    title: 'Global Organic Textile Standard',
    summary:
      'Verifies organic agricultural fiber harvesting, strictly non-toxic dye chemistry, and equitable mill labor safeguards across all cotton and linen editions.',
  },
  {
    badge: 'OEKO-TEX 100',
    title: 'OEKO-TEX® Standard 100',
    summary:
      'Every lot of yarn, corozo button, horn fastening, and cupro lining is independently laboratory-screened against over 350 restricted chemical substances.',
  },
  {
    badge: 'RWS',
    title: 'Responsible Wool Standard',
    summary:
      'Guarantees full chain-of-custody traceability back to pasture, strict animal welfare stewardship, and regenerative rotational grazing practices.',
  },
];

const HeritageMills = () => {
  return (
    <div className="w-full bg-[#F8F7F4] text-[#1A1A1A]">
      {/* Breadcrumb Bar */}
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
            Biella &amp; Prato Heritage Mills
          </span>
        </nav>
      </section>

      {/* Editorial Hero */}
      <section className="px-5 lg:px-12 py-16 lg:py-24 border-b border-[#E5E0D8]">
        <div className="max-w-5xl">
          <span className="font-caption uppercase tracking-[0.22em] text-[#666666] block mb-4">
            Crafted In Italy • Textile Archive Volume 04
          </span>
          <h1 className="font-display-lg-mobile lg:font-display-lg text-[#1A1A1A] mb-6">
            CRAFTED IN ITALY — BIELLA &amp; PRATO{' '}
            <span className="italic">HERITAGE MILLS</span>
          </h1>
          <p className="font-body-lg text-[#444748] max-w-3xl leading-relaxed">
            A quiet garment begins long before the pattern table. Atelier works
            exclusively with multigenerational family mills across Biella in
            Piedmont and Prato in Tuscany—regions defined by soft glacial water,
            century-old loom mastery, and uncompromising discipline over natural
            fiber longevity.
          </p>
        </div>
      </section>

      {/* Regional Narrative Essays */}
      <section className="px-5 lg:px-12 py-16 lg:py-20 border-b border-[#E5E0D8] bg-[#FFFFFF]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-6 space-y-5 pr-0 lg:pr-6">
            <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block">
              Chapter I — Biella, Piedmont
            </span>
            <h2 className="font-headline-lg text-[#1A1A1A]">
              Fine Merino Wool &amp; Cashmere-Silk Blends
            </h2>
            <p className="font-body-md text-[#444748] leading-relaxed">
              Nestled at the foothills of the Italian Alps, Biella possesses one
              of the purest soft-water basins in Europe. Mineral-free water
              cleanses raw merino and Inner Mongolian cashmere fleece gently at
              low temperatures, preserving natural lanolin luster without
              synthetic silicones.
            </p>
            <p className="font-body-md text-[#444748] leading-relaxed">
              In our signature double-faced outerwear coats and 12-gauge knits,
              two mirror fabrics are interwoven seamlessly on the loom and later
              split by hand at the edges, allowing a single unlined cloth to
              provide structural warmth and fluid movement simultaneously.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-5 lg:border-l lg:border-[#E5E0D8] lg:pl-12">
            <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block">
              Chapter II — Prato, Tuscany
            </span>
            <h2 className="font-headline-lg text-[#1A1A1A]">
              Regenerated Luxury Wools &amp; Organic Cottons
            </h2>
            <p className="font-body-md text-[#444748] leading-relaxed">
              South of the Apennines, Prato has refined the art of textile
              regeneration for over a century. Unused virgin wool clippings from
              atelier cutting rooms are sorted manually into monochrome color
              families, carded back into long yarns, and re-spun without a drop
              of fresh synthetic pigment.
            </p>
            <p className="font-body-md text-[#444748] leading-relaxed">
              Alongside our regenerated wools, Prato’s high-density organic
              cotton gabardines and linen-twill weaves undergo enzyme-washed
              steam finishing—yielding a dry, architectural drape built to soften
              gracefully over decades of wear.
            </p>
          </div>
        </div>
      </section>

      {/* 3-Column Partner Mill Showcase Grid */}
      <section className="px-5 lg:px-12 py-16 lg:py-20 border-b border-[#E5E0D8]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-2">
              Studio Mill Directory
            </span>
            <h2 className="font-headline-lg text-[#1A1A1A]">
              Partner Italian &amp; Archive Mills
            </h2>
          </div>
          <Link
            to="/provenance/traceability"
            className="inline-flex items-center gap-2 font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity self-start sm:self-auto"
          >
            <span>Inspect Traceability Manifest</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {PARTNER_MILLS.map((mill) => (
            <article
              key={mill.name}
              className="bg-[#FFFFFF] border border-[#E5E0D8] p-8 flex flex-col justify-between"
            >
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-3">
                  {mill.code}
                </span>
                <h3 className="font-headline-sm text-[#1A1A1A] mb-1">
                  {mill.name}
                </h3>
                <p className="font-caption uppercase tracking-[0.14em] text-[#666666] pb-5 mb-5 border-b border-[#E5E0D8]">
                  {mill.location}
                </p>
                <p className="font-label-sm uppercase tracking-[0.12em] text-[#1A1A1A] mb-3">
                  {mill.specialty}
                </p>
                <p className="font-body-md text-[#444748] leading-relaxed mb-6">
                  {mill.description}
                </p>
              </div>

              <div className="pt-5 border-t border-[#E5E0D8] space-y-2">
                {mill.metrics.map((metric) => (
                  <div
                    key={metric}
                    className="flex items-center gap-2 font-caption uppercase tracking-[0.14em] text-[#1A1A1A]"
                  >
                    <Check className="w-3.5 h-3.5 text-[#1A1A1A]" strokeWidth={1.35} />
                    <span>{metric}</span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Sustainability Certifications */}
      <section className="px-5 lg:px-12 py-16 lg:py-20 bg-[#FFFFFF]">
        <div className="mb-10">
          <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-2">
            Independent Verification
          </span>
          <h2 className="font-headline-lg text-[#1A1A1A]">
            Environmental &amp; Fiber Certifications
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CERTIFICATIONS.map((cert) => (
            <div
              key={cert.badge}
              className="border border-[#E5E0D8] bg-[#FAF9F6] p-7 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 bg-[#1A1A1A] text-[#FAF9F6] font-caption uppercase tracking-[0.18em]">
                  {cert.badge}
                </span>
                <ShieldCheck className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.35} />
              </div>
              <h3 className="font-serif text-xl text-[#1A1A1A] pt-1">
                {cert.title}
              </h3>
              <p className="font-body-md text-[#666666] leading-relaxed">
                {cert.summary}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 font-caption uppercase tracking-[0.16em] text-[#666666]">
            <Award className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.35} />
            <span>100% Mill Audits Renewed Annually</span>
          </div>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-2 bg-[#1A1A1A] text-[#FAF9F6] px-6 py-3 font-label-sm uppercase tracking-[0.16em] hover:bg-[#333333] transition-colors"
          >
            <span>Explore The Collection</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HeritageMills;
