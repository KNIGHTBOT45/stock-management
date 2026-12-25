import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react';
import { api } from '../api/client.js';
import { MovementTypeBadge } from '../components/StatusBadge.jsx';
import { StockMovementModal } from '../components/StockMovementModal.jsx';
import { exportToCsv, formatDateTime, formatNumber } from '../utils/format.js';

export function MovementsPage() {
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 25 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [productFilter, setProductFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const res = await api.get('/products', { status: 'active', limit: 100, sort: 'name_asc' });
      setProducts(res.items || []);
    } catch {
      // Non-blocking
    }
  }, []);

  const loadMovements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/stock-movements', {
        product: productFilter,
        movementType: typeFilter,
        startDate,
        endDate,
        page,
        limit: 25,
      });
      setMovements(res.items || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0, limit: 25 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [productFilter, typeFilter, startDate, endDate, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    loadMovements();
  }, [loadMovements]);

  function handleExport() {
    exportToCsv(
      'stockflow-movements.csv',
      movements.map((mv) => ({
        Timestamp: mv.timestamp,
        SKU: mv.product?.sku || '',
        Product: mv.product?.name || '',
        Type: mv.movementType,
        PreviousQuantity: mv.previousQuantity,
        Change: mv.quantityChange,
        ResultingQuantity: mv.resultingQuantity,
        Reference: mv.reference || '',
        Reason: mv.reason || '',
        User: mv.user?.name || '',
      }))
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>Stock Movement History</h2>
          <p className="page-subtitle">
            Complete audit trail of stock-in, sales, returns, damaged write-offs, transfers, and adjustments.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExport} disabled={!movements.length}>
            <Download size={15} />
            <span>Export CSV</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)} disabled={!products.length}>
            <Plus size={16} />
            <span>Record Movement</span>
          </button>
        </div>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <div className="card">
        <div className="toolbar">
          <select
            className="select"
            style={{ width: 'auto', minWidth: 200 }}
            value={productFilter}
            onChange={(e) => {
              setProductFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Products</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.sku} — {p.name}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 150 }}
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Types</option>
            <option value="in">Stock In</option>
            <option value="out">Stock Out</option>
            <option value="return">Return</option>
            <option value="damaged">Damaged</option>
            <option value="transfer">Transfer</option>
            <option value="adjustment">Adjustment</option>
          </select>

          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            aria-label="Start date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
          />
          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            aria-label="End date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
          />

          {(productFilter || typeFilter || startDate || endDate) ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setProductFilter('');
                setTypeFilter('');
                setStartDate('');
                setEndDate('');
                setPage(1);
              }}
            >
              Clear filters
            </button>
          ) : null}
        </div>

        {loading ? (
          <div className="loading-center">
            <div className="spinner" />
            <span>Loading stock movements...</span>
          </div>
        ) : movements.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon"><ArrowLeftRight size={22} /></span>
            <h3>No stock movements found</h3>
            <p>Adjust your filters or record a new inventory movement.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Product</th>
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
                    <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDateTime(mv.timestamp)}</td>
                    <td>
                      {mv.product ? (
                        <>
                          <Link to={`/products/${mv.product._id}`} style={{ fontWeight: 600, color: 'var(--accent)' }}>
                            {mv.product.name}
                          </Link>
                          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {mv.product.sku}
                          </div>
                        </>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Removed product</span>
                      )}
                    </td>
                    <td><MovementTypeBadge type={mv.movementType} /></td>
                    <td className="num">{formatNumber(mv.previousQuantity)}</td>
                    <td
                      className="num"
                      style={{
                        fontWeight: 600,
                        color: mv.quantityChange >= 0 ? 'var(--success)' : 'var(--danger)',
                      }}
                    >
                      {mv.quantityChange >= 0 ? `+${mv.quantityChange}` : mv.quantityChange}
                    </td>
                    <td className="num" style={{ fontWeight: 600 }}>{formatNumber(mv.resultingQuantity)}</td>
                    <td className="mono">{mv.reference || '—'}</td>
                    <td style={{ maxWidth: 240 }}>{mv.reason || '—'}</td>
                    <td>{mv.user?.name || 'System'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination">
          <span>
            Showing <strong>{movements.length}</strong> of <strong>{formatNumber(pagination.total)}</strong> movement(s)
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={14} />
              <span>Prev</span>
            </button>
            <span style={{ padding: '0 8px' }}>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      <StockMovementModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        products={products}
        onSaved={() => {
          loadMovements();
          loadProducts();
        }}
      />
    </>
  );
}
