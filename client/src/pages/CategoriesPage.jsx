import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Plus, Tag, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { Modal } from '../components/Modal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatNumber } from '../utils/format.js';

export function CategoriesPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadCategories = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/categories');
      setCategories(res.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function openCreate() {
    setEditing(null);
    setName('');
    setDescription('');
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(category) {
    setEditing(category);
    setName(category.name);
    setDescription(category.description || '');
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      if (editing) {
        await api.patch(`/categories/${editing._id}`, { name: name.trim(), description: description.trim() });
        showToast('Category updated.', 'success');
      } else {
        await api.post('/categories', { name: name.trim(), description: description.trim() });
        showToast('Category created.', 'success');
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(category) {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    try {
      await api.delete(`/categories/${category._id}`);
      showToast('Category deleted.', 'success');
      loadCategories();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>Product Categories</h2>
          <p className="page-subtitle">Organize inventory SKUs into logical groups for reporting and filtering.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} />
          <span>New Category</span>
        </button>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      {loading ? (
        <div className="loading-center">
          <div className="spinner" />
          <span>Loading categories...</span>
        </div>
      ) : categories.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <span className="empty-state-icon"><Tag size={22} /></span>
            <h3>No categories yet</h3>
            <p>Create categories before adding products to organize your warehouse catalog.</p>
          </div>
        </div>
      ) : (
        <div className="grid-3">
          {categories.map((cat) => (
            <div key={cat._id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700 }}>{cat.name}</h3>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                      {cat.description || 'No description provided.'}
                    </p>
                  </div>
                  <span className="kpi-icon blue" style={{ width: 34, height: 34 }}><Tag size={16} /></span>
                </div>

                <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Link to={`/products?category=${cat._id}`} style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent)' }}>
                    {formatNumber(cat.productCount)} SKU(s) · {formatNumber(cat.totalUnits)} units
                  </Link>
                  <div className="row-actions">
                    <button type="button" className="btn btn-ghost btn-icon" title="Edit category" onClick={() => openEdit(cat)}>
                      <Edit2 size={14} />
                    </button>
                    {isAdmin ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        title="Delete category"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => handleDelete(cat)}
                      >
                        <Trash2 size={14} />
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'New Category'}
        maxWidth={460}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="cat-form" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Category'}
            </button>
          </>
        }
      >
        <form id="cat-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {formError ? <div className="alert alert-danger">{formError}</div> : null}
          <div className="field">
            <label className="field-label" htmlFor="cat-name">Category Name *</label>
            <input id="cat-name" type="text" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="cat-desc">Description</label>
            <textarea id="cat-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </form>
      </Modal>
    </>
  );
}
