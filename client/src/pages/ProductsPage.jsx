import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  Eye,
  Package,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { api } from '../api/client.js';
import { ProductFormModal } from '../components/ProductFormModal.jsx';
import { StockStatusBadge } from '../components/StatusBadge.jsx';
import { StockMovementModal } from '../components/StockMovementModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { exportToCsv, formatCurrency, formatNumber } from '../utils/format.js';

export function ProductsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 });
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const debouncedSearch = useDebounce(search, 280);
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [supplier, setSupplier] = useState(searchParams.get('supplier') || '');
  const [stockLevel, setStockLevel] = useState(searchParams.get('stockLevel') || '');
  const [status, setStatus] = useState(searchParams.get('status') || 'active');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [moveProduct, setMoveProduct] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/suppliers')])
      .then(([catRes, supRes]) => {
        setCategories(catRes.items || []);
        setSuppliers(supRes.items || []);
      })
      .catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/products', {
        q: debouncedSearch,
        category,
        supplier,
        stockLevel,
        status,
        sort,
        page,
        limit: 15,
      });
      setProducts(res.items || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0, limit: 15 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, supplier, stockLevel, status, sort, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    setPage(1);
    const next = {};
    if (debouncedSearch) next.q = debouncedSearch;
    if (category) next.category = category;
    if (supplier) next.supplier = supplier;
    if (stockLevel) next.stockLevel = stockLevel;
    if (status !== 'active') next.status = status;
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, category, supplier, stockLevel, status, setSearchParams]);

  async function handleArchive(product) {
    if (!window.confirm(`Archive "${product.name}" (${product.sku})? Its movement history will be preserved.`)) {
      return;
    }
    try {
      await api.delete(`/products/${product._id}`);
      showToast('Product archived.', 'success');
      loadProducts();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleRestore(product) {
    try {
      await api.patch(`/products/${product._id}`, { status: 'active' });
      showToast('Product restored to active inventory.', 'success');
      loadProducts();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function handleExport() {
    exportToCsv(
      'stockflow-products.csv',
      products.map((p) => ({
        SKU: p.sku,
        Name: p.name,
        Category: p.category?.name || '',
        Supplier: p.supplier?.name || '',
        CostPrice: p.costPrice,
        SellingPrice: p.sellingPrice,
        Quantity: p.quantity,
        Unit: p.unit,
        ReorderLevel: p.reorderLevel,
        StockStatus: p.stockStatus,
        Status: p.status,
      }))
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>Product Catalog</h2>
          <p className="page-subtitle">
            Manage SKUs, pricing, supplier assignments, reorder thresholds, and stock adjustments.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExport} disabled={!products.length}>
            <Download size={15} />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingProduct(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <div className="card">
        <div className="toolbar">
          <div className="input-icon-wrap toolbar-search">
            <Search size={15} />
            <input
              type="search"
              className="input"
              placeholder="Search SKU, product name, description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="select" style={{ width: 'auto', minWidth: 145 }} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>{cat.name}</option>
            ))}
          </select>

          <select className="select" style={{ width: 'auto', minWidth: 145 }} value={supplier} onChange={(e) => setSupplier(e.target.value)}>
            <option value="">All Suppliers</option>
            {suppliers.map((sup) => (
              <option key={sup._id} value={sup._id}>{sup.name}</option>
            ))}
          </select>

          <select className="select" style={{ width: 'auto', minWidth: 130 }} value={stockLevel} onChange={(e) => setStockLevel(e.target.value)}>
            <option value="">All Stock</option>
            <option value="in">In Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>

          <select className="select" style={{ width: 'auto', minWidth: 120 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>

          <select className="select" style={{ width: 'auto', minWidth: 140 }} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest First</option>
            <option value="name_asc">Name (A–Z)</option>
            <option value="sku_asc">SKU (A–Z)</option>
            <option value="qty_asc">Lowest Stock</option>
            <option value="qty_desc">Highest Stock</option>
            <option value="price_desc">Price (High–Low)</option>
            <option value="price_asc">Price (Low–High)</option>
          </select>
        </div>

        {loading ? (
          <div className="loading-center">
            <div className="spinner" />
            <span>Loading products...</span>
          </div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon"><Package size={22} /></span>
            <h3>No products match your filters</h3>
            <p>Try clearing search filters or add your first SKU to inventory.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="num">Cost</th>
                  <th className="num">Selling</th>
                  <th className="num">On Hand</th>
                  <th>Status</th>
                  <th className="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <span className="mono" style={{ fontWeight: 600 }}>{product.sku}</span>
                    </td>
                    <td>
                      <Link to={`/products/${product._id}`} style={{ fontWeight: 600, color: 'var(--accent)' }}>
                        {product.name}
                      </Link>
                      {product.supplier?.name ? (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{product.supplier.name}</div>
                      ) : null}
                    </td>
                    <td>{product.category?.name || '—'}</td>
                    <td className="num">{formatCurrency(product.costPrice)}</td>
                    <td className="num">{formatCurrency(product.sellingPrice)}</td>
                    <td className="num">
                      <strong>{formatNumber(product.quantity)}</strong>{' '}
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{product.unit || 'pcs'}</span>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Reorder ≤ {product.reorderLevel}</div>
                    </td>
                    <td>
                      {product.status === 'archived' ? (
                        <span className="badge badge-neutral">Archived</span>
                      ) : (
                        <StockStatusBadge status={product.stockStatus} />
                      )}
                    </td>
                    <td className="num">
                      <div className="row-actions">
                        <Link
                          to={`/products/${product._id}`}
                          className="btn btn-ghost btn-icon"
                          title="View details"
                          aria-label={`View ${product.name}`}
                        >
                          <Eye size={15} />
                        </Link>
                        {product.status === 'active' ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            title="Adjust stock"
                            aria-label={`Adjust stock for ${product.name}`}
                            onClick={() => setMoveProduct(product)}
                          >
                            <ArrowLeftRight size={15} />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Edit product"
                          aria-label={`Edit ${product.name}`}
                          onClick={() => {
                            setEditingProduct(product);
                            setFormOpen(true);
                          }}
                        >
                          <Edit2 size={15} />
                        </button>
                        {isAdmin && product.status === 'active' ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            title="Archive product"
                            aria-label={`Archive ${product.name}`}
                            onClick={() => handleArchive(product)}
                            style={{ color: 'var(--danger)' }}
                          >
                            <Archive size={15} />
                          </button>
                        ) : null}
                        {isAdmin && product.status === 'archived' ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            title="Restore product"
                            aria-label={`Restore ${product.name}`}
                            onClick={() => handleRestore(product)}
                            style={{ color: 'var(--success)' }}
                          >
                            <RotateCcw size={15} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination">
          <span>
            Showing <strong>{products.length}</strong> of <strong>{formatNumber(pagination.total)}</strong> product(s)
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

      <ProductFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        product={editingProduct}
        categories={categories}
        suppliers={suppliers}
        onSaved={loadProducts}
      />

      <StockMovementModal
        open={Boolean(moveProduct)}
        onClose={() => setMoveProduct(null)}
        defaultProduct={moveProduct}
        defaultType="in"
        onSaved={loadProducts}
      />
    </>
  );
}
