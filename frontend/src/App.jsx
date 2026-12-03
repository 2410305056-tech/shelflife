import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Leaf,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import {
  API_BASE_URL,
  CATEGORIES,
  formatDisplayDate,
  getDaysRemaining,
  getExpiryStatus,
  getLocalDateOffset,
} from './utils/pantry';

const STATUS_FILTERS = [
  { key: 'all', label: 'All Statuses' },
  { key: 'expired', label: 'Expired' },
  { key: 'expiring', label: 'Expiring Soon (≤3d)' },
  { key: 'fresh', label: 'Fresh' },
];

export default function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick Add form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [quantity, setQuantity] = useState('');
  const [expiryDate, setExpiryDate] = useState(() => getLocalDateOffset(5));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [busyItemId, setBusyItemId] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/items`);
      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }
      const data = await response.json();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.message || 'Unable to connect to the ShelfLife backend API.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const enrichedItems = useMemo(() => {
    return items
      .map((item) => {
        const days = getDaysRemaining(item.expiryDate);
        const status = getExpiryStatus(days);
        return { ...item, days, status };
      })
      .sort((a, b) => a.days - b.days);
  }, [items]);

  const summary = useMemo(() => {
    let expired = 0;
    let expiring = 0;
    let fresh = 0;
    for (const item of enrichedItems) {
      if (item.status.key === 'expired') expired += 1;
      else if (item.status.key === 'expiring') expiring += 1;
      else fresh += 1;
    }
    return {
      total: enrichedItems.length,
      expired,
      expiring,
      fresh,
    };
  }, [enrichedItems]);

  const categoryCounts = useMemo(() => {
    const counts = { All: enrichedItems.length };
    for (const cat of CATEGORIES) counts[cat] = 0;
    for (const item of enrichedItems) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [enrichedItems]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return enrichedItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (selectedStatus !== 'all' && item.status.key !== selectedStatus) {
        return false;
      }
      if (query) {
        const haystack =
          `${item.name} ${item.category} ${item.quantity}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [enrichedItems, selectedCategory, selectedStatus, searchQuery]);

  async function handleAddItem(e) {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('Please enter an item name.');
      return;
    }
    if (!quantity.trim()) {
      setFormError('Please enter a quantity (e.g., 1 Bottle, 500g).');
      return;
    }
    if (!expiryDate) {
      setFormError('Please pick an expiry date.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          category,
          quantity: quantity.trim(),
          expiryDate,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to add item.');
      }

      setItems((prev) => [...prev, payload]);
      setName('');
      setQuantity('');
      setExpiryDate(getLocalDateOffset(5));
      showToast(`Added "${payload.name}" to your pantry.`);
    } catch (err) {
      setFormError(err.message || 'Could not add item.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveItem(item, actionLabel) {
    setBusyItemId(item.id);
    try {
      const response = await fetch(`${API_BASE_URL}/api/items/${item.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || 'Failed to remove item.');
      }
      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
      showToast(
        actionLabel === 'consume'
          ? `Marked "${item.name}" as consumed!`
          : `Deleted "${item.name}" from pantry.`
      );
    } catch (err) {
      showToast(err.message || 'Action failed.', 'error');
    } finally {
      setBusyItemId(null);
    }
  }

  const urgentCount = summary.expired + summary.expiring;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-stone-900">
                ShelfLife
              </h1>
              <p className="text-xs text-stone-500">
                Smart Pantry &amp; Food Expiry Tracker
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchItems}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 shadow-sm transition hover:bg-stone-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-30">
          <div
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ring-1 ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white ring-rose-700'
                : 'bg-stone-900 text-white ring-stone-800'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Urgent Summary Banner */}
        {!loading && !error && urgentCount > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-rose-50 via-amber-50 to-amber-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  Pantry Attention Needed
                </h2>
                <p className="text-sm text-stone-700">
                  You have{' '}
                  <span className="font-semibold text-rose-700">
                    {summary.expired} expired
                  </span>{' '}
                  and{' '}
                  <span className="font-semibold text-amber-700">
                    {summary.expiring} expiring within 3 days
                  </span>
                  . Prioritize these items to cut down food waste.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              {summary.expired > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedStatus('expired')}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700"
                >
                  View Expired ({summary.expired})
                </button>
              )}
              {summary.expiring > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedStatus('expiring')}
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-700"
                >
                  Expiring Soon ({summary.expiring})
                </button>
              )}
            </div>
          </div>
        )}

        {/* Summary Stat Cards */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500">
                Total Items
              </span>
              <Package className="h-4 w-4 text-stone-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-stone-900">
              {summary.total}
            </p>
            <p className="mt-0.5 text-xs text-stone-500">Tracked in pantry</p>
          </div>

          <button
            type="button"
            onClick={() =>
              setSelectedStatus((s) => (s === 'expired' ? 'all' : 'expired'))
            }
            className={`rounded-2xl border p-4 text-left shadow-sm transition ${
              selectedStatus === 'expired'
                ? 'border-rose-400 bg-rose-50 ring-2 ring-rose-200'
                : 'border-rose-200 bg-white hover:bg-rose-50/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-rose-700">Expired</span>
              <ShieldAlert className="h-4 w-4 text-rose-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-rose-700">
              {summary.expired}
            </p>
            <p className="mt-0.5 text-xs text-rose-600/80">Past expiry date</p>
          </button>

          <button
            type="button"
            onClick={() =>
              setSelectedStatus((s) => (s === 'expiring' ? 'all' : 'expiring'))
            }
            className={`rounded-2xl border p-4 text-left shadow-sm transition ${
              selectedStatus === 'expiring'
                ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-200'
                : 'border-amber-200 bg-white hover:bg-amber-50/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-amber-700">
                Expiring Soon
              </span>
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-700">
              {summary.expiring}
            </p>
            <p className="mt-0.5 text-xs text-amber-700/80">Within 3 days</p>
          </button>

          <button
            type="button"
            onClick={() =>
              setSelectedStatus((s) => (s === 'fresh' ? 'all' : 'fresh'))
            }
            className={`rounded-2xl border p-4 text-left shadow-sm transition ${
              selectedStatus === 'fresh'
                ? 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-200'
                : 'border-emerald-200 bg-white hover:bg-emerald-50/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-emerald-700">
                Fresh
              </span>
              <Sparkles className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-700">
              {summary.fresh}
            </p>
            <p className="mt-0.5 text-xs text-emerald-700/80">4+ days left</p>
          </button>
        </section>

        {/* Quick Add Form */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Plus className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-semibold text-stone-900">
              Quick Add Pantry Item
            </h2>
          </div>

          <form
            onSubmit={handleAddItem}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
          >
            <div className="lg:col-span-4">
              <label
                htmlFor="item-name"
                className="mb-1 block text-xs font-medium text-stone-600"
              >
                Item Name
              </label>
              <input
                id="item-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Greek Yogurt"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="item-category"
                className="mb-1 block text-xs font-medium text-stone-600"
              >
                Category
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor="item-quantity"
                className="mb-1 block text-xs font-medium text-stone-600"
              >
                Quantity
              </label>
              <input
                id="item-quantity"
                type="text"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g., 500g"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor="item-expiry"
                className="mb-1 block text-xs font-medium text-stone-600"
              >
                Expiry Date
              </label>
              <input
                id="item-expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="flex items-end lg:col-span-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{submitting ? '...' : 'Add'}</span>
              </button>
            </div>
          </form>

          {formError && (
            <p className="mt-2.5 text-xs font-medium text-rose-600">
              {formError}
            </p>
          )}
        </section>

        {/* Filters & Search */}
        <section className="space-y-3">
          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['All', ...CATEGORIES].map((cat) => {
              const count = categoryCounts[cat] || 0;
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    isActive
                      ? 'bg-stone-900 text-white shadow-sm'
                      : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      isActive
                        ? 'bg-stone-700 text-stone-100'
                        : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Status Pills */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items, category, quantity..."
                className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_FILTERS.map((filter) => {
                const active = selectedStatus === filter.key;
                return (
                  <button
                    key={filter.key}
                    type="button"
                    onClick={() => setSelectedStatus(filter.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pantry Items List */}
        <section>
          {loading ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center text-sm text-stone-500">
              Loading your pantry items...
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
              <p className="text-sm font-medium text-rose-800">{error}</p>
              <button
                type="button"
                onClick={fetchItems}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Try Again
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
              <UtensilsCrossed className="mx-auto h-8 w-8 text-stone-300" />
              <h3 className="mt-3 text-sm font-semibold text-stone-800">
                No pantry items found
              </h3>
              <p className="mt-1 text-xs text-stone-500">
                {items.length === 0
                  ? 'Add your first grocery item above to start tracking freshness.'
                  : 'Try clearing your category, status, or search filters.'}
              </p>
              {(selectedCategory !== 'All' ||
                selectedStatus !== 'all' ||
                searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSelectedStatus('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredItems.map((item) => {
                const isBusy = busyItemId === item.id;
                return (
                  <article
                    key={item.id}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 border-l-4 p-4 shadow-sm transition hover:shadow-md ${item.status.accentBorder} ${item.status.cardBg}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-semibold text-stone-900">
                            {item.name}
                          </h3>
                          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                            {item.category}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600">
                          <span className="inline-flex items-center gap-1">
                            <Package className="h-3.5 w-3.5 text-stone-400" />
                            {item.quantity}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-stone-400" />
                            Expires {formatDisplayDate(item.expiryDate)}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${item.status.badgeClass}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${item.status.dotClass}`}
                        />
                        {item.status.badgeText}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-stone-200/70 pt-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRemoveItem(item, 'consume')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 transition hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Consume
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRemoveItem(item, 'delete')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 ring-1 ring-inset ring-stone-200 transition hover:bg-rose-50 hover:ring-rose-200 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
