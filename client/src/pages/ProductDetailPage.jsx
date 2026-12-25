import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, Edit2, Mail, Phone, User } from 'lucide-react';
import { api } from '../api/client.js';
import { ProductFormModal } from '../components/ProductFormModal.jsx';
import { MovementTypeBadge, StockStatusBadge } from '../components/StatusBadge.jsx';
import { StockMovementModal } from '../components/StockMovementModal.jsx';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/format.js';

export function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [movements, setMovements] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    setError('');
    try {
      const [detailRes, catRes, supRes] = await Promise.all([
        api.get(`/products/${id}`),
        api.get('/categories'),
        api.get('/suppliers'),
      ]);
      setProduct(detailRes.product);
      setMovements(detailRes.movements || []);
      setCategories(catRes.items || []);
      setSuppliers(supRes.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
        <span>Loading product details...</span>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="card">
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
          <div className="alert alert-danger" style={{ width: '100%' }}>{error || 'Product not found.'}</div>
          <Link to="/products" className="btn btn-secondary">
            <ArrowLeft size={15} />
            <span>Back to Products</span>
          </Link>
        </div>
      </div>
    );
  }

  const margin = product.sellingPrice > 0
    ? (((product.sellingPrice - product.costPrice) / product.sellingPrice) * 100).toFixed(1)
    : '0.0';
  const stockPct = product.reorderLevel > 0
    ? Math.min(100, Math.round((product.quantity / (product.reorderLevel * 2)) * 100))
    : product.quantity > 0
      ? 100
      : 0;
  const barColor =
    product.stockStatus === 'out'
      ? 'var(--danger)'
      : product.stockStatus === 'low'
        ? 'var(--warning)'
        : 'var(--success)';

  return (
    <>
      <div className="page-header">
        <div>
          <Link to="/products" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)', marginBottom: 6 }}>
            <ArrowLeft size={14} />
            <span>Back to Products</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>{product.name}</h2>
            <span className="mono badge badge-neutral">{product.sku}</span>
            {product.status === 'archived' ? (
              <span className="badge badge-neutral">Archived</span>
            ) : (
              <StockStatusBadge status={product.stockStatus} />
            )}
          </div>
          {product.description ? (
            <p className="page-subtitle" style={{ marginTop: 6 }}>{product.description}</p>
          ) : null}
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setEditOpen(true)}>
            <Edit2 size={15} />
            <span>Edit</span>
          </button>
          {product.status === 'active' ? (
            <button type="button" className="btn btn-primary" onClick={() => setMoveOpen(true)}>
              <ArrowLeftRight size={15} />
              <span>Adjust Stock</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div style={{ width: '100%' }}>
            <div className="kpi-label">Quantity on Hand</div>
            <div className="kpi-value">
              {formatNumber(product.quantity)} <span style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-muted)' }}>{product.unit || 'pcs'}</span>
            </div>
            <div className="progress-track" style={{ marginTop: 10 }}>
              <div className="progress-fill" style={{ width: `${stockPct}%`, background: barColor }} />
            </div>
            <div className="kpi-meta">Reorder level: {product.reorderLevel} {product.unit || 'pcs'}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Cost / Selling Price</div>
            <div className="kpi-value" style={{ fontSize: 22 }}>{formatCurrency(product.sellingPrice)}</div>
            <div className="kpi-meta">Cost: {formatCurrency(product.costPrice)} · Margin: {margin}%</div>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">On-Hand Stock Value</div>
            <div className="kpi-value" style={{ fontSize: 22 }}>{formatCurrency(product.quantity * product.costPrice)}</div>
            <div className="kpi-meta">Potential retail: {formatCurrency(product.quantity * product.sellingPrice)}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Category & Supplier</div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 8 }}>{product.category?.name || '—'}</div>
            {product.supplier ? (
              <div className="kpi-meta" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span><User size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />{product.supplier.name}</span>
                {product.supplier.email ? <span><Mail size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />{product.supplier.email}</span> : null}
                {product.supplier.phone ? <span><Phone size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />{product.supplier.phone}</span> : null}
              </div>
            ) : (
              <div className="kpi-meta">No supplier assigned</div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Movement Audit History</h3>
            <p className="card-description">Most recent 50 stock changes recorded for this SKU</p>
          </div>
        </div>
        {movements.length === 0 ? (
          <div className="empty-state">
            <p>No stock movements recorded for this product yet.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Type</th>
                  <th className="num">Previous</th>
                  <th className="num">Change</th>
                  <th className="num">Resulting</th>
                  <th>Reference</th>
                  <th>Reason</th>
                  <th>User</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((mv) => (
                  <tr key={mv._id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(mv.timestamp)}</td>
                    <td><MovementTypeBadge type={mv.movementType} /></td>
                    <td className="num">{mv.previousQuantity}</td>
                    <td className="num" style={{ fontWeight: 600, color: mv.quantityChange >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {mv.quantityChange >= 0 ? `+${mv.quantityChange}` : mv.quantityChange}
                    </td>
                    <td className="num" style={{ fontWeight: 600 }}>{mv.resultingQuantity}</td>
                    <td className="mono">{mv.reference || '—'}</td>
                    <td>{mv.reason || '—'}</td>
                    <td>{mv.user?.name || 'System'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ProductFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        product={product}
        categories={categories}
        suppliers={suppliers}
        onSaved={loadDetail}
      />

      <StockMovementModal
        open={moveOpen}
        onClose={() => setMoveOpen(false)}
        defaultProduct={product}
        onSaved={loadDetail}
      />
    </>
  );
}
