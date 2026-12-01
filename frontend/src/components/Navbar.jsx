import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  Search,
  User,
  ShoppingBag,
  Menu,
  X,
  Shield,
} from 'lucide-react';
import api from '../utils/api';
import { formatINR, handleImageError } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { ADMIN_PATH } from '../utils/adminPath';
import { useCart } from '../context/CartContext';

const DEPARTMENT_LINKS = [
  { label: 'New Arrivals', to: '/catalog', department: null },
  { label: 'Women', to: '/catalog?gender=Women', department: 'Women' },
  { label: 'Men', to: '/catalog?gender=Men', department: 'Men' },
];

const Navbar = () => {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { cartCount, openCart } = useCart();
  const wishlistCount = user?.wishlist?.length || 0;
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDeptMenu, setOpenDeptMenu] = useState(null);
  const [groupedCategories, setGroupedCategories] = useState({
    Men: [],
    Women: [],
  });
  const navigate = useNavigate();
  const location = useLocation();
  const isCatalogPage = location.pathname === '/catalog';

  const catalogParams = new URLSearchParams(location.search);
  const catalogGender =
    catalogParams.get('gender') || catalogParams.get('department') || '';
  const catalogCategory = catalogParams.get('category') || '';
  const mobileCatalogTitle = catalogCategory
    ? catalogCategory.split(',')[0]
    : catalogGender
    ? `${catalogGender}`
    : 'All Archive';

  useEffect(() => {
    const handleOpenMenu = () => setMobileMenuOpen(true);
    window.addEventListener('atelier:open-mobile-menu', handleOpenMenu);
    return () =>
      window.removeEventListener('atelier:open-mobile-menu', handleOpenMenu);
  }, []);

  useEffect(() => {
    let mounted = true;
    api
      .get('/categories')
      .then(({ data }) => {
        if (!mounted) return;
        setGroupedCategories(
          data.grouped || {
            Men: (data.categories || []).filter((c) => c.parentDepartment === 'Men'),
            Women: (data.categories || []).filter((c) => c.parentDepartment === 'Women'),
          }
        );
      })
      .catch(() => { });
    return () => {
      mounted = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    const query = searchTerm.trim();
    if (!searchOpen || !query) {
      setSuggestions([]);
      setSearching(false);
      return undefined;
    }

    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/products', {
          params: { search: query },
        });
        setSuggestions((data.products || []).slice(0, 6));
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchTerm, searchOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchTerm.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(query ? `/catalog?search=${encodeURIComponent(query)}` : '/catalog');
  };

  return (
    <header className="fixed top-0 left-0 w-full z-40 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5E0D8]">
      {/* Mobile Catalog Top Bar (< lg on /catalog) */}
      {isCatalogPage && (
        <div className="lg:hidden h-20 w-full px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go Back"
              className="text-[#1A1A1A] p-1 hover:opacity-60 transition-opacity shrink-0"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.35} />
            </button>
            <div className="min-w-0">
              <span className="font-serif text-[18px] text-[#1A1A1A] tracking-tight truncate block">
                {mobileCatalogTitle}
              </span>
              {catalogGender && catalogCategory && (
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666] text-[10px] block">
                  {catalogGender}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              aria-label="Search Catalog"
              onClick={() => setSearchOpen((prev) => !prev)}
              className="text-[#1A1A1A] hover:opacity-60 transition-opacity p-1"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.35} />
            </button>
            <Link
              to="/wishlist"
              aria-label="Saved Wishlist"
              className="text-[#1A1A1A] hover:opacity-60 transition-opacity p-1 flex items-center gap-1"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.35} />
              {wishlistCount > 0 && (
                <span className="font-label-sm tabular-nums">({wishlistCount})</span>
              )}
            </Link>
            <button
              type="button"
              aria-label="Shopping Bag"
              onClick={openCart}
              className="text-[#1A1A1A] hover:opacity-60 transition-opacity flex items-center gap-1 p-1"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.35} />
              <span className="font-label-sm tabular-nums">({cartCount})</span>
            </button>
          </div>
        </div>
      )}

      <div
        className={`${
          isCatalogPage ? 'hidden lg:flex' : 'flex'
        } h-20 w-full px-5 lg:px-12 items-center justify-between`}
      >
        {/* Left: Brand Logo + Desktop Nav */}
        <div className="flex items-center gap-8 lg:gap-10">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[#1A1A1A] hover:opacity-75 transition-opacity"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect
                x="1.5"
                y="1.5"
                width="21"
                height="21"
                stroke="#1A1A1A"
                strokeWidth="1.25"
              />
              <path
                d="M12 5L17.5 19H6.5L12 5Z"
                stroke="#1A1A1A"
                strokeWidth="1.25"
              />
            </svg>
            <span className="font-serif text-[22px] tracking-[0.14em] text-[#1A1A1A] uppercase">
              Atelier
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-7">
            {DEPARTMENT_LINKS.map((item) => {
              const params = new URLSearchParams(location.search);
              const activeDept = params.get('gender') || params.get('department');
              const isActive =
                item.department === null
                  ? location.pathname === '/catalog' && !activeDept
                  : location.pathname === '/catalog' && activeDept === item.department;
              const subCats = item.department
                ? groupedCategories[item.department] || []
                : [];

              return (
                <div
                  key={item.label}
                  className="relative py-2"
                  onMouseEnter={() =>
                    setOpenDeptMenu(item.department || null)
                  }
                  onMouseLeave={() => setOpenDeptMenu(null)}
                >
                  <Link
                    to={item.to}
                    onClick={() => setOpenDeptMenu(null)}
                    className={`font-label-lg uppercase tracking-[0.16em] transition-colors ${isActive
                        ? 'text-[#1A1A1A] border-b border-[#1A1A1A] pb-0.5'
                        : 'text-[#666666] hover:text-[#1A1A1A]'
                      }`}
                  >
                    {item.label}
                  </Link>

                  {item.department &&
                    openDeptMenu === item.department &&
                    subCats.length > 0 && (
                      <div className="absolute left-0 top-full pt-2 z-50">
                        <div className="w-56 bg-[#FAF9F6] border border-[#E5E0D8] py-3 px-4 space-y-2">
                          <Link
                            to={`/catalog?gender=${item.department}`}
                            onClick={() => setOpenDeptMenu(null)}
                            className="block font-caption uppercase tracking-[0.16em] text-[#1A1A1A] pb-2 border-b border-[#E5E0D8] hover:opacity-60"
                          >
                            All {item.label}
                          </Link>
                          {subCats.map((cat) => (
                            <Link
                              key={cat._id}
                              to={`/catalog?gender=${item.department}&category=${encodeURIComponent(
                                cat.name
                              )}`}
                              onClick={() => setOpenDeptMenu(null)}
                              className="block font-caption uppercase tracking-[0.14em] text-[#666666] hover:text-[#1A1A1A] py-0.5"
                            >
                              {cat.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-4 lg:gap-5">
          <button
            type="button"
            aria-label="Search Catalog"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="text-[#1A1A1A] hover:opacity-60 transition-opacity p-1"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.35} />
          </button>

          {isAdmin && (
            <Link
              to={ADMIN_PATH}
              title="Atelier Studio Console"
              className="hidden sm:inline-flex items-center gap-1.5 font-caption uppercase tracking-[0.16em] border border-[#1A1A1A] px-2.5 py-1 text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white transition-colors"
            >
              <Shield className="w-3.5 h-3.5" strokeWidth={1.35} />
              <span>Studio</span>
            </Link>
          )}

          <Link
            to="/wishlist"
            aria-label="Saved Wishlist"
            className="text-[#1A1A1A] hover:opacity-60 transition-opacity p-1 flex items-center gap-1"
          >
            <Heart className="w-[18px] h-[18px]" strokeWidth={1.35} />
            {wishlistCount > 0 && (
              <span className="font-label-sm tabular-nums">({wishlistCount})</span>
            )}
          </Link>

          <Link
            to={isAuthenticated ? '/profile' : '/login'}
            aria-label="Account"
            className="text-[#1A1A1A] hover:opacity-60 transition-opacity p-1 flex items-center gap-1.5"
          >
            <User className="w-[18px] h-[18px]" strokeWidth={1.35} />
          </Link>

          <button
            type="button"
            aria-label="Shopping Bag"
            onClick={openCart}
            className="text-[#1A1A1A] hover:opacity-60 transition-opacity flex items-center gap-1.5 p-1"
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.35} />
            <span className="font-label-sm tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden text-[#1A1A1A] p-1"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={1.35} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.35} />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar with Live Autocomplete */}
      {searchOpen && (
        <div className="border-t border-[#E5E0D8] bg-[#FAF9F6] px-5 lg:px-12 py-4">
          <div className="max-w-2xl mx-auto">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-4 border-b border-[#1A1A1A] pb-2"
            >
              <Search className="w-4 h-4 text-[#666666]" strokeWidth={1.35} />
              <input
                type="text"
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="SEARCH BY SILHOUETTE, FABRIC, OR COLLECTION..."
                className="w-full bg-transparent text-[13px] tracking-[0.08em] uppercase text-[#1A1A1A] placeholder:text-[#8A857C] focus:outline-none"
              />
              <button
                type="submit"
                className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] hover:opacity-60"
              >
                Find
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchTerm('');
                  setSuggestions([]);
                }}
                className="text-[#666666] hover:text-[#1A1A1A]"
              >
                <X className="w-4 h-4" strokeWidth={1.35} />
              </button>
            </form>

            {searchTerm.trim() && (
              <div className="mt-3 bg-[#FFFFFF] border border-[#E5E0D8]">
                {searching ? (
                  <div className="px-4 py-4 font-caption uppercase tracking-[0.16em] text-[#666666]">
                    Searching archive...
                  </div>
                ) : suggestions.length === 0 ? (
                  <div className="px-4 py-4 font-caption uppercase tracking-[0.14em] text-[#666666]">
                    No matching pieces found for &ldquo;{searchTerm.trim()}&rdquo;
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E0D8]">
                    {suggestions.map((item) => (
                      <Link
                        key={item._id}
                        to={`/product/${item.slug}`}
                        onClick={() => {
                          setSearchOpen(false);
                          setSearchTerm('');
                          setSuggestions([]);
                        }}
                        className="flex items-center gap-4 px-4 py-3 hover:bg-[#FAF9F6] transition-colors"
                      >
                        <div className="w-11 aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8] shrink-0 overflow-hidden">
                          {item.images?.[0]?.url && (
                            <img
                              src={item.images[0].url}
                              alt={item.title}
                              onError={handleImageError}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-serif text-[15px] text-[#1A1A1A] truncate">
                            {item.title}
                          </p>
                          <p className="font-caption uppercase tracking-[0.14em] text-[#666666]">
                            {item.department ? `${item.department} • ` : ''}
                            {item.category}
                          </p>
                        </div>
                        <span className="font-body-md text-[#1A1A1A] tabular-nums shrink-0">
                          {formatINR(item.price)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E5E0D8] bg-[#FAF9F6] px-5 py-6 space-y-4 max-h-[calc(100vh-5rem)] overflow-y-auto">
          <div className="flex items-center justify-between pb-2 border-b border-[#E5E0D8]">
            <span className="font-caption uppercase tracking-[0.18em] text-[#666666]">
              Archive Directory
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close Menu"
              className="text-[#1A1A1A] p-1"
            >
              <X className="w-4 h-4" strokeWidth={1.35} />
            </button>
          </div>
          <Link
            to="/catalog"
            onClick={() => setMobileMenuOpen(false)}
            className="block font-label-lg uppercase tracking-[0.16em] text-[#1A1A1A] py-1.5 border-b border-[#E5E0D8]"
          >
            New Arrivals
          </Link>
          {['Women', 'Men'].map((dept) => (
            <div key={dept} className="pb-2 border-b border-[#E5E0D8]">
              <Link
                to={`/catalog?gender=${dept}`}
                onClick={() => setMobileMenuOpen(false)}
                className="block font-label-lg uppercase tracking-[0.16em] text-[#1A1A1A] py-1.5"
              >
                {dept}
              </Link>
              {(groupedCategories[dept] || []).length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1.5">
                  {groupedCategories[dept].map((cat) => (
                    <Link
                      key={cat._id}
                      to={`/catalog?gender=${dept}&category=${encodeURIComponent(
                        cat.name
                      )}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-2.5 py-1 border border-[#E5E0D8] font-caption uppercase tracking-[0.14em] text-[#666666] hover:text-[#1A1A1A] hover:border-[#1A1A1A]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          {isAdmin && (
            <Link
              to={ADMIN_PATH}
              onClick={() => setMobileMenuOpen(false)}
              className="block font-label-lg uppercase tracking-[0.16em] text-[#1A1A1A] py-1.5 border-b border-[#E5E0D8]"
            >
              Studio Console
            </Link>
          )}
          <Link
            to="/wishlist"
            onClick={() => setMobileMenuOpen(false)}
            className="block font-label-lg uppercase tracking-[0.16em] text-[#1A1A1A] py-1.5 border-b border-[#E5E0D8]"
          >
            Wishlist {wishlistCount > 0 ? `(${wishlistCount})` : ''}
          </Link>
          <Link
            to={isAuthenticated ? '/profile' : '/login'}
            onClick={() => setMobileMenuOpen(false)}
            className="block font-label-lg uppercase tracking-[0.16em] text-[#666666] py-1.5"
          >
            {isAuthenticated ? 'Client Profile & Orders' : 'Sign In / Register'}
          </Link>
        </div>
      )}
    </header>
  );
};

export default Navbar;
