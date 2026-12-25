import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  DollarSign,
  Package,
  PackageX,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client.js';
import { MovementTypeBadge, StockStatusBadge } from '../components/StatusBadge.jsx';
import { StockMovementModal } from '../components/StockMovementModal.jsx';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/format.js';

const CATEGORY_COLORS = ['#2563eb', '#0d9488', '#6366f1', '#f59e0b', '#ec4899', '#14b8a6', '#64748b', '#8b5cf6'];

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restockProduct, setRestockProduct] = useState(null);

  const loadSummary = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/dashboard/summary');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
        <span>Loading inventory metrics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger">
        {error}
        <button type="button" className="btn btn-secondary btn-sm" style={{ marginLeft: 'auto' }} onClick={loadSummary}>
          Retry
        </button>
      </div>
    );
  }

  const metrics = data?.metrics || {};
  const trend = data?.movementTrend || [];
  const categories = data?.categoryBreakdown || [];
  const lowStockItems = data?.lowStockItems || [];
  const recentMovements = data?.recentMovements || [];

  return (
    <>
      <div className="page-header">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>Inventory Overview</h2>
          <p className="page-subtitle">
            Monitor stock health, warehouse valuation, and recent movement activity.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={loadSummary}>
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
          <Link to="/movements" className="btn btn-primary">
            <ArrowLeftRight size={15} />
            <span>Record Movement</span>
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Active Products</div>
            <div className="kpi-value">{formatNumber(metrics.totalProducts)}</div>
            <div className="kpi-meta">{formatNumber(metrics.categoryCount)} categories · {formatNumber(metrics.supplierCount)} suppliers</div>
          </div>
          <span className="kpi-icon blue"><Package size={20} /></span>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Units in Stock</div>
            <div className="kpi-value">{formatNumber(metrics.totalUnits)}</div>
            <div className="kpi-meta">Across all active SKUs</div>
          </div>
          <span className="kpi-icon emerald"><Boxes size={20} /></span>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Inventory Value (Cost)</div>
            <div className="kpi-value">{formatCurrency(metrics.inventoryCostValue)}</div>
            <div className="kpi-meta">Retail: {formatCurrency(metrics.inventoryRetailValue)}</div>
          </div>
          <span className="kpi-icon blue"><DollarSign size={20} /></span>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Attention Needed</div>
            <div className="kpi-value">{formatNumber((metrics.lowStockCount || 0) + (metrics.outOfStockCount || 0))}</div>
            <div className="kpi-meta">
              <span style={{ color: 'var(--warning)', fontWeight: 600 }}>{metrics.lowStockCount || 0} low</span>
              {' · '}
              <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{metrics.outOfStockCount || 0} out of stock</span>
            </div>
          </div>
          <span className={`kpi-icon ${(metrics.outOfStockCount || 0) > 0 ? 'rose' : 'amber'}`}>
            {(metrics.outOfStockCount || 0) > 0 ? <PackageX size={20} /> : <AlertTriangle size={20} />}
          </span>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-dashboard-charts">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Stock Movements (Last 14 Days)</h3>
              <p className="card-description">Units added vs. units removed per day</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 6px 20px rgba(15,23,42,0.08)',
                    fontSize: 12.5,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="stockIn" name="Units In" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="stockOut" name="Units Out" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Units by Category</h3>
              <p className="card-description">Distribution across active inventory</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 300 }}>
            {categories.length === 0 ? (
              <div className="empty-state" style={{ padding: '60px 12px' }}>
                <p>No category stock data yet.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categories} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={104} tick={{ fontSize: 11.5, fill: '#334155' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value) => [formatNumber(value), 'Units']}
                    contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12.5 }}
                  />
                  <Bar dataKey="units" radius={[0, 5, 5, 0]}>
                    {categories.map((entry, idx) => (
                      <Cell key={entry.name} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Low stock & recent movements */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Low & Out-of-Stock Alerts</h3>
              <p className="card-description">Items at or below configured reorder level</p>
            </div>
            <Link to="/products?stockLevel=low" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon"><Boxes size={22} /></span>
              <h3>Stock levels look healthy</h3>
              <p>No active products are currently at or below their reorder level.</p>
            </div>
          ) : (
            <div>
              {lowStockItems.map((item) => (
                <div key={item._id} className="low-stock-row">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <Link to={`/products/${item._id}`} style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {item.name}
                    </Link>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      <span className="mono">{item.sku}</span> · {item.category?.name || 'Uncategorized'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                      {item.quantity} / {item.reorderLevel} {item.unit || 'pcs'}
                    </div>
                    <StockStatusBadge status={item.stockStatus} />
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setRestockProduct(item)}
                  >
                    <Plus size={14} />
                    <span>Restock</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Stock Movements</h3>
              <p className="card-description">Latest auditable warehouse transactions</p>
            </div>
            <Link to="/movements" className="btn btn-secondary btn-sm">
              Full History
            </Link>
          </div>
          {recentMovements.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon"><ArrowLeftRight size={22} /></span>
              <h3>No movements recorded</h3>
              <p>Record stock-in, sales, returns, or adjustments to see them here.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Type</th>
                    <th className="num">Change</th>
                    <th className="num">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {recentMovements.map((mv) => (
                    <tr key={mv._id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{mv.product?.name || 'Removed Product'}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {formatDateTime(mv.timestamp)} · {mv.user?.name || 'System'}
                        </div>
                      </td>
                      <td>
                        <MovementTypeBadge type={mv.movementType} />
                      </td>
                      <td
                        className="num"
                        style={{
                          fontWeight: 600,
                          color: mv.quantityChange >= 0 ? 'var(--success)' : 'var(--danger)',
                        }}
                      >
                        {mv.quantityChange >= 0 ? `+${mv.quantityChange}` : mv.quantityChange}
                      </td>
                      <td className="num" style={{ fontWeight: 600 }}>
                        {mv.resultingQuantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <StockMovementModal
        open={Boolean(restockProduct)}
        onClose={() => setRestockProduct(null)}
        defaultProduct={restockProduct}
        defaultType="in"
        onSaved={loadSummary}
      />
    </>
  );
}
