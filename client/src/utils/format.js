export function formatCurrency(value) {
  const number = Number(value || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(number);
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(Number(value || 0));
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';
}

export const MOVEMENT_TYPE_META = {
  in: { label: 'Stock In', badgeClass: 'badge-success', defaultDirection: 'increase' },
  out: { label: 'Stock Out', badgeClass: 'badge-info', defaultDirection: 'decrease' },
  return: { label: 'Return', badgeClass: 'badge-accent', defaultDirection: 'increase' },
  damaged: { label: 'Damaged', badgeClass: 'badge-danger', defaultDirection: 'decrease' },
  transfer: { label: 'Transfer', badgeClass: 'badge-warning', defaultDirection: 'decrease' },
  adjustment: { label: 'Adjustment', badgeClass: 'badge-neutral', defaultDirection: 'increase' },
};

export function exportToCsv(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (val) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
