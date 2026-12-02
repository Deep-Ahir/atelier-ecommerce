import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Download,
  Edit3,
  FolderKanban,
  Image as ImageIcon,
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
import {
  ALL_SIZES,
  ALL_SIZE_OPTIONS,
  formatINR,
  getTotalStock,
  handleImageError,
  PLACEHOLDER_IMAGE_URL,
  SIZE_PRESETS,
} from '../utils/format';

const ORDER_STATUSES = ['Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed', 'Refunded', 'Cancelled'];
const DEPARTMENTS = ['Men', 'Women'];
const DEFAULT_CATEGORY_GROUPS = [
  'Topwear',
  'Bottomwear',
  'Bottomwear & Outerwear',
  'Outerwear',
  'Accessories',
  'Footwear',
];
const LAST_SEEN_ORDER_TIME_KEY = 'atelier_admin_last_seen_order_time';
const ACK_ORDER_IDS_KEY = 'atelier_admin_ack_order_ids';
const PENDING_ALERT_STATUSES = new Set(['Placed', 'Confirmed', 'Processing']);

const readLastSeenOrderTime = () => {
  try {
    return localStorage.getItem(LAST_SEEN_ORDER_TIME_KEY) || '0';
  } catch {
    return '0';
  }
};

const readAcknowledgedOrderIds = () => {
  try {
    const raw = localStorage.getItem(ACK_ORDER_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
};

const formatRelativeTime = (dateInput) => {
  const ts = new Date(dateInput).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSeconds = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSeconds < 60) return 'Just now';
  const mins = Math.floor(diffSeconds / 60);
  if (mins < 60) return `${mins} ${mins === 1 ? 'min' : 'mins'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
};

const isAccessoryCategory = (category) =>
  /accessor|bag|wallet|sunglass|watch|scarf|scarves|perfume|belt|cap|hat|jewel/i.test(
    String(category || '')
  );

const isFootwearCategory = (category) =>
  /sneaker|footwear|shoe|boot|loafer|sandal/i.test(String(category || ''));

const getDefaultSizesForCategory = (category) => {
  if (isAccessoryCategory(category)) return ['ONE SIZE'];
  if (isFootwearCategory(category)) return ['UK 7', 'UK 8', 'UK 9', 'UK 10'];
  return ['S', 'M', 'L'];
};

const getCompositionPlaceholder = (category) => {
  if (isAccessoryCategory(category)) {
    return 'Handcrafted Italian Acetate • Polarized UV400 Lenses';
  }
  if (isFootwearCategory(category)) {
    return 'Full-Grain Calfskin Upper • Natural Crepe Rubber Sole';
  }
  return '100% Belgian Linen / Virgin Wool. Dry clean recommended.';
};

const getPaymentBadgeClass = (status) => {
  const normalized = String(status || '').toUpperCase();
  if (normalized === 'PAID') {
    return 'border-[#2F4F3E]/35 bg-[#EEF4F0] text-[#1E3F2B]';
  }
  if (normalized === 'FAILED' || normalized === 'REFUNDED') {
    return 'border-[#BA1A1A]/35 bg-[#FCEAE8] text-[#8C1D18]';
  }
  if (normalized === 'CANCELLED') {
    return 'border-[#E5E0D8] bg-[#EFEEEB] text-[#666666]';
  }
  return 'border-[#C29B57]/45 bg-[#FAF3E3] text-[#7A5618]';
};

const EMPTY_PRODUCT_FORM = {
  title: '',
  department: 'Women',
  category: 'Outerwear',
  price: '',
  description: '',
  compositionAndCare: '',
  isFeatured: false,
  isNewInSpotlight: true,
  showColorSwatch: true,
  imageUrl: '',
  existingImages: [],
  colorVariants: [
    { colorName: 'Obsidian', colorHex: '#1A1A1A', images: [], pendingUrl: '' },
  ],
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
  const [editingDeliveryOrderId, setEditingDeliveryOrderId] = useState(null);
  const [deliveryDateDraft, setDeliveryDateDraft] = useState('');
  const [savingDeliveryId, setSavingDeliveryId] = useState('');
  const [updatingPaymentId, setUpdatingPaymentId] = useState('');
  const [toastNotice, setToastNotice] = useState(null);
  const [bellOpen, setBellOpen] = useState(false);
  const [lastSeenOrderTime, setLastSeenOrderTime] = useState(() =>
    readLastSeenOrderTime()
  );
  const [acknowledgedOrderIds, setAcknowledgedOrderIds] = useState(() =>
    readAcknowledgedOrderIds()
  );
  const [highlightedOrderId, setHighlightedOrderId] = useState('');
  const seenOrderIdsRef = useRef(new Set());
  const hasSeededOrdersRef = useRef(false);
  const bellDropdownRef = useRef(null);

  // Category Manager State
  const [categoryForm, setCategoryForm] = useState({
    parentDepartment: 'Women',
    name: '',
    description: '',
    group: 'Topwear',
    displayOrder: 0,
    imageUrl: '',
  });
  const [categoryFile, setCategoryFile] = useState(null);
  const [categoryFilePreview, setCategoryFilePreview] = useState('');
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const [categorySuccess, setCategorySuccess] = useState('');
  const [deletingCategoryId, setDeletingCategoryId] = useState('');

  // Edit Category Modal State
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editCategoryForm, setEditCategoryForm] = useState({
    parentDepartment: 'Women',
    name: '',
    description: '',
    group: 'Topwear',
    displayOrder: 0,
    imageUrl: '',
  });
  const [editCategoryFile, setEditCategoryFile] = useState(null);
  const [editCategoryPreview, setEditCategoryPreview] = useState('');
  const [savingCategoryEdit, setSavingCategoryEdit] = useState(false);
  const [categoryEditError, setCategoryEditError] = useState('');

  // Rename Home Display Group Modal State
  const [renameGroupModalOpen, setRenameGroupModalOpen] = useState(false);
  const [renameGroupForm, setRenameGroupForm] = useState({
    oldGroup: '',
    newGroup: '',
  });
  const [renamingGroup, setRenamingGroup] = useState(false);
  const [renameGroupError, setRenameGroupError] = useState('');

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
  const [uploadingColorIdx, setUploadingColorIdx] = useState(null);
  const [bulkVariantStock, setBulkVariantStock] = useState(5);
  const [togglingNewInId, setTogglingNewInId] = useState('');
  const [formError, setFormError] = useState('');

  // Hero Slides Manager State
  const [heroSlides, setHeroSlides] = useState([]);
  const [heroModalOpen, setHeroModalOpen] = useState(false);
  const [editingHeroId, setEditingHeroId] = useState(null);
  const [heroForm, setHeroForm] = useState({
    eyebrow: 'EXPLORE',
    title: '',
    subtitle: '',
    imageUrl: '',
    linkUrl: '/catalog',
    order: 1,
    isActive: true,
  });
  const [heroFile, setHeroFile] = useState(null);
  const [heroFilePreview, setHeroFilePreview] = useState('');
  const [savingHero, setSavingHero] = useState(false);
  const [heroError, setHeroError] = useState('');
  const [togglingHeroId, setTogglingHeroId] = useState('');
  const [deletingHeroId, setDeletingHeroId] = useState('');

  const playOrderChime = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const playTone = (freq, startOffset, duration) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.06, now + startOffset + 0.02);
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          now + startOffset + duration
        );
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration);
      };

      playTone(587.33, 0, 0.25);
      playTone(880, 0.14, 0.35);
      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 800);
    } catch {
      // Ignore Web Audio restrictions when autoplay audio is blocked
    }
  };

  const unreadOrders = useMemo(() => {
    const parsedLastSeen =
      lastSeenOrderTime === '0'
        ? 0
        : new Date(lastSeenOrderTime).getTime() || 0;

    return [...orders]
      .filter((o) => {
        if (!o?._id) return false;
        if (acknowledgedOrderIds.has(String(o._id))) return false;
        const createdMs = new Date(o.createdAt || 0).getTime();
        if (parsedLastSeen === 0) {
          return PENDING_ALERT_STATUSES.has(o.orderStatus);
        }
        return createdMs > parsedLastSeen;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      )
      .map((o) => ({
        _id: o._id,
        shortRef: `#ATL-${String(o._id).slice(-4).toUpperCase()}`,
        customerName:
          o.shippingAddress?.fullName || o.user?.name || 'Client',
        city: o.shippingAddress?.city || '',
        itemCount: (o.items || []).reduce(
          (sum, item) => sum + (Number(item.quantity) || 1),
          0
        ),
        totalAmount: o.totalAmount,
        paymentMethod: o.paymentMethod,
        orderStatus: o.orderStatus,
        createdAt: o.createdAt,
      }));
  }, [orders, lastSeenOrderTime, acknowledgedOrderIds]);

  const handleMarkOrderAsSeen = (orderId) => {
    const idStr = String(orderId);
    setAcknowledgedOrderIds((prev) => {
      const next = new Set(prev);
      next.add(idStr);
      try {
        localStorage.setItem(
          ACK_ORDER_IDS_KEY,
          JSON.stringify(Array.from(next).slice(-100))
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleMarkAllOrdersRead = () => {
    const nowIso = new Date().toISOString();
    setLastSeenOrderTime(nowIso);
    setAcknowledgedOrderIds(new Set());
    try {
      localStorage.setItem(LAST_SEEN_ORDER_TIME_KEY, nowIso);
      localStorage.removeItem(ACK_ORDER_IDS_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes, catRes, colRes, heroRes] = await Promise.all([
        api.get('/products'),
        api.get('/orders'),
        api.get('/categories'),
        api.get('/colors'),
        api.get('/hero-slides/admin'),
      ]);
      const fetchedOrders = ordRes.data.orders || [];
      setProducts(prodRes.data.products || []);
      setOrders(fetchedOrders);
      setCategories(catRes.data.categories || []);
      setPaletteColors(colRes.data.colors || []);
      setHeroSlides(heroRes.data.slides || []);

      if (!hasSeededOrdersRef.current) {
        seenOrderIdsRef.current = new Set(
          fetchedOrders.map((o) => String(o._id))
        );
        hasSeededOrdersRef.current = true;
      }
    } catch (err) {
      console.error('Failed to load studio console data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const pollOrders = async () => {
      try {
        const { data } = await api.get('/orders');
        const latestOrders = data.orders || [];
        setOrders(latestOrders);

        if (!hasSeededOrdersRef.current) {
          seenOrderIdsRef.current = new Set(
            latestOrders.map((o) => String(o._id))
          );
          hasSeededOrdersRef.current = true;
          return;
        }

        const newlyArrived = latestOrders.filter(
          (o) => !seenOrderIdsRef.current.has(String(o._id))
        );

        if (newlyArrived.length > 0) {
          newlyArrived.forEach((o) => seenOrderIdsRef.current.add(String(o._id)));

          const first = newlyArrived[0];
          const firstRef = `#ATL-${String(first._id).slice(-4).toUpperCase()}`;
          const noticeText =
            newlyArrived.length === 1
              ? `New Order ${firstRef} — ${formatINR(first.totalAmount)}`
              : `${newlyArrived.length} New Orders — Latest ${firstRef} (${formatINR(
                  first.totalAmount
                )})`;
          showToast(noticeText);
          playOrderChime();
        }
      } catch {
        // Silent background poll retry on next interval
      }
    };

    const intervalId = setInterval(pollOrders, 15000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (
        bellDropdownRef.current &&
        !bellDropdownRef.current.contains(e.target)
      ) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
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

  const availableCategoryGroups = useMemo(() => {
    const map = new Map();
    DEFAULT_CATEGORY_GROUPS.forEach((g) => {
      map.set(g.toLowerCase(), g);
    });
    categories.forEach((c) => {
      const grp = String(c.group || '').trim();
      if (grp && !map.has(grp.toLowerCase())) {
        map.set(grp.toLowerCase(), grp);
      }
    });
    return Array.from(map.values());
  }, [categories]);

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
      const formData = new FormData();
      formData.append('parentDepartment', categoryForm.parentDepartment);
      formData.append('name', categoryForm.name.trim());
      formData.append('description', categoryForm.description.trim());
      formData.append('group', categoryForm.group.trim() || 'Topwear');
      formData.append('displayOrder', String(Number(categoryForm.displayOrder) || 0));
      if (categoryFile) {
        formData.append('image', categoryFile);
      } else if (categoryForm.imageUrl.trim()) {
        formData.append('imageUrl', categoryForm.imageUrl.trim());
      }

      const { data } = await api.post('/categories', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCategoryForm((prev) => ({
        ...prev,
        name: '',
        description: '',
        imageUrl: '',
        displayOrder: 0,
      }));
      setCategoryFile(null);
      setCategoryFilePreview('');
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

  const openEditCategoryModal = (cat) => {
    setEditingCategoryId(cat._id);
    setEditCategoryForm({
      parentDepartment: cat.parentDepartment || 'Women',
      name: cat.name || '',
      description: cat.description || '',
      group: cat.group || 'Topwear',
      displayOrder: Number(cat.displayOrder ?? 0),
      imageUrl: cat.imageUrl || '',
    });
    setEditCategoryFile(null);
    setEditCategoryPreview('');
    setCategoryEditError('');
    setCategoryModalOpen(true);
  };

  const handleSaveCategoryEdit = async (e) => {
    e.preventDefault();
    setCategoryEditError('');
    if (!editCategoryForm.name.trim()) {
      setCategoryEditError('Category name is required.');
      return;
    }
    setSavingCategoryEdit(true);
    try {
      const formData = new FormData();
      formData.append('parentDepartment', editCategoryForm.parentDepartment);
      formData.append('name', editCategoryForm.name.trim());
      formData.append('description', editCategoryForm.description.trim());
      formData.append('group', editCategoryForm.group.trim() || 'Topwear');
      formData.append(
        'displayOrder',
        String(Number(editCategoryForm.displayOrder) || 0)
      );
      if (editCategoryFile) {
        formData.append('image', editCategoryFile);
      } else {
        formData.append('imageUrl', editCategoryForm.imageUrl.trim());
      }

      await api.put(`/categories/${editingCategoryId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCategoryModalOpen(false);
      setEditingCategoryId(null);
      setEditCategoryFile(null);
      setEditCategoryPreview('');
      setToastNotice({
        message: `Updated "${editCategoryForm.name.trim()}".`,
        tone: 'dark',
      });
      await fetchData();
    } catch (err) {
      setCategoryEditError(
        err.response?.data?.message || 'Unable to update category.'
      );
    } finally {
      setSavingCategoryEdit(false);
    }
  };

  const openRenameGroupModal = (groupName) => {
    setRenameGroupForm({
      oldGroup: groupName,
      newGroup: groupName,
    });
    setRenameGroupError('');
    setRenameGroupModalOpen(true);
  };

  const handleRenameCategoryGroup = async (e) => {
    e.preventDefault();
    setRenameGroupError('');
    const oldGroup = renameGroupForm.oldGroup.trim();
    const newGroup = renameGroupForm.newGroup.trim();
    if (!newGroup) {
      setRenameGroupError('New Home Display Group name is required.');
      return;
    }
    if (oldGroup === newGroup) {
      setRenameGroupModalOpen(false);
      return;
    }
    setRenamingGroup(true);
    try {
      const { data } = await api.put('/categories/rename-group', {
        oldGroup,
        newGroup,
      });
      setRenameGroupModalOpen(false);
      setToastNotice({
        message:
          data?.message || `Renamed "${oldGroup}" to "${newGroup}".`,
        tone: 'dark',
      });
      await fetchData();
    } catch (err) {
      setRenameGroupError(
        err.response?.data?.message || 'Unable to rename category group.'
      );
    } finally {
      setRenamingGroup(false);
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

  const showToast = (message, tone = 'success') => {
    setToastNotice({ message, tone });
    setTimeout(() => {
      setToastNotice((current) =>
        current?.message === message ? null : current
      );
    }, 3200);
  };

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, {
        orderStatus: nextStatus,
      });
      const updated = data.order;
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId
            ? {
                ...o,
                orderStatus: updated.orderStatus,
                paymentStatus: updated.paymentStatus,
                paidAt: updated.paidAt,
                refundId: updated.refundId,
                refundStatus: updated.refundStatus,
                refundedAt: updated.refundedAt,
              }
            : o
        )
      );
      if (
        updated.orderStatus === 'Cancelled' &&
        updated.paymentStatus === 'Refunded'
      ) {
        showToast(
          `Order cancelled & Razorpay refund initiated${
            updated.refundId ? ` (${updated.refundId})` : ''
          }.`
        );
      } else if (
        updated.orderStatus === 'Cancelled' &&
        updated.refundStatus === 'FAILED'
      ) {
        showToast(
          'Order cancelled & stock restored, but automated Razorpay refund failed.',
          'error'
        );
      } else if (
        updated.orderStatus === 'Delivered' &&
        String(updated.paymentMethod || '').toUpperCase() === 'COD' &&
        updated.paymentStatus === 'Paid'
      ) {
        showToast('Order marked Delivered — COD payment automatically marked PAID.');
      } else {
        showToast(`Order status updated to ${updated.orderStatus.toUpperCase()}.`);
      }
    } catch (err) {
      console.error('Failed to update order status:', err);
      showToast(
        err.response?.data?.message || 'Unable to update order status.',
        'error'
      );
    }
  };

  const handlePaymentStatusChange = async (orderId, nextPaymentStatus) => {
    setUpdatingPaymentId(orderId);
    try {
      const { data } = await api.put(`/orders/${orderId}/payment-status`, {
        paymentStatus: nextPaymentStatus,
      });
      const updated = data.order;
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId
            ? {
                ...o,
                paymentStatus: updated.paymentStatus,
                paidAt: updated.paidAt,
              }
            : o
        )
      );
      showToast(
        `Payment status updated to ${String(updated.paymentStatus).toUpperCase()}.`
      );
    } catch (err) {
      console.error('Failed to update payment status:', err);
      showToast(
        err.response?.data?.message || 'Unable to update payment status.',
        'error'
      );
    } finally {
      setUpdatingPaymentId('');
    }
  };

  const handleSaveDeliveryDate = async (orderId) => {
    setSavingDeliveryId(orderId);
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, {
        estimatedDeliveryDate: deliveryDateDraft.trim(),
      });
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId
            ? {
                ...o,
                estimatedDeliveryDate: data.order.estimatedDeliveryDate,
              }
            : o
        )
      );
      setEditingDeliveryOrderId(null);
      setDeliveryDateDraft('');
    } catch (err) {
      console.error('Failed to update estimated delivery date:', err);
    } finally {
      setSavingDeliveryId('');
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
    const defaultSizes = getDefaultSizesForCategory(firstCat);
    const isAcc = isAccessoryCategory(firstCat);
    const initialSwatchName = isAcc ? 'Standard' : defaultColor.name;
    setEditingProductId(null);
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      department: defaultDept,
      category: firstCat,
      showColorSwatch: !isAcc,
      colorVariants: [
        {
          colorName: initialSwatchName,
          colorHex: defaultColor.hex,
          images: [],
          pendingUrl: '',
        },
      ],
      variants: defaultSizes.map((size) => ({
        color: initialSwatchName,
        colorHex: defaultColor.hex,
        size,
        stock: 5,
      })),
    });
    setSelectedFiles([]);
    setUploadingColorIdx(null);
    setBulkVariantStock(5);
    setFormError('');
    setProductModalOpen(true);
  };

  const openEditModal = (product) => {
    const dept = ['Men', 'Women'].includes(product.department)
      ? product.department
      : 'Women';
    const defaultColor = paletteColors[0] || { name: 'Obsidian', hex: '#1A1A1A' };
    const legacyImgList = (product.images || [])
      .map((im) => im?.url)
      .filter(Boolean);
    if (legacyImgList.length === 0 && product.image) {
      legacyImgList.push(product.image);
    }

    const seenColors = new Map();
    if (Array.isArray(product.colorVariants)) {
      product.colorVariants.forEach((cv) => {
        const cn = String(cv.colorName || '').trim();
        if (cn && !seenColors.has(cn.toLowerCase())) {
          seenColors.set(cn.toLowerCase(), {
            colorName: cn,
            colorHex: cv.colorHex || '#1A1A1A',
            images: Array.isArray(cv.images) ? [...cv.images] : [],
            pendingUrl: '',
          });
        }
      });
    }
    (product.variants || []).forEach((v) => {
      const cn = String(v.color || '').trim();
      if (cn && !seenColors.has(cn.toLowerCase())) {
        seenColors.set(cn.toLowerCase(), {
          colorName: cn,
          colorHex: v.colorHex || '#1A1A1A',
          images: seenColors.size === 0 ? [...legacyImgList] : [],
          pendingUrl: '',
        });
      }
    });
    let initialColorVariants = Array.from(seenColors.values());
    if (initialColorVariants.length === 0) {
      initialColorVariants = [
        {
          colorName: defaultColor.name,
          colorHex: defaultColor.hex,
          images: [...legacyImgList],
          pendingUrl: '',
        },
      ];
    }

    const isSingleGeneric =
      initialColorVariants.length <= 1 &&
      ['standard', 'default', ''].includes(
        String(initialColorVariants[0]?.colorName || '').trim().toLowerCase()
      );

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
      isNewInSpotlight:
        product.isNewInSpotlight === undefined
          ? true
          : Boolean(product.isNewInSpotlight),
      showColorSwatch:
        product.showColorSwatch === undefined
          ? !isSingleGeneric
          : Boolean(product.showColorSwatch),
      imageUrl: product.images?.[0]?.url || product.image || '',
      existingImages: product.images || [],
      colorVariants: initialColorVariants,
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
    setUploadingColorIdx(null);
    setBulkVariantStock(5);
    setFormError('');
    setProductModalOpen(true);
  };

  const handleExpandAllSizesForRow = (rowIdx) => {
    setProductForm((prev) => {
      const targetRow = prev.variants?.[rowIdx];
      if (!targetRow) return prev;

      const fallbackColor =
        prev.colorVariants?.[0]?.colorName || paletteColors[0]?.name || 'Obsidian';
      const fallbackHex =
        prev.colorVariants?.[0]?.colorHex || paletteColors[0]?.hex || '#1A1A1A';

      const colorName = String(targetRow.color || fallbackColor).trim();
      const colorHex = targetRow.colorHex || fallbackHex;
      const colorLower = colorName.toLowerCase();

      const rawStock = targetRow.stock;
      const resolvedStock =
        rawStock === '' ||
        rawStock === null ||
        rawStock === undefined ||
        Number.isNaN(Number(rawStock))
          ? 5
          : Math.max(0, Number(rawStock));

      const existingSizesOtherRows = new Set(
        (prev.variants || [])
          .filter(
            (other, oIdx) =>
              oIdx !== rowIdx &&
              String(other.color || '').trim().toLowerCase() === colorLower
          )
          .map((other) => other.size)
      );

      const expandedRows = ALL_SIZES.filter(
        (sizeOption) => !existingSizesOtherRows.has(sizeOption)
      ).map((sizeOption) => ({
        color: colorName,
        colorHex,
        size: sizeOption,
        stock: resolvedStock,
      }));

      return {
        ...prev,
        variants: [
          ...prev.variants.slice(0, rowIdx),
          ...expandedRows,
          ...prev.variants.slice(rowIdx + 1),
        ],
      };
    });
  };

  const handleAddAllSizesForAllColors = () => {
    const resolvedBulkStock =
      bulkVariantStock === '' ||
      bulkVariantStock === null ||
      bulkVariantStock === undefined ||
      Number.isNaN(Number(bulkVariantStock))
        ? 5
        : Math.max(0, Number(bulkVariantStock));

    setProductForm((prev) => {
      const colorMap = new Map();

      (prev.colorVariants || []).forEach((cv) => {
        const cn = String(cv.colorName || '').trim();
        if (cn && !colorMap.has(cn.toLowerCase())) {
          colorMap.set(cn.toLowerCase(), {
            colorName: cn,
            colorHex: cv.colorHex || '#1A1A1A',
          });
        }
      });

      if (colorMap.size === 0) {
        (prev.variants || []).forEach((v) => {
          const cn = String(v.color || '').trim();
          if (cn && !colorMap.has(cn.toLowerCase())) {
            colorMap.set(cn.toLowerCase(), {
              colorName: cn,
              colorHex: v.colorHex || '#1A1A1A',
            });
          }
        });
      }

      if (colorMap.size === 0) {
        const defaultCol = paletteColors[0] || {
          name: 'Obsidian',
          hex: '#1A1A1A',
        };
        colorMap.set(defaultCol.name.toLowerCase(), {
          colorName: defaultCol.name,
          colorHex: defaultCol.hex,
        });
      }

      const existingKeys = new Set(
        (prev.variants || []).map(
          (v) =>
            `${String(v.color || '').trim().toLowerCase()}::${String(v.size || '').trim()}`
        )
      );

      const generated = [];
      colorMap.forEach(({ colorName, colorHex }) => {
        ALL_SIZES.forEach((sizeOption) => {
          const key = `${colorName.toLowerCase()}::${sizeOption}`;
          if (!existingKeys.has(key)) {
            existingKeys.add(key);
            generated.push({
              color: colorName,
              colorHex,
              size: sizeOption,
              stock: resolvedBulkStock,
            });
          }
        });
      });

      if (generated.length === 0) return prev;

      return {
        ...prev,
        variants: [...(prev.variants || []), ...generated],
      };
    });
  };

  const resolveBulkStockValue = () =>
    bulkVariantStock === '' ||
    bulkVariantStock === null ||
    bulkVariantStock === undefined ||
    Number.isNaN(Number(bulkVariantStock))
      ? 5
      : Math.max(0, Number(bulkVariantStock));

  const buildVariantsForSizes = (prevForm, targetSizes, defaultStock) => {
    const colorMap = new Map();

    (prevForm.colorVariants || []).forEach((cv) => {
      const cn = String(cv.colorName || '').trim();
      if (cn && !colorMap.has(cn.toLowerCase())) {
        colorMap.set(cn.toLowerCase(), {
          colorName: cn,
          colorHex: cv.colorHex || '#1A1A1A',
        });
      }
    });

    if (colorMap.size === 0) {
      (prevForm.variants || []).forEach((v) => {
        const cn = String(v.color || '').trim();
        if (cn && !colorMap.has(cn.toLowerCase())) {
          colorMap.set(cn.toLowerCase(), {
            colorName: cn,
            colorHex: v.colorHex || '#1A1A1A',
          });
        }
      });
    }

    if (colorMap.size === 0) {
      const defaultCol = paletteColors[0] || {
        name: 'Obsidian',
        hex: '#1A1A1A',
      };
      colorMap.set(defaultCol.name.toLowerCase(), {
        colorName: defaultCol.name,
        colorHex: defaultCol.hex,
      });
    }

    const existingStockMap = new Map();
    (prevForm.variants || []).forEach((v) => {
      const key = `${String(v.color || '').trim().toLowerCase()}::${String(
        v.size || ''
      )
        .trim()
        .toUpperCase()}`;
      existingStockMap.set(key, Number(v.stock));
    });

    const nextVariants = [];
    colorMap.forEach(({ colorName, colorHex }) => {
      targetSizes.forEach((sizeOption) => {
        const cleanSize = String(sizeOption).trim().toUpperCase();
        const key = `${colorName.toLowerCase()}::${cleanSize}`;
        const prevStock = existingStockMap.get(key);
        nextVariants.push({
          color: colorName,
          colorHex,
          size: cleanSize,
          stock:
            prevStock !== undefined && !Number.isNaN(prevStock)
              ? prevStock
              : defaultStock,
        });
      });
    });

    return nextVariants;
  };

  const handleApplySizePreset = (presetSizes) => {
    const resolvedBulkStock = resolveBulkStockValue();
    setProductForm((prev) => ({
      ...prev,
      variants: buildVariantsForSizes(prev, presetSizes, resolvedBulkStock),
    }));
  };

  const applyCategoryChange = (nextDept, nextCategory) => {
    const resolvedBulkStock = resolveBulkStockValue();
    setProductForm((prev) => {
      const updated = {
        ...prev,
        ...(nextDept !== undefined ? { department: nextDept } : {}),
        category: nextCategory,
      };

      if (editingProductId) {
        return updated;
      }

      const isSingleGallery = (prev.colorVariants || []).length <= 1;
      updated.showColorSwatch = !(
        isAccessoryCategory(nextCategory) && isSingleGallery
      );

      const targetSizes = getDefaultSizesForCategory(nextCategory);
      const isAccOrShoe =
        isAccessoryCategory(nextCategory) || isFootwearCategory(nextCategory);
      const hadNonApparelSizes = (prev.variants || []).some((v) => {
        const sz = String(v.size || '').trim().toUpperCase();
        return sz === 'ONE SIZE' || sz.startsWith('UK ') || /^\d{2}$/.test(sz);
      });

      if (isAccOrShoe || hadNonApparelSizes) {
        updated.variants = buildVariantsForSizes(
          prev,
          targetSizes,
          resolvedBulkStock
        );
      }

      return updated;
    });
  };

  const handleUploadColorFiles = async (colorIdx, fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setFormError('');
    setUploadingColorIdx(colorIdx);
    try {
      const uploadData = new FormData();
      files.forEach((file) => uploadData.append('images', file));
      const { data } = await api.post('/products/upload', uploadData);
      const newUrls = data.urls || [];
      setProductForm((prev) => {
        const next = [...prev.colorVariants];
        if (!next[colorIdx]) return prev;
        const merged = Array.from(
          new Set([...(next[colorIdx].images || []), ...newUrls])
        );
        next[colorIdx] = { ...next[colorIdx], images: merged };
        return { ...prev, colorVariants: next };
      });
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          'Cloudinary upload failed for selected images. You can also paste image URLs directly.'
      );
    } finally {
      setUploadingColorIdx(null);
    }
  };

  const handleAddColorUrl = (colorIdx) => {
    setProductForm((prev) => {
      const next = [...prev.colorVariants];
      const target = next[colorIdx];
      const cleanUrl = String(target?.pendingUrl || '').trim();
      if (!target || !cleanUrl) return prev;
      const merged = Array.from(new Set([...(target.images || []), cleanUrl]));
      next[colorIdx] = { ...target, images: merged, pendingUrl: '' };
      return { ...prev, colorVariants: next };
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    if (uploadingColorIdx !== null) {
      setFormError('Please wait for image upload to finish before saving.');
      return;
    }
    if (!productForm.department || !productForm.category) {
      setFormError('Please select both a Department and Category.');
      return;
    }

    const allowGenericColor = !productForm.showColorSwatch;
    const cleanedColorVariants = (productForm.colorVariants || [])
      .map((cv) => {
        const extraPending = String(cv.pendingUrl || '').trim();
        const combinedImgs = Array.from(
          new Set([
            ...(cv.images || []),
            ...(extraPending ? [extraPending] : []),
          ].filter(Boolean))
        );
        const rawName = String(cv.colorName || '').trim();
        const resolvedName =
          rawName || (allowGenericColor ? 'Standard' : '');
        return {
          colorName: resolvedName,
          colorHex: String(cv.colorHex || '#1A1A1A').trim() || '#1A1A1A',
          images: combinedImgs,
        };
      })
      .filter((cv) => cv.colorName && cv.images.length > 0);

    // Ensure every color variant with images has at least one size/stock row so it is selectable on storefront
    const fallbackColor = cleanedColorVariants[0]?.colorName || 'Standard';
    const syncedVariants = (productForm.variants || []).map((v) => ({
      ...v,
      color:
        String(v.color || '').trim() ||
        (allowGenericColor ? fallbackColor : ''),
    }));
    const variantColorSet = new Set(
      syncedVariants.map((v) => String(v.color || '').trim().toLowerCase())
    );
    cleanedColorVariants.forEach((cv) => {
      if (!variantColorSet.has(cv.colorName.toLowerCase())) {
        syncedVariants.push({
          color: cv.colorName,
          colorHex: cv.colorHex,
          size: syncedVariants[0]?.size || 'M',
          stock: 5,
        });
        variantColorSet.add(cv.colorName.toLowerCase());
      }
    });

    if (!syncedVariants.length) {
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
      formData.append(
        'isNewInSpotlight',
        String(Boolean(productForm.isNewInSpotlight))
      );
      formData.append(
        'showColorSwatch',
        String(Boolean(productForm.showColorSwatch))
      );
      formData.append('variants', JSON.stringify(syncedVariants));
      formData.append('colorVariants', JSON.stringify(cleanedColorVariants));

      const trimmedUrl = productForm.imageUrl.trim();
      const colorDerivedImages = cleanedColorVariants.flatMap((cv) =>
        cv.images.map((url) => ({ url, public_id: '' }))
      );

      if (colorDerivedImages.length > 0) {
        const extraUrl =
          trimmedUrl && !colorDerivedImages.some((i) => i.url === trimmedUrl)
            ? [{ url: trimmedUrl, public_id: '' }]
            : [];
        formData.append(
          'images',
          JSON.stringify([...colorDerivedImages, ...extraUrl])
        );
      } else if (editingProductId) {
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

  const handleToggleNewInSpotlight = async (prod) => {
    const nextValue = !Boolean(prod.isNewInSpotlight);
    setTogglingNewInId(prod._id);
    try {
      const { data } = await api.put(`/products/${prod._id}`, {
        isNewInSpotlight: nextValue,
      });
      const updatedProd = data?.product;
      setProducts((prev) =>
        prev.map((p) =>
          p._id === prod._id
            ? updatedProd || { ...p, isNewInSpotlight: nextValue }
            : p
        )
      );
      showToast(
        nextValue
          ? `"${prod.title}" added to NEW IN Spotlight.`
          : `"${prod.title}" removed from NEW IN Spotlight.`
      );
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Unable to update NEW IN Spotlight status.',
        'error'
      );
    } finally {
      setTogglingNewInId('');
    }
  };

  const heroLinkPresets = useMemo(() => {
    const base = [
      { label: 'All Catalog (/catalog)', value: '/catalog' },
      { label: 'Men Department (/catalog?gender=Men)', value: '/catalog?gender=Men' },
      { label: 'Women Department (/catalog?gender=Women)', value: '/catalog?gender=Women' },
      { label: 'Newest Arrivals (/catalog?sort=newest)', value: '/catalog?sort=newest' },
    ];
    const catLinks = categories.map((c) => ({
      label: `${c.parentDepartment} — ${c.name}`,
      value: `/catalog?gender=${c.parentDepartment}&category=${encodeURIComponent(
        c.name
      )}`,
    }));
    return [...base, ...catLinks];
  }, [categories]);

  const openCreateHeroModal = () => {
    const nextOrder =
      heroSlides.length > 0
        ? Math.max(...heroSlides.map((s) => Number(s.order) || 0)) + 1
        : 1;
    setEditingHeroId(null);
    setHeroForm({
      eyebrow: 'EXPLORE',
      title: '',
      subtitle: '',
      imageUrl: '',
      linkUrl: '/catalog',
      order: nextOrder,
      isActive: true,
    });
    setHeroFile(null);
    setHeroFilePreview('');
    setHeroError('');
    setHeroModalOpen(true);
  };

  const openEditHeroModal = (slide) => {
    setEditingHeroId(slide._id);
    setHeroForm({
      eyebrow: slide.eyebrow || 'EXPLORE',
      title: slide.title || '',
      subtitle: slide.subtitle || '',
      imageUrl: slide.imageUrl || '',
      linkUrl: slide.linkUrl || '/catalog',
      order: slide.order ?? 0,
      isActive: slide.isActive !== false,
    });
    setHeroFile(null);
    setHeroFilePreview('');
    setHeroError('');
    setHeroModalOpen(true);
  };

  const handleSaveHeroSlide = async (e) => {
    e.preventDefault();
    setHeroError('');
    if (!heroForm.title.trim()) {
      setHeroError('Headline title is required.');
      return;
    }
    if (!heroFile && !heroForm.imageUrl.trim()) {
      setHeroError('Please upload a banner image or provide an image URL.');
      return;
    }

    setSavingHero(true);
    try {
      const formData = new FormData();
      formData.append('eyebrow', heroForm.eyebrow.trim() || 'EXPLORE');
      formData.append('title', heroForm.title.trim());
      formData.append('subtitle', heroForm.subtitle.trim());
      formData.append('linkUrl', heroForm.linkUrl.trim() || '/catalog');
      formData.append('order', String(Number(heroForm.order) || 0));
      formData.append('isActive', String(Boolean(heroForm.isActive)));
      if (heroFile) {
        formData.append('image', heroFile);
      } else {
        formData.append('imageUrl', heroForm.imageUrl.trim());
      }

      if (editingHeroId) {
        const { data } = await api.put(`/hero-slides/${editingHeroId}`, formData);
        setHeroSlides((prev) =>
          prev
            .map((s) => (s._id === editingHeroId ? data.slide : s))
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        );
        showToast(`Updated hero slide "${data.slide.title}".`);
      } else {
        const { data } = await api.post('/hero-slides', formData);
        setHeroSlides((prev) =>
          [...prev, data.slide].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        );
        showToast(`Added hero slide "${data.slide.title}".`);
      }
      setHeroModalOpen(false);
    } catch (err) {
      setHeroError(
        err.response?.data?.message || 'Unable to save hero slide.'
      );
    } finally {
      setSavingHero(false);
    }
  };

  const handleToggleHeroActive = async (slide) => {
    setTogglingHeroId(slide._id);
    try {
      const { data } = await api.put(`/hero-slides/${slide._id}`, {
        isActive: !slide.isActive,
      });
      setHeroSlides((prev) =>
        prev.map((s) => (s._id === slide._id ? data.slide : s))
      );
      showToast(
        `"${data.slide.title}" is now ${
          data.slide.isActive ? 'active on storefront' : 'hidden'
        }.`
      );
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Unable to update slide visibility.',
        'error'
      );
    } finally {
      setTogglingHeroId('');
    }
  };

  const handleDeleteHeroSlide = async (slide) => {
    if (!window.confirm(`Delete hero slide "${slide.title}"?`)) {
      return;
    }
    setDeletingHeroId(slide._id);
    try {
      await api.delete(`/hero-slides/${slide._id}`);
      setHeroSlides((prev) => prev.filter((s) => s._id !== slide._id));
      showToast(`Deleted hero slide "${slide.title}".`);
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Unable to delete hero slide.',
        'error'
      );
    } finally {
      setDeletingHeroId('');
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
                { id: 'hero', label: 'Hero Slides', icon: ImageIcon },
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
            {/* Live & Offline Unread Order Notification Bell */}
            <div className="relative" ref={bellDropdownRef}>
              <button
                type="button"
                aria-label="Order Notifications"
                onClick={() => setBellOpen((prev) => !prev)}
                className="relative w-11 h-11 border border-[#E5E0D8] bg-[#FFFFFF] hover:border-[#1A1A1A] text-[#1A1A1A] flex items-center justify-center transition-colors"
              >
                <Bell className="w-4 h-4" strokeWidth={1.35} />
                {unreadOrders.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 bg-[#1A1A1A] text-[#FAF9F6] font-caption text-[10px] tabular-nums flex items-center justify-center">
                    {unreadOrders.length > 99 ? '99+' : unreadOrders.length}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-80 sm:w-96 bg-[#FFFFFF] border border-[#1A1A1A] shadow-sm z-40">
                  <div className="px-4 py-3 border-b border-[#E5E0D8] flex items-center justify-between bg-[#FAF9F6]">
                    <span className="font-caption uppercase tracking-[0.16em] text-[#1A1A1A]">
                      New Order Alerts ({unreadOrders.length})
                    </span>
                    {unreadOrders.length > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllOrdersRead}
                        className="font-caption uppercase tracking-[0.12em] text-[#666666] hover:text-[#1A1A1A] underline"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  {unreadOrders.length === 0 ? (
                    <div className="px-5 py-8 text-center">
                      <p className="font-body-md text-[#666666] text-xs">
                        All orders reviewed. Live monitoring active (15s
                        interval).
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E5E0D8] max-h-80 overflow-y-auto">
                      {unreadOrders.map((alert) => (
                        <button
                          key={alert._id}
                          type="button"
                          onClick={() => {
                            handleMarkOrderAsSeen(alert._id);
                            setHighlightedOrderId(String(alert._id));
                            setActiveTab('orders');
                            setOrderFilter('All');
                            setSearchQuery(
                              String(alert._id).slice(-4).toUpperCase()
                            );
                            setBellOpen(false);
                          }}
                          className="w-full text-left px-4 py-3 bg-[#FAF9F6]/70 hover:bg-[#FAF9F6] transition-colors flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#1A1A1A] shrink-0" />
                              <span className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A] font-medium">
                                {alert.shortRef}
                              </span>
                              <span className="font-caption uppercase tracking-[0.1em] text-[#666666]">
                                {alert.itemCount}{' '}
                                {alert.itemCount === 1 ? 'item' : 'items'}
                              </span>
                            </div>
                            <p className="font-body-md text-xs text-[#444748] truncate mt-0.5">
                              {alert.customerName}
                              {alert.city ? ` • ${alert.city}` : ''}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-body-md text-xs font-medium text-[#1A1A1A] tabular-nums block">
                              {formatINR(alert.totalAmount)}
                            </span>
                            <span className="font-caption text-[10px] text-[#666666]">
                              {formatRelativeTime(alert.createdAt)}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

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
                    <th className="py-3.5 px-4">NEW IN</th>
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
                      <td className="py-4 px-4">
                        <button
                          type="button"
                          disabled={togglingNewInId === prod._id}
                          onClick={() => handleToggleNewInSpotlight(prod)}
                          title={
                            prod.isNewInSpotlight
                              ? 'Remove from NEW IN Spotlight'
                              : 'Restore to NEW IN Spotlight'
                          }
                          className={`rounded-full px-3 py-1 font-caption uppercase tracking-[0.14em] text-[10px] border transition-colors whitespace-nowrap disabled:opacity-50 ${
                            prod.isNewInSpotlight
                              ? 'border-[#1A1A1A] bg-[#1A1A1A] text-[#FAF9F6] hover:bg-[#333333]'
                              : 'border-[#E5E0D8] bg-[#FFFFFF] text-[#1A1A1A] hover:border-[#1A1A1A]'
                          }`}
                        >
                          {togglingNewInId === prod._id
                            ? '...'
                            : prod.isNewInSpotlight
                            ? 'NEW IN ✓'
                            : '+ NEW IN'}
                        </button>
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
                className="space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-2">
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

                  <div className="md:col-span-3">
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
                      Home Display Group
                    </label>
                    <input
                      type="text"
                      list="home-display-groups"
                      value={categoryForm.group}
                      onChange={(e) =>
                        setCategoryForm({ ...categoryForm, group: e.target.value })
                      }
                      placeholder="Select or type custom group"
                      className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                    />
                    <datalist id="home-display-groups">
                      {availableCategoryGroups.map((grp) => (
                        <option key={grp} value={grp} />
                      ))}
                    </datalist>
                  </div>

                  <div className="md:col-span-2">
                    <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={categoryForm.displayOrder}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          displayOrder: e.target.value,
                        })
                      }
                      className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none tabular-nums"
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
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-[#FAF9F6] border border-[#E5E0D8] p-4">
                  <div className="md:col-span-4">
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
                      className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-body-md text-xs focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1.5">
                      Cover Image (Cloudinary)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setCategoryFile(f);
                        setCategoryFilePreview(f ? URL.createObjectURL(f) : '');
                      }}
                      className="w-full text-xs text-[#666666]"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                      Or Cover Image URL
                    </label>
                    <input
                      type="url"
                      value={categoryForm.imageUrl}
                      onChange={(e) => {
                        setCategoryFile(null);
                        setCategoryFilePreview('');
                        setCategoryForm({ ...categoryForm, imageUrl: e.target.value });
                      }}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-body-md text-xs focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-1 flex justify-end">
                    {(categoryFilePreview || categoryForm.imageUrl) && (
                      <div className="w-10 aspect-[4/5] bg-[#EAE6DF] border border-[#E5E0D8] overflow-hidden shrink-0">
                        <img
                          src={categoryFilePreview || categoryForm.imageUrl}
                          alt="Cover preview"
                          onError={handleImageError}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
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
                            <div className="flex items-center gap-4 min-w-0">
                              <div className="w-11 aspect-[4/5] bg-[#EAE6DF] border border-[#E5E0D8] overflow-hidden shrink-0">
                                <img
                                  src={cat.imageUrl || PLACEHOLDER_IMAGE_URL}
                                  alt={cat.name}
                                  onError={handleImageError}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-body-md font-medium text-[#1A1A1A]">
                                    {cat.name}
                                  </span>
                                  <span className="font-caption uppercase tracking-[0.12em] px-2 py-0.5 border border-[#E5E0D8] bg-[#FAF9F6] text-[#666666] tabular-nums">
                                    {cat.productCount || 0}{' '}
                                    {cat.productCount === 1 ? 'Piece' : 'Pieces'}
                                  </span>
                                  {cat.group && (
                                    <span className="inline-flex items-center gap-1.5 font-caption uppercase tracking-[0.1em] px-2 py-0.5 border border-[#E5E0D8] bg-[#FFFFFF] text-[#1A1A1A]">
                                      <span>{cat.group}</span>
                                      <button
                                        type="button"
                                        onClick={() => openRenameGroupModal(cat.group)}
                                        title={`Rename "${cat.group}" group across all categories`}
                                        className="text-[#666666] hover:text-[#1A1A1A] underline text-[9px] tracking-[0.08em]"
                                      >
                                        Rename
                                      </button>
                                    </span>
                                  )}
                                  <span className="font-caption uppercase tracking-[0.1em] text-[#666666] tabular-nums">
                                    #{cat.displayOrder ?? 0}
                                  </span>
                                </div>
                                {cat.description && (
                                  <p className="font-caption text-[#666666] mt-1 truncate">
                                    {cat.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditCategoryModal(cat)}
                                title={`Edit ${cat.name}`}
                                className="p-1.5 text-[#666666] hover:text-[#1A1A1A] transition-colors"
                              >
                                <Edit3 className="w-4 h-4" strokeWidth={1.35} />
                              </button>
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

        {/* HERO SLIDES MANAGER TAB */}
        {activeTab === 'hero' && (
          <section className="my-8 bg-[#FFFFFF] border border-[#E5E0D8]">
            <div className="p-6 border-b border-[#E5E0D8] flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                  Editorial Banner Showcase
                </span>
                <h2 className="font-headline-sm text-[#1A1A1A]">
                  Homepage Hero Slides ({heroSlides.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={openCreateHeroModal}
                className="bg-[#1A1A1A] text-white font-caption uppercase tracking-[0.16em] px-4 py-2.5 hover:bg-[#333333] transition-colors"
              >
                + Add Slide
              </button>
            </div>

            {heroSlides.length === 0 ? (
              <div className="p-12 text-center font-body-md text-[#666666]">
                No hero slides configured yet. Click &ldquo;+ Add Slide&rdquo; to
                create an editorial banner.
              </div>
            ) : (
              <div className="divide-y divide-[#E5E0D8]">
                {heroSlides.map((slide) => (
                  <div
                    key={slide._id}
                    className="p-6 flex flex-col md:flex-row md:items-center gap-6 hover:bg-[#FAF9F6]/70 transition-colors"
                  >
                    <div className="relative w-full md:w-64 aspect-[21/9] bg-[#EAE6DF] border border-[#E5E0D8] overflow-hidden shrink-0">
                      <img
                        src={slide.imageUrl}
                        alt={slide.title}
                        onError={handleImageError}
                        className="w-full h-full object-cover object-center"
                      />
                      <span className="absolute top-2 left-2 bg-[#1A1A1A] text-[#FAF9F6] px-2 py-0.5 font-caption text-[10px] uppercase tracking-[0.14em] tabular-nums">
                        Order #{slide.order ?? 0}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-caption uppercase tracking-[0.18em] text-[#666666]">
                          {slide.eyebrow || 'EXPLORE'}
                        </span>
                        <span
                          className={`px-2 py-0.5 border font-caption uppercase tracking-[0.12em] text-[10px] ${
                            slide.isActive
                              ? 'border-[#2F4F3E]/35 bg-[#EEF4F0] text-[#1E3F2B]'
                              : 'border-[#E5E0D8] bg-[#EFEEEB] text-[#666666]'
                          }`}
                        >
                          {slide.isActive ? 'Active' : 'Hidden'}
                        </span>
                      </div>
                      <h3 className="font-headline-sm text-[#1A1A1A] uppercase tracking-tight">
                        {slide.title}
                      </h3>
                      {slide.subtitle && (
                        <p className="font-caption uppercase tracking-[0.14em] text-[#444748]">
                          {slide.subtitle}
                        </p>
                      )}
                      <p className="font-caption text-[#666666] truncate">
                        Target: <span className="text-[#1A1A1A]">{slide.linkUrl}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        disabled={togglingHeroId === slide._id}
                        onClick={() => handleToggleHeroActive(slide)}
                        className="px-3 py-1.5 border border-[#E5E0D8] hover:border-[#1A1A1A] bg-[#FAF9F6] font-caption uppercase tracking-[0.14em] text-[#1A1A1A] transition-colors disabled:opacity-50"
                      >
                        {slide.isActive ? 'Hide' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditHeroModal(slide)}
                        className="px-3 py-1.5 border border-[#1A1A1A] bg-[#FFFFFF] hover:bg-[#1A1A1A] hover:text-white font-caption uppercase tracking-[0.14em] text-[#1A1A1A] transition-colors inline-flex items-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" strokeWidth={1.35} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingHeroId === slide._id}
                        onClick={() => handleDeleteHeroSlide(slide)}
                        className="p-2 text-[#666666] hover:text-[#BA1A1A] transition-colors disabled:opacity-50"
                        title={`Delete ${slide.title}`}
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.35} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
                      <th className="py-3.5 px-4">Est. Delivery</th>
                      <th className="py-3.5 px-4">Amount</th>
                      <th className="py-3.5 px-4">Payment</th>
                      <th className="py-3.5 px-6">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E0D8] font-body-md">
                    {filteredOrders.map((order) => (
                      <tr
                        key={order._id}
                        className={`hover:bg-[#FAF9F6] transition-colors ${
                          highlightedOrderId === String(order._id)
                            ? 'bg-[#FAF9F6] border-l-2 border-l-[#1A1A1A]'
                            : ''
                        }`}
                      >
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
                          {order.paidAt && order.paymentStatus === 'Paid' && (
                            <span className="block uppercase text-[10px] text-[#666666] mt-0.5">
                              Paid {new Date(order.paidAt).toLocaleDateString('en-IN')}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          {editingDeliveryOrderId === order._id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={deliveryDateDraft}
                                onChange={(e) => setDeliveryDateDraft(e.target.value)}
                                placeholder="e.g. Tue, 1 Dec 2026"
                                className="w-36 border border-[#E5E0D8] focus:border-[#1A1A1A] bg-[#FFFFFF] px-2 py-1 text-xs focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={savingDeliveryId === order._id}
                                onClick={() => handleSaveDeliveryDate(order._id)}
                                className="border border-[#1A1A1A] bg-[#1A1A1A] text-[#FAF9F6] px-2 py-1 font-caption uppercase tracking-[0.12em] disabled:opacity-50"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDeliveryOrderId(null);
                                  setDeliveryDateDraft('');
                                }}
                                className="text-[#666666] hover:text-[#1A1A1A] p-1"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div>
                                <p className="font-body-md text-xs text-[#1A1A1A]">
                                  {order.estimatedDeliveryDate || 'Not set'}
                                </p>
                                {order.deliveryWindow && (
                                  <span className="font-caption text-[#666666] block">
                                    {order.deliveryWindow}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                title="Edit Estimated Delivery Date"
                                onClick={() => {
                                  setEditingDeliveryOrderId(order._id);
                                  setDeliveryDateDraft(order.estimatedDeliveryDate || '');
                                }}
                                className="text-[#666666] hover:text-[#1A1A1A] p-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" strokeWidth={1.35} />
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 tabular-nums font-medium">
                          {formatINR(order.totalAmount)}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex flex-col items-start gap-1.5">
                            <span className="font-caption uppercase tracking-[0.14em] text-[#666666] text-[10px]">
                              {String(order.paymentMethod || 'COD').toUpperCase()}
                            </span>
                            <select
                              aria-label={`Payment status for order ${order._id}`}
                              title={
                                order.refundId
                                  ? `Refund ID: ${order.refundId}`
                                  : undefined
                              }
                              disabled={updatingPaymentId === order._id}
                              value={order.paymentStatus || 'Pending'}
                              onChange={(e) =>
                                handlePaymentStatusChange(order._id, e.target.value)
                              }
                              className={`border px-2.5 py-1 font-caption uppercase tracking-[0.12em] focus:outline-none disabled:opacity-50 transition-colors ${getPaymentBadgeClass(
                                order.paymentStatus
                              )}`}
                            >
                              {PAYMENT_STATUSES.map((ps) => (
                                <option
                                  key={ps}
                                  value={ps}
                                  className="bg-[#FFFFFF] text-[#1A1A1A]"
                                >
                                  {ps.toUpperCase()}
                                </option>
                              ))}
                            </select>
                            {(order.paymentStatus === 'Refunded' ||
                              order.refundId) && (
                              <span
                                title={
                                  order.refundId
                                    ? `Razorpay Refund ID: ${order.refundId}`
                                    : 'Refunded'
                                }
                                className="inline-flex items-center gap-1 font-caption text-[10px] tracking-[0.06em] text-[#8C1D18]"
                              >
                                {order.refundId
                                  ? `Refund: ${order.refundId}`
                                  : 'Refunded'}
                              </span>
                            )}
                            {order.refundStatus === 'FAILED' && (
                              <span className="font-caption uppercase text-[10px] tracking-[0.08em] text-[#BA1A1A]">
                                Refund Failed
                              </span>
                            )}
                          </div>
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
                      applyCategoryChange(nextDept, nextCats[0]?.name || '');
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
                      applyCategoryChange(undefined, e.target.value)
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
                <div className="flex flex-wrap items-end gap-5 pb-2">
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
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(productForm.isNewInSpotlight)}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          isNewInSpotlight: e.target.checked,
                        })
                      }
                      className="accent-[#1A1A1A] w-4 h-4"
                    />
                    <span className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A]">
                      Feature in NEW IN Spotlight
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
                  placeholder={getCompositionPlaceholder(productForm.category)}
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>

              {/* Color-Variant Multiple Image Galleries */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                  <div>
                    <span className="font-caption uppercase tracking-[0.14em] text-[#666666] block">
                      Color-Variant Image Galleries
                    </span>
                    <span className="font-caption text-[#8A857C]">
                      Upload multiple Cloudinary photos or paste URLs per color swatch
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(productForm.showColorSwatch)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setProductForm((prev) => {
                            const updatedColors = (prev.colorVariants || []).map(
                              (cv) => ({
                                ...cv,
                                colorName: checked
                                  ? cv.colorName
                                  : cv.colorName || 'Standard',
                              })
                            );
                            return {
                              ...prev,
                              showColorSwatch: checked,
                              colorVariants: updatedColors,
                            };
                          });
                        }}
                        className="accent-[#1A1A1A] w-4 h-4"
                      />
                      <span className="font-caption uppercase tracking-[0.12em] text-[#1A1A1A]">
                        Show Color Swatch on Storefront
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const usedNames = new Set(
                          (productForm.colorVariants || []).map((c) =>
                            String(c.colorName || '').toLowerCase()
                          )
                        );
                        const nextPreset =
                          paletteColors.find(
                            (c) => !usedNames.has(c.name.toLowerCase())
                          ) || { name: 'New Shade', hex: '#1A1A1A' };
                        const nextGalleries = [
                          ...(productForm.colorVariants || []),
                          {
                            colorName: nextPreset.name,
                            colorHex: nextPreset.hex,
                            images: [],
                            pendingUrl: '',
                          },
                        ];
                        setProductForm({
                          ...productForm,
                          showColorSwatch:
                            nextGalleries.length > 1
                              ? true
                              : productForm.showColorSwatch,
                          colorVariants: nextGalleries,
                        });
                      }}
                      className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A] underline shrink-0"
                    >
                      + Add Color Gallery
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {(productForm.colorVariants || []).map((cv, cIdx) => (
                    <div
                      key={cIdx}
                      className="border border-[#E5E0D8] p-4 bg-[#FAF9F6] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-caption uppercase tracking-[0.12em] text-[#666666] mr-1">
                            Presets:
                          </span>
                          {paletteColors.map((preset) => {
                            const active =
                              String(cv.colorName || '').toLowerCase() ===
                              preset.name.toLowerCase();
                            return (
                              <button
                                key={preset._id}
                                type="button"
                                title={`${preset.name} (${preset.hex})`}
                                onClick={() => {
                                  const next = [...productForm.colorVariants];
                                  next[cIdx] = {
                                    ...next[cIdx],
                                    colorName: preset.name,
                                    colorHex: preset.hex,
                                  };
                                  setProductForm({
                                    ...productForm,
                                    colorVariants: next,
                                  });
                                }}
                                className={`w-5 h-5 rounded-full border border-[#B8B4AC] transition-all ${
                                  active
                                    ? 'ring-1 ring-[#1A1A1A] ring-offset-1 ring-offset-[#FAF9F6]'
                                    : ''
                                }`}
                                style={{ backgroundColor: preset.hex }}
                              />
                            );
                          })}
                        </div>
                        {(productForm.colorVariants || []).length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = productForm.colorVariants.filter(
                                (_, i) => i !== cIdx
                              );
                              setProductForm({
                                ...productForm,
                                colorVariants: next,
                              });
                            }}
                            className="font-caption uppercase tracking-[0.12em] text-[#BA1A1A] hover:underline inline-flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-6">
                          <label className="font-caption uppercase tracking-[0.12em] text-[#666666] block mb-1">
                            {productForm.showColorSwatch
                              ? 'Color Name'
                              : 'Color Name (Optional)'}
                          </label>
                          <input
                            type="text"
                            value={cv.colorName}
                            onChange={(e) => {
                              const next = [...productForm.colorVariants];
                              next[cIdx] = {
                                ...next[cIdx],
                                colorName: e.target.value,
                              };
                              setProductForm({
                                ...productForm,
                                colorVariants: next,
                              });
                            }}
                            placeholder={
                              productForm.showColorSwatch
                                ? 'e.g. Midnight Blue'
                                : 'Optional — defaults to Standard'
                            }
                            className="w-full bg-[#FFFFFF] border border-[#E5E0D8] px-2.5 py-1.5 font-body-md text-xs focus:border-[#1A1A1A] focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-6">
                          <label className="font-caption uppercase tracking-[0.12em] text-[#666666] block mb-1">
                            Swatch Color Picker &amp; Hex
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={
                                /^#[0-9A-Fa-f]{6}$/.test(cv.colorHex || '')
                                  ? cv.colorHex
                                  : '#1A1A1A'
                              }
                              onChange={(e) => {
                                const next = [...productForm.colorVariants];
                                next[cIdx] = {
                                  ...next[cIdx],
                                  colorHex: e.target.value.toUpperCase(),
                                };
                                setProductForm({
                                  ...productForm,
                                  colorVariants: next,
                                });
                              }}
                              className="w-9 h-8 border border-[#E5E0D8] bg-[#FFFFFF] cursor-pointer p-0.5 shrink-0"
                            />
                            <input
                              type="text"
                              value={cv.colorHex}
                              onChange={(e) => {
                                const next = [...productForm.colorVariants];
                                next[cIdx] = {
                                  ...next[cIdx],
                                  colorHex: e.target.value.toUpperCase(),
                                };
                                setProductForm({
                                  ...productForm,
                                  colorVariants: next,
                                });
                              }}
                              placeholder="#1A1A1A"
                              className="flex-1 bg-[#FFFFFF] border border-[#E5E0D8] px-2.5 py-1.5 text-xs uppercase focus:border-[#1A1A1A] focus:outline-none tabular-nums"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-7">
                          <label className="font-caption uppercase tracking-[0.12em] text-[#666666] block mb-1">
                            Add Image URL
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="url"
                              value={cv.pendingUrl || ''}
                              onChange={(e) => {
                                const next = [...productForm.colorVariants];
                                next[cIdx] = {
                                  ...next[cIdx],
                                  pendingUrl: e.target.value,
                                };
                                setProductForm({
                                  ...productForm,
                                  colorVariants: next,
                                });
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddColorUrl(cIdx);
                                }
                              }}
                              placeholder="https://..."
                              className="flex-1 bg-[#FFFFFF] border border-[#E5E0D8] px-2.5 py-1.5 text-xs focus:border-[#1A1A1A] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddColorUrl(cIdx)}
                              className="px-3 py-1.5 border border-[#1A1A1A] bg-[#FFFFFF] hover:bg-[#1A1A1A] hover:text-white font-caption uppercase tracking-[0.12em] transition-colors shrink-0"
                            >
                              Add
                            </button>
                          </div>
                        </div>

                        <div className="sm:col-span-5">
                          <label className="font-caption uppercase tracking-[0.12em] text-[#666666] block mb-1">
                            {uploadingColorIdx === cIdx
                              ? 'Uploading to Cloudinary...'
                              : 'Upload Multi-Angle Photos'}
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={uploadingColorIdx === cIdx}
                            onChange={(e) => {
                              handleUploadColorFiles(cIdx, e.target.files);
                              e.target.value = '';
                            }}
                            className="w-full text-xs text-[#666666] py-1"
                          />
                        </div>
                      </div>

                      {cv.images?.length > 0 && (
                        <div className="flex flex-wrap gap-2.5 pt-1">
                          {cv.images.map((url, imgIdx) => (
                            <div
                              key={`${url}-${imgIdx}`}
                              className="relative w-14 aspect-[3/4] border border-[#E5E0D8] bg-[#FFFFFF] overflow-hidden group"
                            >
                              <img
                                src={url}
                                alt={`${cv.colorName} preview ${imgIdx + 1}`}
                                onError={handleImageError}
                                className="w-full h-full object-cover"
                              />
                              {imgIdx === 0 && (
                                <span className="absolute bottom-0 inset-x-0 bg-[#1A1A1A]/80 text-[#FAF9F6] text-[9px] text-center uppercase tracking-[0.1em] py-0.5">
                                  Main
                                </span>
                              )}
                              <button
                                type="button"
                                aria-label="Remove thumbnail"
                                onClick={() => {
                                  const next = [...productForm.colorVariants];
                                  next[cIdx] = {
                                    ...next[cIdx],
                                    images: next[cIdx].images.filter(
                                      (_, j) => j !== imgIdx
                                    ),
                                  };
                                  setProductForm({
                                    ...productForm,
                                    colorVariants: next,
                                  });
                                }}
                                className="absolute top-0.5 right-0.5 w-4 h-4 bg-[#1A1A1A] text-white flex items-center justify-center opacity-80 hover:opacity-100"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Legacy / Optional Fallback Image Override */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#E5E0D8]">
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Fallback Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={productForm.imageUrl}
                    onChange={(e) =>
                      setProductForm({ ...productForm, imageUrl: e.target.value })
                    }
                    placeholder="Auto-filled from first Color Gallery if empty"
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Extra Fallback Upload (Optional)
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
                <div className="flex flex-wrap items-center justify-between gap-2.5 mb-2.5">
                  <span className="font-caption uppercase tracking-[0.14em] text-[#666666]">
                    Size &amp; Color Stock Variants
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor="bulk-variant-stock"
                        className="font-caption uppercase tracking-[0.12em] text-[#666666] text-[10px]"
                      >
                        Default Qty
                      </label>
                      <input
                        id="bulk-variant-stock"
                        type="number"
                        min="0"
                        value={bulkVariantStock}
                        onChange={(e) =>
                          setBulkVariantStock(
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        title="Default stock quantity for generated sizes"
                        className="w-14 bg-[#FFFFFF] border border-[#E5E0D8] px-2 py-1 text-xs text-center tabular-nums focus:border-[#1A1A1A] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddAllSizesForAllColors}
                      className="px-2.5 py-1 border border-[#1A1A1A] bg-[#FFFFFF] hover:bg-[#1A1A1A] hover:text-[#FAF9F6] text-[#1A1A1A] font-caption uppercase tracking-[0.12em] text-[11px] transition-colors"
                    >
                      + Add All Sizes For All Colors
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const firstCv = productForm.colorVariants?.[0];
                        const defaultColor = firstCv?.colorName
                          ? { name: firstCv.colorName, hex: firstCv.colorHex }
                          : paletteColors[0] || {
                              name: 'Obsidian',
                              hex: '#1A1A1A',
                            };
                        const defaultRowSize = isAccessoryCategory(
                          productForm.category
                        )
                          ? 'ONE SIZE'
                          : isFootwearCategory(productForm.category)
                          ? 'UK 8'
                          : 'L';
                        setProductForm({
                          ...productForm,
                          variants: [
                            ...productForm.variants,
                            {
                              color: defaultColor.name,
                              colorHex: defaultColor.hex,
                              size: defaultRowSize,
                              stock: resolveBulkStockValue(),
                            },
                          ],
                        });
                      }}
                      className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A] underline"
                    >
                      + Add Variant
                    </button>
                  </div>
                </div>

                {/* Quick Size Presets */}
                <div className="mb-3 p-3 bg-[#FAF9F6] border border-[#E5E0D8] flex flex-wrap items-center gap-2">
                  <span className="font-caption uppercase tracking-[0.14em] text-[#666666] mr-1">
                    Size Presets:
                  </span>
                  {SIZE_PRESETS.map((preset) => {
                    const currentSizes = Array.from(
                      new Set(
                        (productForm.variants || []).map((v) =>
                          String(v.size || '').trim().toUpperCase()
                        )
                      )
                    );
                    const isActivePreset =
                      currentSizes.length === preset.sizes.length &&
                      preset.sizes.every((s) => currentSizes.includes(s));

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplySizePreset(preset.sizes)}
                        className={`px-3 py-1.5 border font-caption uppercase tracking-[0.12em] text-[11px] transition-colors ${
                          isActivePreset
                            ? 'border-[#1A1A1A] bg-[#1A1A1A] text-[#FAF9F6]'
                            : 'border-[#E5E0D8] bg-[#FFFFFF] text-[#1A1A1A] hover:border-[#1A1A1A]'
                        }`}
                      >
                        {preset.label}{' '}
                        <span className="opacity-70">({preset.subtitle})</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                  {productForm.variants.map((v, idx) => {
                    const combinedMap = new Map();
                    (productForm.colorVariants || []).forEach((cv, cIdx) => {
                      const cn = String(cv.colorName || '').trim();
                      if (cn && !combinedMap.has(cn.toLowerCase())) {
                        combinedMap.set(cn.toLowerCase(), {
                          _id: `cv-${cIdx}`,
                          name: cn,
                          hex: cv.colorHex || '#1A1A1A',
                        });
                      }
                    });
                    paletteColors.forEach((c) => {
                      if (!combinedMap.has(c.name.toLowerCase())) {
                        combinedMap.set(c.name.toLowerCase(), c);
                      }
                    });
                    if (v.color && !combinedMap.has(String(v.color).toLowerCase())) {
                      combinedMap.set(String(v.color).toLowerCase(), {
                        _id: `legacy-${idx}`,
                        name: v.color,
                        hex: v.colorHex || '#1A1A1A',
                      });
                    }
                    const rowPalette = Array.from(combinedMap.values());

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
                              const nextSize = e.target.value;
                              if (nextSize === 'ALL') {
                                handleExpandAllSizesForRow(idx);
                                return;
                              }
                              const next = [...productForm.variants];
                              next[idx] = { ...next[idx], size: nextSize };
                              setProductForm({ ...productForm, variants: next });
                            }}
                            className="bg-[#FFFFFF] border border-[#E5E0D8] px-2.5 py-1.5 text-xs focus:border-[#1A1A1A] focus:outline-none"
                          >
                            <option value="ALL">ALL (XS–XL)</option>
                            {(ALL_SIZE_OPTIONS.includes(v.size)
                              ? ALL_SIZE_OPTIONS
                              : [v.size, ...ALL_SIZE_OPTIONS].filter(Boolean)
                            ).map((s) => (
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

      {/* Add / Edit Hero Slide Modal */}
      {heroModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div
            onClick={() => !savingHero && setHeroModalOpen(false)}
            className="fixed inset-0 bg-[#1A1A1A]/30 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-2xl bg-[#FFFFFF] border border-[#E5E0D8] p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-4 border-b border-[#E5E0D8] mb-6">
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                  Editorial Banner Registry
                </span>
                <h2 className="font-headline-sm text-[#1A1A1A]">
                  {editingHeroId ? 'Edit Hero Slide' : 'Add New Hero Slide'}
                </h2>
              </div>
              <button
                type="button"
                disabled={savingHero}
                onClick={() => setHeroModalOpen(false)}
                className="text-[#1A1A1A] hover:opacity-60 p-1"
              >
                <X className="w-5 h-5" strokeWidth={1.35} />
              </button>
            </div>

            {heroError && (
              <div className="mb-5 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-4 py-3 font-body-md text-[#93000A]">
                {heroError}
              </div>
            )}

            <form onSubmit={handleSaveHeroSlide} className="space-y-5">
              {/* Live Banner Preview */}
              {(heroFilePreview || heroForm.imageUrl) && (
                <div className="relative w-full aspect-[21/9] bg-[#EAE6DF] border border-[#E5E0D8] overflow-hidden">
                  <img
                    src={heroFilePreview || heroForm.imageUrl}
                    alt="Hero Slide Live Preview"
                    onError={handleImageError}
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/25 to-black/75 flex flex-col justify-between p-4 text-white">
                    <div>
                      <span className="font-caption uppercase tracking-[0.2em] text-[10px] text-white/90 block">
                        {heroForm.eyebrow || 'EXPLORE'}
                      </span>
                      <p className="font-serif text-xl sm:text-2xl tracking-tight uppercase">
                        {heroForm.title || 'HEADLINE'}
                      </p>
                    </div>
                    {heroForm.subtitle && (
                      <p className="font-caption uppercase tracking-[0.18em] text-[10px] text-white/90 text-center">
                        {heroForm.subtitle}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Image Upload OR Image URL */}
              <div className="bg-[#FAF9F6] border border-[#E5E0D8] p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1.5">
                      Upload Banner (Cloudinary)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        if (f && f.size > 10 * 1024 * 1024) {
                          setHeroFile(null);
                          setHeroFilePreview('');
                          setHeroError(
                            'Banner image exceeds the 10 MB limit. Please select a smaller file or paste an image URL.'
                          );
                          e.target.value = '';
                          return;
                        }
                        setHeroError('');
                        setHeroFile(f);
                        setHeroFilePreview(f ? URL.createObjectURL(f) : '');
                      }}
                      className="w-full text-xs text-[#666666]"
                    />
                  </div>
                  <div>
                    <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                      Or Paste Image URL
                    </label>
                    <input
                      type="url"
                      value={heroForm.imageUrl}
                      onChange={(e) => {
                        setHeroError('');
                        setHeroFile(null);
                        setHeroFilePreview('');
                        setHeroForm({ ...heroForm, imageUrl: e.target.value });
                      }}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-body-md text-xs focus:outline-none"
                    />
                  </div>
                </div>
                <p className="font-caption text-[#666666]">
                  Recommended format: Wide Landscape Banner (1920 &times; 800 px or 16:7 aspect ratio) for crisp edge-to-edge desktop &amp; mobile display.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Eyebrow Text
                  </label>
                  <input
                    type="text"
                    value={heroForm.eyebrow}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, eyebrow: e.target.value })
                    }
                    placeholder="EXPLORE"
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Headline Title
                  </label>
                  <input
                    type="text"
                    required
                    value={heroForm.title}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, title: e.target.value })
                    }
                    placeholder="SHIRTS"
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Bottom Style Tagline
                </label>
                <input
                  type="text"
                  value={heroForm.subtitle}
                  onChange={(e) =>
                    setHeroForm({ ...heroForm, subtitle: e.target.value })
                  }
                  placeholder="LINEN | PRINTED | EMBROIDERED"
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Category Preset
                  </label>
                  <select
                    value={
                      heroLinkPresets.some((p) => p.value === heroForm.linkUrl)
                        ? heroForm.linkUrl
                        : '__custom__'
                    }
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        setHeroForm({ ...heroForm, linkUrl: e.target.value });
                      }
                    }}
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  >
                    {heroLinkPresets.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                    <option value="__custom__">Custom URL</option>
                  </select>
                </div>

                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Target Link URL
                  </label>
                  <input
                    type="text"
                    required
                    value={heroForm.linkUrl}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, linkUrl: e.target.value })
                    }
                    placeholder="/catalog?category=Shirts"
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={heroForm.order}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, order: e.target.value })
                    }
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none tabular-nums"
                  />
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer pt-4">
                  <input
                    type="checkbox"
                    checked={heroForm.isActive}
                    onChange={(e) =>
                      setHeroForm({ ...heroForm, isActive: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#1A1A1A]"
                  />
                  <span className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A]">
                    Active on Storefront
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingHero}
                className="w-full bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.16em] py-4 hover:bg-[#333333] transition-colors disabled:bg-[#747878]"
              >
                {savingHero
                  ? 'Saving Slide...'
                  : editingHeroId
                  ? 'Save Hero Slide'
                  : 'Create Hero Slide'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Category Modal */}
      {categoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#1A1A1A]/50 backdrop-blur-[2px]"
            onClick={() => !savingCategoryEdit && setCategoryModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-xl bg-[#FFFFFF] border border-[#E5E0D8] p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-4 border-b border-[#E5E0D8] mb-6">
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                  Category Merchandising
                </span>
                <h2 className="font-headline-sm text-[#1A1A1A]">
                  Edit Category Cover & Group
                </h2>
              </div>
              <button
                type="button"
                disabled={savingCategoryEdit}
                onClick={() => setCategoryModalOpen(false)}
                className="text-[#1A1A1A] hover:opacity-60 p-1"
              >
                <X className="w-5 h-5" strokeWidth={1.35} />
              </button>
            </div>

            {categoryEditError && (
              <div className="mb-5 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-4 py-3 font-body-md text-[#93000A]">
                {categoryEditError}
              </div>
            )}

            <form onSubmit={handleSaveCategoryEdit} className="space-y-5">
              {(editCategoryPreview || editCategoryForm.imageUrl) && (
                <div className="flex justify-center">
                  <div className="relative w-36 aspect-[4/5] bg-[#EAE6DF] border border-[#E5E0D8] overflow-hidden">
                    <img
                      src={editCategoryPreview || editCategoryForm.imageUrl}
                      alt={editCategoryForm.name || 'Category cover'}
                      onError={handleImageError}
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end justify-center p-3">
                      <span className="font-caption uppercase tracking-[0.18em] text-[11px] font-semibold text-white text-center">
                        {editCategoryForm.name || 'CATEGORY'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF9F6] border border-[#E5E0D8] p-4">
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1.5">
                    Upload Cover (Cloudinary)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setEditCategoryFile(f);
                      setEditCategoryPreview(f ? URL.createObjectURL(f) : '');
                    }}
                    className="w-full text-xs text-[#666666]"
                  />
                </div>
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Or Cover Image URL
                  </label>
                  <input
                    type="url"
                    value={editCategoryForm.imageUrl}
                    onChange={(e) => {
                      setEditCategoryFile(null);
                      setEditCategoryPreview('');
                      setEditCategoryForm({
                        ...editCategoryForm,
                        imageUrl: e.target.value,
                      });
                    }}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1.5 font-body-md text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Department
                  </label>
                  <select
                    value={editCategoryForm.parentDepartment}
                    onChange={(e) =>
                      setEditCategoryForm({
                        ...editCategoryForm,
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

                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Sub-Category Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editCategoryForm.name}
                    onChange={(e) =>
                      setEditCategoryForm({
                        ...editCategoryForm,
                        name: e.target.value,
                      })
                    }
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Home Display Group
                  </label>
                  <input
                    type="text"
                    list="home-display-groups"
                    value={editCategoryForm.group}
                    onChange={(e) =>
                      setEditCategoryForm({
                        ...editCategoryForm,
                        group: e.target.value,
                      })
                    }
                    placeholder="Select or type custom group"
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editCategoryForm.displayOrder}
                    onChange={(e) =>
                      setEditCategoryForm({
                        ...editCategoryForm,
                        displayOrder: e.target.value,
                      })
                    }
                    className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={editCategoryForm.description}
                  onChange={(e) =>
                    setEditCategoryForm({
                      ...editCategoryForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Brief editorial summary"
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingCategoryEdit}
                className="w-full bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.16em] py-4 hover:bg-[#333333] transition-colors disabled:bg-[#747878]"
              >
                {savingCategoryEdit ? 'Saving Category...' : 'Save Category'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Rename Home Display Group Modal */}
      {renameGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#1A1A1A]/50 backdrop-blur-[2px]"
            onClick={() => !renamingGroup && setRenameGroupModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-[#FFFFFF] border border-[#E5E0D8] p-8">
            <div className="flex items-start justify-between pb-4 border-b border-[#E5E0D8] mb-5">
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                  Global Group Update
                </span>
                <h2 className="font-headline-sm text-[#1A1A1A]">
                  Rename Home Display Group
                </h2>
              </div>
              <button
                type="button"
                disabled={renamingGroup}
                onClick={() => setRenameGroupModalOpen(false)}
                className="text-[#1A1A1A] hover:opacity-60 p-1"
              >
                <X className="w-5 h-5" strokeWidth={1.35} />
              </button>
            </div>

            {renameGroupError && (
              <div className="mb-4 border border-[#BA1A1A] bg-[#FFDAD6]/40 px-4 py-3 font-body-md text-[#93000A]">
                {renameGroupError}
              </div>
            )}

            <form onSubmit={handleRenameCategoryGroup} className="space-y-5">
              <div>
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  Current Group
                </span>
                <p className="font-body-md text-[#1A1A1A] font-medium">
                  {renameGroupForm.oldGroup}
                </p>
              </div>

              <div>
                <label className="font-caption uppercase tracking-[0.14em] text-[#666666] block mb-1">
                  New Home Display Group Name
                </label>
                <input
                  type="text"
                  required
                  value={renameGroupForm.newGroup}
                  onChange={(e) =>
                    setRenameGroupForm({
                      ...renameGroupForm,
                      newGroup: e.target.value,
                    })
                  }
                  placeholder="e.g. Upper Tailoring"
                  className="w-full bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-2 font-body-md focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={renamingGroup}
                className="w-full bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.16em] py-3.5 hover:bg-[#333333] transition-colors disabled:bg-[#747878]"
              >
                {renamingGroup ? 'Renaming Group...' : 'Rename Across Categories'}
              </button>
            </form>
          </div>
        </div>
      )}

      {toastNotice && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-50 border px-5 py-3.5 shadow-sm flex items-center gap-3 max-w-sm ${
            toastNotice.tone === 'error'
              ? 'border-[#BA1A1A] bg-[#FCEAE8] text-[#8C1D18]'
              : 'border-[#1A1A1A] bg-[#1A1A1A] text-[#FAF9F6]'
          }`}
        >
          <span className="font-caption uppercase tracking-[0.14em] leading-relaxed">
            {toastNotice.message}
          </span>
          <button
            type="button"
            onClick={() => setToastNotice(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
