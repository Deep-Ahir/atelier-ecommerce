import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Edit3,
  FolderKanban,
  LayoutGrid,
  LogOut,
  Plus,
  ReceiptText,
  Shirt,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { ALL_SIZES, formatINR, getTotalStock, handleImageError, PLACEHOLDER_IMAGE_URL } from '../utils/format';

const ORDER_STATUSES = ['Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const DEPARTMENTS = ['Men', 'Women'];

const EMPTY_PRODUCT_FORM = {
  title: '',
  department: 'Women',
  category: 'Outerwear',
  price: '',
  description: '',
  compositionAndCare: '',
  isFeatured: false,
  imageUrl: '',
  existingImages: [],
  variants: [
    { color: 'Obsidian', colorHex: '#1A1A1A', size: 'S', stock: 5 },
    { color: 'Obsidian', colorHex: '#1A1A1A', size: 'M', stock: 8 },
  ],
};

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [paletteColors, setPaletteColors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderFilter, setOrderFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [salesView, setSalesView] = useState('daily');
  const [restockingKey, setRestockingKey] = useState('');

  // Category Manager State
  const [categoryForm, setCategoryForm] = useState({
    parentDepartment: 'Women',
    name: '',
    description: '',
  });
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const [categorySuccess, setCategorySuccess] = useState('');
  const [deletingCategoryId, setDeletingCategoryId] = useState('');

  // Color Palette Manager State
  const [colorForm, setColorForm] = useState({ name: '', hex: '#1A1A1A' });
  const [colorSaving, setColorSaving] = useState(false);
  const [colorError, setColorError] = useState('');
  const [colorSuccess, setColorSuccess] = useState('');
  const [deletingColorId, setDeletingColorId] = useState('');

  // Product Modal State
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [savingProduct, setSavingProduct] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes, catRes, colRes] = await Promise.all([
        api.get('/products'),
        api.get('/orders'),
        api.get('/categories'),
        api.get('/colors'),
      ]);
      setProducts(prodRes.data.products || []);
      setOrders(ordRes.data.orders || []);
      setCategories(catRes.data.categories || []);
      setPaletteColors(colRes.data.colors || []);
    } catch (err) {
      console.error('Failed to load studio console data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Computed Studio KPIs
  const nonCancelledOrders = useMemo(
    () => orders.filter((o) => o.orderStatus !== 'Cancelled'),
    [orders]
  );

  const totalRevenue = useMemo(
    () =>
      nonCancelledOrders.reduce(
        (sum, o) => sum + (Number(o.totalAmount) || 0),
        0
      ),
    [nonCancelledOrders]
  );

  const lowStockVariants = useMemo(() => {
    const alerts = [];
    products.forEach((p) => {
      (p.variants || []).forEach((v) => {
        if (v.stock <= 3) {
          alerts.push({
            product: p,
            productId: p._id,
            title: p.title,
            variantId: v._id,
            color: v.color,
            size: v.size,
            stock: v.stock,
          });
        }
      });
    });
    return alerts.sort((a, b) => a.stock - b.stock);
  }, [products]);

  const salesChartData = useMemo(() => {
    const now = new Date();
    if (salesView === 'daily') {
      const days = [];
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        });
        days.push({ key, label, amount: 0, count: 0 });
      }
      nonCancelledOrders.forEach((o) => {
        const key = new Date(o.createdAt).toISOString().slice(0, 10);
        const bucket = days.find((b) => b.key === key);
        if (bucket) {
          bucket.amount += Number(o.totalAmount) || 0;
          bucket.count += 1;
        }
      });
      return days;
    }

    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      months.push({ key, label, amount: 0, count: 0 });
    }
    nonCancelledOrders.forEach((o) => {
      const d = new Date(o.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = months.find((b) => b.key === key);
      if (bucket) {
        bucket.amount += Number(o.totalAmount) || 0;
        bucket.count += 1;
      }
    });
    return months;
  }, [nonCancelledOrders, salesView]);

  const maxChartAmount = useMemo(
    () => Math.max(...salesChartData.map((d) => d.amount), 1),
    [salesChartData]
  );

  const handleQuickRestock = async (alertItem, addQty = 5) => {
    const key = `${alertItem.productId}-${alertItem.color}-${alertItem.size}`;
    setRestockingKey(key);
    try {
      const updatedVariants = (alertItem.product.variants || []).map((v) =>
        v.color === alertItem.color && v.size === alertItem.size
          ? {
            color: v.color,
            colorHex: v.colorHex,
            size: v.size,
            stock: (Number(v.stock) || 0) + addQty,
          }
          : {
            color: v.color,
            colorHex: v.colorHex,
            size: v.size,
            stock: Number(v.stock) || 0,
          }
      );

      const { data } = await api.put(`/products/${alertItem.productId}`, {
        variants: updatedVariants,
      });

      setProducts((prev) =>
        prev.map((p) => (p._id === alertItem.productId ? data.product : p))
      );
    } catch (err) {
      console.error('Failed to restock variant:', err);
    } finally {
      setRestockingKey('');
    }
  };

  const categoryBreakdown = useMemo(() => {
    const counts = {};
    products.forEach((p) => {
      const label = p.category || 'Uncategorized';
      counts[label] = (counts[label] || 0) + 1;
    });
    const total = products.length || 1;
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([cat, count]) => ({
        cat,
        count,
        pct: Math.round((count / total) * 100),
      }));
  }, [products]);

  const modalCategories = useMemo(
    () =>
      categories.filter(
        (c) => c.parentDepartment === productForm.department
      ),
    [categories, productForm.department]
  );

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setCategoryError('');
    setCategorySuccess('');
    if (!categoryForm.name.trim()) {
      setCategoryError('Category name is required.');
      return;
    }
    setCategorySaving(true);
    try {
      const { data } = await api.post('/categories', {
        parentDepartment: categoryForm.parentDepartment,
        name: categoryForm.name.trim(),
        description: categoryForm.description.trim(),
      });
      setCategoryForm((prev) => ({ ...prev, name: '', description: '' }));
      setCategorySuccess(
        `Added "${data.category.name}" under ${data.category.parentDepartment}.`
      );
      await fetchData();
    } catch (err) {
      setCategoryError(
        err.response?.data?.message || 'Unable to create category.'
      );
    } finally {
      setCategorySaving(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    setCategoryError('');
    setCategorySuccess('');
    if (cat.productCount > 0) {
      setCategoryError(
        `Cannot delete "${cat.name}" (${cat.parentDepartment}): ${cat.productCount} product(s) are currently assigned to this category. Reassign or remove them first.`
      );
      return;
    }
    if (
      !window.confirm(
        `Delete "${cat.name}" from the ${cat.parentDepartment} department?`
      )
    ) {
      return;
    }
    setDeletingCategoryId(cat._id);
    try {
      await api.delete(`/categories/${cat._id}`);
      setCategorySuccess(
        `Removed "${cat.name}" from ${cat.parentDepartment}.`
      );
      await fetchData();
    } catch (err) {
      setCategoryError(
        err.response?.data?.message || 'Unable to delete category.'
      );
    } finally {
      setDeletingCategoryId('');
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus =
        orderFilter === 'All' || o.orderStatus === orderFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        o._id.toLowerCase().includes(q) ||
        o.user?.name?.toLowerCase().includes(q) ||
        o.shippingAddress?.fullName?.toLowerCase().includes(q) ||
        o.shippingAddress?.city?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [orders, orderFilter, searchQuery]);

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, {
        orderStatus: nextStatus,
      });
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, orderStatus: data.order.orderStatus } : o))
      );
    } catch (err) {
      console.error('Failed to update order status:', err);
    }
  };

  const handleCreateColor = async (e) => {
    e.preventDefault();
    setColorError('');
    setColorSuccess('');
    if (!colorForm.name.trim()) {
      setColorError('Color name is required.');
      return;
    }
    setColorSaving(true);
    try {
      const { data } = await api.post('/colors', {
        name: colorForm.name.trim(),
        hex: colorForm.hex,
      });
      setColorForm({ name: '', hex: '#1A1A1A' });
      setColorSuccess(`Added "${data.color.name}" (${data.color.hex}) to palette.`);
      await fetchData();
    } catch (err) {
      setColorError(err.response?.data?.message || 'Unable to add color.');
    } finally {
      setColorSaving(false);
    }
  };

  const handleDeleteColor = async (col) => {
    setColorError('');
    setColorSuccess('');
    if (!window.confirm(`Remove "${col.name}" (${col.hex}) from Atelier color palette?`)) {
      return;
    }
    setDeletingColorId(col._id);
    try {
      await api.delete(`/colors/${col._id}`);
      setColorSuccess(`Removed "${col.name}" from palette.`);
      await fetchData();
    } catch (err) {
      setColorError(err.response?.data?.message || 'Unable to delete color.');
    } finally {
      setDeletingColorId('');
    }
  };

  const openCreateModal = () => {
    const defaultDept = 'Women';
    const firstCat =
      categories.find((c) => c.parentDepartment === defaultDept)?.name ||
      'Outerwear';
    const defaultColor = paletteColors[0] || { name: 'Obsidian', hex: '#1A1A1A' };
    setEditingProductId(null);
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      department: defaultDept,
      category: firstCat,
      variants: [
        { color: defaultColor.name, colorHex: defaultColor.hex, size: 'S', stock: 5 },
        { color: defaultColor.name, colorHex: defaultColor.hex, size: 'M', stock: 8 },
      ],
    });
    setSelectedFiles([]);
    setFormError('');
    setProductModalOpen(true);
  };

  const openEditModal = (product) => {
    const dept = ['Men', 'Women'].includes(product.department)
      ? product.department
      : 'Women';
    const defaultColor = paletteColors[0] || { name: 'Obsidian', hex: '#1A1A1A' };
    setEditingProductId(product._id);
    setProductForm({
      title: product.title,
      department: dept,
      category:
        product.category ||
        categories.find((c) => c.parentDepartment === dept)?.name ||
        '',
      price: product.price,
      description: product.description,
      compositionAndCare: product.compositionAndCare || '',
      isFeatured: Boolean(product.isFeatured),
      imageUrl: product.images?.[0]?.url || '',
      existingImages: product.images || [],
      variants: product.variants?.length
        ? product.variants.map((v) => ({
          color: v.color,
          colorHex: v.colorHex || '',
          size: v.size,
          stock: v.stock,
        }))
        : [{ color: defaultColor.name, colorHex: defaultColor.hex, size: 'M', stock: 5 }],
    });
    setSelectedFiles([]);
    setFormError('');
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!productForm.department || !productForm.category) {
      setFormError('Please select both a Department and Category.');
      return;
    }
    if (!productForm.variants.length) {
      setFormError('At least one size/color variant is required.');
      return;
    }
    setSavingProduct(true);
    try {
      const formData = new FormData();
      formData.append('title', productForm.title);
      formData.append('department', productForm.department);
      formData.append('category', productForm.category);
      formData.append('price', productForm.price);
      formData.append('description', productForm.description);
      formData.append('compositionAndCare', productForm.compositionAndCare);
      formData.append('isFeatured', String(productForm.isFeatured));
      formData.append('variants', JSON.stringify(productForm.variants));

      const trimmedUrl = productForm.imageUrl.trim();
      if (editingProductId) {
        const preserved = [...(productForm.existingImages || [])];
        if (trimmedUrl) {
          if (preserved.length === 0) {
            preserved.push({ url: trimmedUrl, public_id: '' });
          } else if (preserved[0].url !== trimmedUrl) {
            preserved[0] = { url: trimmedUrl, public_id: '' };
          }
        }
        formData.append('images', JSON.stringify(preserved));
      } else if (trimmedUrl) {
        formData.append(
          'images',
          JSON.stringify([{ url: trimmedUrl, public_id: '' }])
        );
      }

      selectedFiles.forEach((file) => {
        formData.append('images', file);
      });

      if (editingProductId) {
        await api.put(`/products/${editingProductId}`, formData);
      } else {
        await api.post('/products', formData);
      }

      setProductModalOpen(false);
      await fetchData();
    } catch (err) {
      setFormError(
        err.response?.data?.message || 'Failed to save garment to archive.'
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Remove this garment from the Atelier archive?')) {
      return;
    }
    try {
      await api.delete(`/products/${productId}`);
      setProducts((prev) => prev.filter((p) => p._id !== productId));
    } catch (err) {
      console.error('Failed to delete product:', err);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['OrderID', 'Client', 'City', 'Payment', 'Status', 'AmountINR', 'Date'],
      ...orders.map((o) => [
        o._id,
        o.shippingAddress?.fullName || o.user?.name || '',
        o.shippingAddress?.city || '',
        `${o.paymentMethod} (${o.paymentStatus})`,
        o.orderStatus,
        o.totalAmount,
        new Date(o.createdAt).toISOString(),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'atelier-orders-ledger.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col lg:flex-row">
      {/* Studio Sidebar */}
      <aside className="w-full lg:w-72 bg-[#FFFFFF] border-b lg:border-b-0 lg:border-r border-[#E5E0D8] flex flex-col justify-between shrink-0">
        <div>
          <div className="px-7 pt-7 pb-6 border-b border-[#E5E0D8]">
            <Link to="/" className="block">
              <span className="font-headline-sm uppercase tracking-[0.16em] text-[#1A1A1A] block">
                Atelier
              </span>
              <span className="font-caption uppercase text-[#666666] tracking-[0.24em] mt-1 block">
                Studio Console
              </span>
            </Link>
          </div>

          <div className="px-5 py-6">
            <p className="font-caption uppercase text-[#666666] tracking-[0.2em] px-3 pb-3">
              Archive Core
            </p>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto">
              {[
                { id: 'overview', label: 'Overview', icon: LayoutGrid },
                { id: 'products', label: 'Products', icon: Shirt },
                { id: 'categories', label: 'Categories & Colors', icon: FolderKanban },
                { id: 'orders', label: 'Orders', icon: ReceiptText },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 font-label-lg uppercase tracking-[0.14em] transition-colors whitespace-nowrap ${active
                        ? 'bg-[#1A1A1A] text-white'
                        : 'text-[#444748] hover:bg-[#F4F3F1] hover:text-[#1A1A1A]'
                      }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.35} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-6 pt-5 border-t border-[#E5E0D8]">
              <Link
                to="/"
                className="flex items-center gap-2.5 px-3.5 py-2 font-caption uppercase tracking-[0.16em] text-[#666666] hover:text-[#1A1A1A]"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.35} />
                <span>Return to Storefront</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="hidden lg:flex border-t border-[#E5E0D8] p-6 items-center justify-between">
          <div className="min-w-0">
            <p className="font-body-md font-medium text-[#1A1A1A] truncate">
              {user?.name || 'Atelier Director'}
            </p>
            <p className="font-caption uppercase tracking-[0.14em] text-[#666666] truncate">
              {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            title="Sign Out"
            className="text-[#666666] hover:text-[#1A1A1A] p-1.5"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.35} />
          </button>
        </div>
      </aside>

      {/* Main Studio Workspace */}
      <main className="flex-1 px-5 lg:px-12 py-8 lg:py-10 min-w-0">
        {/* Top Action Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E5E0D8]">
          <div>
            <div className="flex items-center gap-3 font-caption uppercase tracking-[0.2em] text-[#666666]">
              <span>Atelier Management / {activeTab}</span>
              <span>•</span>
              <span>Milan Studio Active</span>
            </div>
            <h1 className="font-headline-lg lg:font-display-lg text-[#1A1A1A] mt-2">
              Atelier Overview &amp; Archive Velocity
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-5 py-3 border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white font-label-sm uppercase tracking-[0.16em] transition-colors inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" strokeWidth={1.35} />
              <span>Export Ledger</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-6 py-3 bg-[#1A1A1A] text-white hover:bg-[#333333] font-label-sm uppercase tracking-[0.16em] transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" strokeWidth={1.35} />
              <span>Add New Piece</span>
            </button>
          </div>
        </header>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <>
            {/* 4 Sharp-Bordered KPI Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-[#E5E0D8] border border-[#E5E0D8] my-8">
              <div className="bg-[#FFFFFF] p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-caption uppercase tracking-[0.18em] text-[#666666]">
                      Total Revenue
                    </span>
                    <span className="font-caption text-[#666666]">₹ INR</span>
                  </div>
                  <div className="font-headline-lg text-[#1A1A1A] tabular-nums">
                    {formatINR(totalRevenue)}
                  </div>
                </div>
                <div className="pt-5 mt-5 border-t border-[#E5E0D8] flex items-center justify-between font-caption uppercase tracking-[0.14em] text-[#666666]">
                  <span>Excl. Cancelled</span>
                  <span>Live Ledger</span>
                </div>
              </div>

              <div className="bg-[#FFFFFF] p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-caption uppercase tracking-[0.18em] text-[#666666]">
                      Total Orders
                    </span>
                    <Truck className="w-4 h-4 text-[#666666]" strokeWidth={1.35} />
                  </div>
                  <div className="font-headline-lg text-[#1A1A1A] tabular-nums">
                    {orders.length} Orders
                  </div>
                </div>
                <div className="pt-5 mt-5 border-t border-[#E5E0D8] flex items-center justify-between font-caption uppercase tracking-[0.14em] text-[#666666]">
                  <span>
                    {nonCancelledOrders.length} Active
                  </span>
                  <span>
                    {orders.filter((o) => o.orderStatus === 'Placed').length} New
                  </span>
                </div>
              </div>

              <div className="bg-[#FFFFFF] p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-caption uppercase tracking-[0.18em] text-[#666666]">
                      Active Products
                    </span>
                    <Shirt className="w-4 h-4 text-[#666666]" strokeWidth={1.35} />
                  </div>
                  <div className="font-headline-lg text-[#1A1A1A] tabular-nums">
                    {products.length} Pieces
                  </div>
                </div>
                <div className="pt-5 mt-5 border-t border-[#E5E0D8] flex items-center justify-between font-caption uppercase tracking-[0.14em] text-[#666666]">
                  <span>4 Collections</span>
                  <span>Edition 04</span>
                </div>
              </div>

              <div className="bg-[#FFFFFF] p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-caption uppercase tracking-[0.18em] text-[#666666]">
                      Low-Stock Alerts
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full ${lowStockVariants.length > 0 ? 'bg-[#BA1A1A]' : 'bg-[#1A1A1A]'
                        }`}
                    />
                  </div>
                  <div className="font-headline-lg text-[#1A1A1A] tabular-nums">
                    {lowStockVariants.length} Variants
                  </div>
                </div>
                <div className="pt-5 mt-5 border-t border-[#E5E0D8] flex items-center justify-between font-caption uppercase tracking-[0.14em]">
                  <span className="text-[#666666] truncate max-w-[160px]">
                    {lowStockVariants[0]
                      ? `${lowStockVariants[0].title} (${lowStockVariants[0].size})`
                      : 'All variants stocked'}
                  </span>
                  <span className={lowStockVariants.length > 0 ? 'text-[#BA1A1A]' : 'text-[#666666]'}>
                    ≤ 3 Units
                  </span>
                </div>
              </div>
            </section>

            {/* Studio Pulse Strip: Sales Bar Chart & Low Stock Warning List */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10">
              {/* Left: Sales Bar Chart & Category Share */}
              <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5E0D8] p-7 flex flex-col justify-between">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#E5E0D8]">
                  <div>
                    <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1">
                      Archive Sales Performance
                    </span>
                    <h2 className="font-headline-sm text-[#1A1A1A]">
                      Revenue Bar Chart &amp; Silhouette Share
                    </h2>
                  </div>
                  <div className="inline-flex border border-[#E5E0D8]">
                    {[
                      { id: 'daily', label: 'Daily (7D)' },
                      { id: 'monthly', label: 'Monthly (6M)' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSalesView(opt.id)}
                        className={`px-3 py-1 font-caption uppercase tracking-[0.14em] transition-colors ${salesView === opt.id
                            ? 'bg-[#1A1A1A] text-[#FAF9F6]'
                            : 'bg-[#FAF9F6] text-[#666666] hover:text-[#1A1A1A]'
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Minimalist Bar Chart */}
                <div className="py-6 border-b border-[#E5E0D8]">
                  <div className="h-40 flex items-end gap-3 border-b border-[#E5E0D8] pb-2">
                    {salesChartData.map((bar) => {
                      const heightPct =
                        bar.amount > 0
                          ? Math.max(8, Math.round((bar.amount / maxChartAmount) * 100))
                          : 3;
                      return (
                        <div
                          key={bar.key}
                          className="flex-1 h-full flex flex-col justify-end items-center group"
                          title={`${bar.label}: ${formatINR(bar.amount)} (${bar.count} orders)`}
                        >
                          <span className="font-caption text-[#666666] opacity-0 group-hover:opacity-100 transition-opacity mb-1 tabular-nums whitespace-nowrap">
                            {bar.amount > 0 ? formatINR(bar.amount) : '₹0'}
                          </span>
                          <div
                            className={`w-full transition-all ${bar.amount > 0
                                ? 'bg-[#1A1A1A] group-hover:bg-[#333333]'
                                : 'bg-[#EFEEEB]'
                              }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex gap-3 pt-2">
                    {salesChartData.map((bar) => (
                      <div
                        key={bar.key}
                        className="flex-1 text-center font-caption uppercase tracking-[0.1em] text-[#666666] truncate"
                      >
                        {bar.label}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Category Share */}
                <div className="pt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {categoryBreakdown.map((item) => (
                    <div key={item.cat}>
                      <div className="flex justify-between font-caption uppercase tracking-[0.12em] mb-1">
                        <span className="text-[#1A1A1A]">{item.cat}</span>
                        <span className="text-[#666666] tabular-nums">
                          {item.pct}%
                        </span>
                      </div>
                      <div className="h-1 bg-[#EFEEEB] w-full">
                        <div
                          className="h-full bg-[#1A1A1A]"
                          style={{ width: `${item.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Low Stock Inventory Warning List */}
              <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5E0D8] p-7 flex flex-col justify-between">
                <div className="flex items-start justify-between pb-5 border-b border-[#E5E0D8]">
                  <div>
                    <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1">
                      Inventory Threshold ≤ 3
                    </span>
                    <h2 className="font-headline-sm text-[#1A1A1A]">
                      Low Stock Inventory
                    </h2>
                  </div>
                  <span className="font-caption uppercase tracking-[0.14em] px-2.5 py-1 border border-[#E5E0D8] bg-[#FAF9F6] text-[#1A1A1A]">
                    {lowStockVariants.length} Alerts
                  </span>
                </div>

                {lowStockVariants.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="font-body-md text-[#666666]">
                      All size &amp; color variants hold more than 3 units in
                      studio stock.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E0D8] max-h-64 overflow-y-auto my-2 pr-1">
                    {lowStockVariants.map((item) => {
                      const key = `${item.productId}-${item.color}-${item.size}`;
                      const isBusy = restockingKey === key;
                      return (
                        <div
                          key={key}
                          className="py-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-body-md font-medium text-[#1A1A1A] truncate">
                              {item.title}
                            </p>
                            <p className="font-caption uppercase tracking-[0.12em] text-[#666666] mt-0.5">
                              {item.color} • Size {item.size} •{' '}
                              <span className="text-[#BA1A1A] font-medium">
                                {item.stock} Left
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickRestock(item, 5)}
                              className="border border-[#1A1A1A] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#FAF9F6] transition-colors font-caption uppercase tracking-[0.14em] px-2.5 py-1 disabled:opacity-50"
                            >
                              {isBusy ? '...' : '+5 Restock'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(item.product)}
                              className="text-[#666666] hover:text-[#1A1A1A] p-1"
                              title="Edit Garment"
                            >
                              <Edit3 className="w-3.5 h-3.5" strokeWidth={1.35} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="pt-4 border-t border-[#E5E0D8] flex items-center justify-between font-caption uppercase tracking-[0.14em] text-[#666666]">
                  <span>Instant Studio Restock</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('products')}
                    className="text-[#1A1A1A] border-b border-[#1A1A1A] hover:opacity-60"
                  >
                    Manage All Pieces →
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {/* PRODUCTS MANAGEMENT TAB */}
        {activeTab === 'products' && (
          <section className="my-8 bg-[#FFFFFF] border border-[#E5E0D8]">
            <div className="p-6 border-b border-[#E5E0D8] flex items-center justify-between">
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                  Garment Archive
                </span>
                <h2 className="font-headline-sm text-[#1A1A1A]">
                  Catalog Inventory ({products.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={openCreateModal}
                className="bg-[#1A1A1A] text-white font-caption uppercase tracking-[0.16em] px-4 py-2.5"
              >
                + New Piece
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E0D8] bg-[#FAF9F6] font-caption uppercase tracking-[0.16em] text-[#666666]">
                    <th className="py-3.5 px-6">Garment</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Price</th>
                    <th className="py-3.5 px-4">Total Stock</th>
                    <th className="py-3.5 px-4">Featured</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D8] font-body-md">
                  {products.map((prod) => (
                    <tr key={prod._id} className="hover:bg-[#FAF9F6]">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={prod.images?.[0]?.url || PLACEHOLDER_IMAGE_URL}
                            alt={prod.title}
                            onError={handleImageError}
                            className="w-10 h-13 aspect-[3/4] object-cover border border-[#E5E0D8] bg-[#EFEEEB]"
                          />
                          <div>
                            <p className="font-medium text-[#1A1A1A]">
                              {prod.title}
                            </p>
                            <p className="font-caption text-[#666666]">
                              {prod.variants?.length || 0} variants
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-caption uppercase tracking-[0.14em] text-[#444748]">
                        <span className="text-[#1A1A1A]">{prod.department}</span>
                        {prod.department ? ' • ' : ''}
                        {prod.category}
                      </td>
                      <td className="py-4 px-4 tabular-nums">
                        {formatINR(prod.price)}
                      </td>
                      <td className="py-4 px-4 tabular-nums">
                        {getTotalStock(prod.variants)} units
                      </td>
                      <td className="py-4 px-4 font-caption uppercase">
                        {prod.isFeatured ? 'Yes' : '—'}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditModal(prod)}
                            className="text-[#1A1A1A] hover:opacity-60 p-1"
                            title="Edit Piece"
                          >
                            <Edit3 className="w-4 h-4" strokeWidth={1.35} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(prod._id)}
                            className="text-[#BA1A1A] hover:opacity-60 p-1"
                            title="Delete Piece"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.35} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* CATEGORIES MANAGEMENT TAB */}
        {activeTab === 'categories' && (
          <section className="my-8 space-y-6">
            <div className="bg-[#FFFFFF] border border-[#E5E0D8] p-7">
              <div className="pb-5 border-b border-[#E5E0D8] mb-6">
                <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1">
                  Taxonomy Architecture
                </span>
                <h2 className="font-headline-sm text-[#1A1A1A]">
                  Department &amp; Sub-Category Manager
                </h2>
              </div>

              {categoryError && (
                <div className="mb-5 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-4 py-3 font-body-md text-[#93000A]">
                  {categoryError}
                </div>
              )}
              {categorySuccess && (
                <div className="mb-5 border border-[#1A1A1A] bg-[#FAF9F6] px-4 py-3 font-body-md text-[#1A1A1A]">
                  {categorySuccess}
                </div>
              )}

              <form
                onSubmit={handleCreateCategory}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
              >
                <div className="md:col-span-3">
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Department
                  </label>
                  <select
                    value={categoryForm.parentDepartment}
                    onChange={(e) =>
                      setCategoryForm({
                        ...categoryForm,
                        parentDepartment: e.target.value,
                      })
                    }
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-4">
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Sub-Category Name
                  </label>
                  <input
                    type="text"
                    required
                    value={categoryForm.name}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, name: e.target.value })
                    }
                    placeholder="e.g. Tailored Blazers"
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Description (Optional)
                  </label>
                  <input
                    type="text"
                    value={categoryForm.description}
                    onChange={(e) =>
                      setCategoryForm({
                        ...categoryForm,
                        description: e.target.value,
                      })
                    }
                    placeholder="Brief editorial summary"
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={categorySaving}
                    className="w-full py-2.5 px-4 bg-[#1A1A1A] text-[#FAF9F6] hover:bg-[#333333] font-caption uppercase tracking-[0.16em] transition-colors disabled:opacity-50"
                  >
                    {categorySaving ? 'Saving...' : '+ Add'}
                  </button>
                </div>
              </form>
            </div>

            {/* Strictly Two Department Groups: Men & Women */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {DEPARTMENTS.map((dept) => {
                const deptCats = categories.filter(
                  (c) => c.parentDepartment === dept
                );
                return (
                  <div
                    key={dept}
                    className="bg-[#FFFFFF] border border-[#E5E0D8]"
                  >
                    <div className="px-6 py-4 border-b border-[#E5E0D8] bg-[#FAF9F6] flex items-center justify-between">
                      <div>
                        <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block">
                          Department
                        </span>
                        <h3 className="font-headline-sm text-[#1A1A1A]">
                          {dept} ({deptCats.length})
                        </h3>
                      </div>
                      <span className="font-caption uppercase tracking-[0.14em] text-[#666666]">
                        {products.filter((p) => p.department === dept).length} Pieces
                      </span>
                    </div>

                    {deptCats.length === 0 ? (
                      <div className="p-8 text-center font-body-md text-[#666666]">
                        No sub-categories added under {dept}.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E5E0D8]">
                        {deptCats.map((cat) => (
                          <div
                            key={cat._id}
                            className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2.5">
                                <span className="font-body-md font-medium text-[#1A1A1A]">
                                  {cat.name}
                                </span>
                                <span className="font-caption uppercase tracking-[0.12em] px-2 py-0.5 border border-[#E5E0D8] bg-[#FAF9F6] text-[#666666] tabular-nums">
                                  {cat.productCount || 0}{' '}
                                  {cat.productCount === 1 ? 'Piece' : 'Pieces'}
                                </span>
                              </div>
                              {cat.description && (
                                <p className="font-caption text-[#666666] mt-1 truncate">
                                  {cat.description}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              disabled={deletingCategoryId === cat._id}
                              onClick={() => handleDeleteCategory(cat)}
                              title={
                                cat.productCount > 0
                                  ? `Assigned to ${cat.productCount} product(s)`
                                  : `Delete ${cat.name}`
                              }
                              className={`p-1.5 transition-colors ${
                                cat.productCount > 0
                                  ? 'text-[#A09D97] hover:text-[#BA1A1A]'
                                  : 'text-[#666666] hover:text-[#BA1A1A]'
                              }`}
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={1.35} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Color Palette Manager */}
            <div className="bg-[#FFFFFF] border border-[#E5E0D8] p-7">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E5E0D8] mb-6">
                <div>
                  <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1">
                    Chromatic Archive
                  </span>
                  <h2 className="font-headline-sm text-[#1A1A1A]">
                    Color Palette ({paletteColors.length})
                  </h2>
                </div>
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666]">
                  Used in Product Variant Swatch Selector
                </span>
              </div>

              {colorError && (
                <div className="mb-5 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-4 py-3 font-body-md text-[#93000A]">
                  {colorError}
                </div>
              )}
              {colorSuccess && (
                <div className="mb-5 border border-[#1A1A1A] bg-[#FAF9F6] px-4 py-3 font-body-md text-[#1A1A1A]">
                  {colorSuccess}
                </div>
              )}

              <form
                onSubmit={handleCreateColor}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pb-6 border-b border-[#E5E0D8] mb-6"
              >
                <div className="md:col-span-3">
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Pick Swatch
                  </label>
                  <div className="flex items-center gap-3 py-1">
                    <input
                      type="color"
                      value={colorForm.hex}
                      onChange={(e) =>
                        setColorForm({ ...colorForm, hex: e.target.value.toUpperCase() })
                      }
                      aria-label="Color Picker"
                      className="w-9 h-9 border border-[#E5E0D8] bg-transparent cursor-pointer p-0.5"
                    />
                    <span className="font-caption uppercase tracking-[0.12em] text-[#1A1A1A] tabular-nums">
                      {colorForm.hex}
                    </span>
                  </div>
                </div>

                <div className="md:col-span-6">
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Color Name
                  </label>
                  <input
                    type="text"
                    required
                    value={colorForm.name}
                    onChange={(e) =>
                      setColorForm({ ...colorForm, name: e.target.value })
                    }
                    placeholder="e.g. Warm Camel"
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>

                <div className="md:col-span-3">
                  <button
                    type="submit"
                    disabled={colorSaving}
                    className="w-full py-2.5 px-4 bg-[#1A1A1A] text-[#FAF9F6] hover:bg-[#333333] font-caption uppercase tracking-[0.16em] transition-colors disabled:opacity-50"
                  >
                    {colorSaving ? 'Saving...' : '+ Add Color'}
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {paletteColors.map((col) => (
                  <div
                    key={col._id}
                    className="flex items-center justify-between gap-3 border border-[#E5E0D8] bg-[#FAF9F6] px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-7 h-7 rounded-full border border-[#B8B4AC] shrink-0"
                        style={{ backgroundColor: col.hex }}
                        title={`${col.name} (${col.hex})`}
                      />
                      <div className="min-w-0">
                        <p className="font-body-md font-medium text-[#1A1A1A] truncate">
                          {col.name}
                        </p>
                        <p className="font-caption uppercase tracking-[0.12em] text-[#666666] tabular-nums">
                          {col.hex}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={deletingColorId === col._id}
                      onClick={() => handleDeleteColor(col)}
                      title={`Delete ${col.name}`}
                      className="text-[#666666] hover:text-[#BA1A1A] p-1 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.35} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* RECENT ORDERS / FULL ORDERS LEDGER (Shown on Overview & Orders tabs) */}
        {(activeTab === 'overview' || activeTab === 'orders') && (
          <section className="my-8 bg-[#FFFFFF] border border-[#E5E0D8]">
            <div className="p-6 border-b border-[#E5E0D8] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1">
                  Fulfillment Registry
                </span>
                <h2 className="font-headline-sm text-[#1A1A1A]">
                  Recent Archive Acquisitions &amp; Orders
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex border border-[#E5E0D8]">
                  {['All', 'Placed', 'Packed', 'Shipped', 'Delivered'].map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setOrderFilter(status)}
                        className={`px-3 py-1.5 font-caption uppercase tracking-[0.14em] transition-colors ${orderFilter === status
                            ? 'bg-[#1A1A1A] text-white'
                            : 'bg-[#FAF9F6] text-[#666666] hover:text-[#1A1A1A]'
                          }`}
                      >
                        {status}
                      </button>
                    )
                  )}
                </div>

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="FIND CLIENT OR REF..."
                  className="bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 px-2 font-caption uppercase tracking-[0.12em] focus:outline-none w-48"
                />
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center font-caption uppercase tracking-[0.16em] text-[#666666]">
                Synchronizing Atelier Ledger...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-12 text-center font-body-md text-[#666666]">
                No orders match the selected filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E0D8] bg-[#FAF9F6] font-caption uppercase tracking-[0.16em] text-[#666666]">
                      <th className="py-3.5 px-6">Order ID</th>
                      <th className="py-3.5 px-4">Client &amp; City</th>
                      <th className="py-3.5 px-4">Garment / Piece</th>
                      <th className="py-3.5 px-4">Recorded</th>
                      <th className="py-3.5 px-4">Amount</th>
                      <th className="py-3.5 px-6">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E0D8] font-body-md">
                    {filteredOrders.map((order) => (
                      <tr key={order._id} className="hover:bg-[#FAF9F6]">
                        <td className="py-4 px-6 font-caption uppercase tracking-[0.12em] text-[#1A1A1A]">
                          #ATL-{order._id.slice(-4).toUpperCase()}
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-medium text-[#1A1A1A]">
                            {order.shippingAddress?.fullName ||
                              order.user?.name ||
                              'Client'}
                          </p>
                          <p className="font-caption uppercase text-[#666666]">
                            {order.shippingAddress?.city},{' '}
                            {order.shippingAddress?.state}
                          </p>
                        </td>
                        <td className="py-4 px-4">
                          <p className="text-[#1A1A1A] truncate max-w-[240px]">
                            {order.items?.[0]?.title}
                            {order.items?.length > 1
                              ? ` +${order.items.length - 1} more`
                              : ''}
                          </p>
                          <p className="font-caption uppercase text-[#666666]">
                            {order.items?.[0]?.color} • Size{' '}
                            {order.items?.[0]?.size}
                          </p>
                        </td>
                        <td className="py-4 px-4 font-caption text-[#666666]">
                          {new Date(order.createdAt).toLocaleDateString('en-IN')}
                          <span className="block uppercase">
                            {order.paymentMethod} ({order.paymentStatus})
                          </span>
                        </td>
                        <td className="py-4 px-4 tabular-nums font-medium">
                          {formatINR(order.totalAmount)}
                        </td>
                        <td className="py-4 px-6">
                          <select
                            value={order.orderStatus}
                            onChange={(e) =>
                              handleOrderStatusChange(order._id, e.target.value)
                            }
                            className="border border-[#E5E0D8] bg-[#FAF9F6] px-2.5 py-1 font-caption uppercase tracking-[0.12em] focus:border-[#1A1A1A] focus:outline-none"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div
            onClick={() => setProductModalOpen(false)}
            className="fixed inset-0 bg-[#1A1A1A]/30 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-2xl bg-[#FFFFFF] border border-[#E5E0D8] p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-4 border-b border-[#E5E0D8] mb-6">
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block">
                  Atelier Archive Entry
                </span>
                <h3 className="font-headline-sm text-[#1A1A1A]">
                  {editingProductId ? 'Edit Piece' : 'Add New Piece'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="text-[#1A1A1A] p-1"
              >
                <X className="w-5 h-5" strokeWidth={1.35} />
              </button>
            </div>

            {formError && (
              <div className="mb-5 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-4 py-3 font-body-md text-[#93000A]">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.title}
                    onChange={(e) =>
                      setProductForm({ ...productForm, title: e.target.value })
                    }
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Department
                  </label>
                  <select
                    value={productForm.department}
                    onChange={(e) => {
                      const nextDept = e.target.value;
                      const nextCats = categories.filter(
                        (c) => c.parentDepartment === nextDept
                      );
                      setProductForm({
                        ...productForm,
                        department: nextDept,
                        category: nextCats[0]?.name || '',
                      });
                    }}
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Category ({productForm.department})
                  </label>
                  <select
                    required
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm({ ...productForm, category: e.target.value })
                    }
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  >
                    {modalCategories.length === 0 ? (
                      <option value="">No categories under {productForm.department}</option>
                    ) : (
                      modalCategories.map((c) => (
                        <option key={c._id} value={c.name}>
                          {c.name}
                        </option>
                      ))
                    )}
                    {productForm.category &&
                      !modalCategories.some((c) => c.name === productForm.category) && (
                        <option value={productForm.category}>
                          {productForm.category}
                        </option>
                      )}
                  </select>
                </div>
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Price (INR)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm({ ...productForm, price: e.target.value })
                    }
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.isFeatured}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          isFeatured: e.target.checked,
                        })
                      }
                      className="accent-[#1A1A1A] w-4 h-4"
                    />
                    <span className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A]">
                      Feature on Storefront
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Description
                </label>
                <textarea
                  rows="3"
                  required
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                  className="w-full bg-transparent border border-[#E5E0D8] focus:border-[#1A1A1A] p-3 font-body-md focus:outline-none"
                />
              </div>

              <div>
                <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Composition &amp; Care
                </label>
                <input
                  type="text"
                  value={productForm.compositionAndCare}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      compositionAndCare: e.target.value,
                    })
                  }
                  placeholder="100% Double-Faced Virgin Wool. Dry clean only."
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Primary Image URL
                  </label>
                  <input
                    type="url"
                    value={productForm.imageUrl}
                    onChange={(e) =>
                      setProductForm({ ...productForm, imageUrl: e.target.value })
                    }
                    placeholder="https://images.unsplash.com/..."
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Or Upload via Cloudinary
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) =>
                      setSelectedFiles(Array.from(e.target.files || []))
                    }
                    className="w-full text-xs text-[#666666] py-1.5"
                  />
                </div>
              </div>

              {/* Variant Matrix */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-caption uppercase tracking-[0.14em] text-[#666666]">
                    Size &amp; Color Variants
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const defaultColor = paletteColors[0] || {
                        name: 'Obsidian',
                        hex: '#1A1A1A',
                      };
                      setProductForm({
                        ...productForm,
                        variants: [
                          ...productForm.variants,
                          {
                            color: defaultColor.name,
                            colorHex: defaultColor.hex,
                            size: 'L',
                            stock: 5,
                          },
                        ],
                      });
                    }}
                    className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A] underline"
                  >
                    + Add Variant
                  </button>
                </div>

                <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                  {productForm.variants.map((v, idx) => {
                    const rowPalette = paletteColors.some(
                      (c) => c.name.toLowerCase() === String(v.color || '').toLowerCase()
                    )
                      ? paletteColors
                      : [
                          ...paletteColors,
                          ...(v.color
                            ? [
                                {
                                  _id: `legacy-${idx}`,
                                  name: v.color,
                                  hex: v.colorHex || '#1A1A1A',
                                },
                              ]
                            : []),
                        ];

                    return (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#E5E0D8] p-3 bg-[#FAF9F6]"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {rowPalette.map((c) => {
                              const isSelected =
                                String(v.color || '').toLowerCase() ===
                                c.name.toLowerCase();
                              return (
                                <button
                                  key={c._id || c.name}
                                  type="button"
                                  title={`${c.name} (${c.hex})`}
                                  aria-label={`Select swatch ${c.name}`}
                                  onClick={() => {
                                    const next = [...productForm.variants];
                                    next[idx] = {
                                      ...next[idx],
                                      color: c.name,
                                      colorHex: c.hex,
                                    };
                                    setProductForm({ ...productForm, variants: next });
                                  }}
                                  className={`w-6 h-6 rounded-full border border-[#B8B4AC] transition-all outline-none shrink-0 ${
                                    isSelected
                                      ? 'ring-1 ring-[#1A1A1A] ring-offset-2 ring-offset-[#FAF9F6]'
                                      : 'hover:ring-1 hover:ring-[#8A857C] ring-offset-1 ring-offset-[#FAF9F6]'
                                  }`}
                                  style={{ backgroundColor: c.hex }}
                                />
                              );
                            })}
                          </div>
                          <span className="font-caption uppercase tracking-[0.12em] text-[#666666] block mt-1.5">
                            {v.color || 'Select a swatch'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <select
                            value={v.size}
                            onChange={(e) => {
                              const next = [...productForm.variants];
                              next[idx] = { ...next[idx], size: e.target.value };
                              setProductForm({ ...productForm, variants: next });
                            }}
                            className="bg-[#FFFFFF] border border-[#E5E0D8] px-2.5 py-1.5 text-xs focus:border-[#1A1A1A] focus:outline-none"
                          >
                            {ALL_SIZES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min="0"
                            value={v.stock}
                            onChange={(e) => {
                              const next = [...productForm.variants];
                              next[idx] = {
                                ...next[idx],
                                stock: Number(e.target.value),
                              };
                              setProductForm({ ...productForm, variants: next });
                            }}
                            className="w-20 bg-[#FFFFFF] border border-[#E5E0D8] px-2.5 py-1.5 text-xs focus:border-[#1A1A1A] focus:outline-none tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = productForm.variants.filter(
                                (_, i) => i !== idx
                              );
                              setProductForm({ ...productForm, variants: next });
                            }}
                            className="text-[#666666] hover:text-[#BA1A1A] p-1"
                            title="Remove Variant"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="w-full bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.16em] py-4 hover:bg-[#333333] transition-colors disabled:bg-[#747878]"
              >
                {savingProduct
                  ? 'Recording Piece...'
                  : editingProductId
                    ? 'Save Changes'
                    : 'Publish to Archive'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
