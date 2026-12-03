export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const CATEGORIES = [
  'Dairy',
  'Produce',
  'Meat & Protein',
  'Bakery',
  'Pantry Staples',
  'Beverages',
  'Frozen',
  'Other',
];

/**
 * Compute whole calendar days remaining from today's local date to expiryDate (YYYY-MM-DD).
 * Uses local year/month/day to avoid UTC timezone off-by-one shifts.
 */
export function getDaysRemaining(expiryDateStr) {
  if (!expiryDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDateStr)) {
    return 0;
  }
  const [year, month, day] = expiryDateStr.split('-').map(Number);
  const expiry = new Date(year, month - 1, day);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Return status metadata and Tailwind color classes based on days remaining.
 * Red = Expired (days < 0)
 * Amber = Expiring within 3 days (0 <= days <= 3)
 * Green = Fresh (days > 3)
 */
export function getExpiryStatus(days) {
  if (days < 0) {
    const absDays = Math.abs(days);
    return {
      key: 'expired',
      label: 'Expired',
      badgeText: absDays === 1 ? 'Expired 1 day ago' : `Expired ${absDays} days ago`,
      accentBorder: 'border-l-rose-500',
      cardBg: 'bg-rose-50/40',
      badgeClass: 'bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-600/20',
      dotClass: 'bg-rose-500',
    };
  }

  if (days <= 3) {
    let badgeText = `Expires in ${days} days`;
    if (days === 0) badgeText = 'Expires today';
    if (days === 1) badgeText = 'Expires tomorrow';
    return {
      key: 'expiring',
      label: 'Expiring Soon',
      badgeText,
      accentBorder: 'border-l-amber-500',
      cardBg: 'bg-amber-50/40',
      badgeClass: 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-600/20',
      dotClass: 'bg-amber-500',
    };
  }

  return {
    key: 'fresh',
    label: 'Fresh',
    badgeText: `${days} days left`,
    accentBorder: 'border-l-emerald-500',
    cardBg: 'bg-white',
    badgeClass: 'bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-600/20',
    dotClass: 'bg-emerald-500',
  };
}

/**
 * Format YYYY-MM-DD as readable local date (e.g., "Dec 5, 2026").
 */
export function formatDisplayDate(expiryDateStr) {
  if (!expiryDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDateStr)) {
    return expiryDateStr || '';
  }
  const [year, month, day] = expiryDateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Get YYYY-MM-DD string offset by N days from today's local date.
 */
export function getLocalDateOffset(offsetDays = 0) {
  const now = new Date();
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offsetDays
  );
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
