import { MOVEMENT_TYPE_META } from '../utils/format.js';

export function StockStatusBadge({ status }) {
  if (status === 'out') {
    return <span className="badge badge-danger">Out of Stock</span>;
  }
  if (status === 'low') {
    return <span className="badge badge-warning">Low Stock</span>;
  }
  return <span className="badge badge-success">In Stock</span>;
}

export function MovementTypeBadge({ type }) {
  const meta = MOVEMENT_TYPE_META[type] || { label: type, badgeClass: 'badge-neutral' };
  return <span className={`badge ${meta.badgeClass}`}>{meta.label}</span>;
}
