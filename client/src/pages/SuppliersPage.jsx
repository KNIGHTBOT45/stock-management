import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Mail, MapPin, Phone, Plus, Search, Trash2, Truck } from 'lucide-react';
import { api } from '../api/client.js';
import { Modal } from '../components/Modal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';

const EMPTY_FORM = {
  name: '',
  contactPerson: '',
  email: '',
  phone: '',
  address: '',
  notes: '',
  isActive: true,
};

export function SuppliersPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSuppliers = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/suppliers', { q: debouncedSearch });
      setSuppliers(res.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(supplier) {
    setEditing(supplier);
    setForm({
      name: supplier.name || '',
      contactPerson: supplier.contactPerson || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || '',
      notes: supplier.notes || '',
      isActive: supplier.isActive !== false,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      if (editing) {
        await api.patch(`/suppliers/${editing._id}`, form);
        showToast('Supplier updated.', 'success');
      } else {
        await api.post('/suppliers', form);
        showToast('Supplier added.', 'success');
      }
      setModalOpen(false);
      loadSuppliers();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(supplier) {
    if (!window.confirm(`Delete supplier "${supplier.name}"?`)) return;
    try {
      await api.delete(`/suppliers/${supplier._id}`);
      showToast('Supplier deleted.', 'success');
      loadSuppliers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <>
      <div className="page-header">
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>Suppliers</h2>
          <p className="page-subtitle">Maintain vendor contact details and review associated product lines.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} />
          <span>Add Supplier</span>
        </button>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <div className="card">
        <div className="toolbar">
          <div className="input-icon-wrap toolbar-search">
            <Search size={15} />
            <input
              type="search"
              className="input"
              placeholder="Search supplier name, contact, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-center">
            <div className="spinner" />
            <span>Loading suppliers...</span>
          </div>
        ) : suppliers.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon"><Truck size={22} /></span>
            <h3>No suppliers found</h3>
            <p>Add your vendors so you can associate them with warehouse products.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Contact</th>
                  <th>Address</th>
                  <th className="num">Products</th>
                  <th>Status</th>
                  <th className="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((sup) => (
                  <tr key={sup._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{sup.name}</div>
                      {sup.contactPerson ? (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sup.contactPerson}</div>
                      ) : null}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12.5 }}>
                        {sup.email ? <span><Mail size={12} style={{ verticalAlign: 'middle', marginRight: 5, color: 'var(--text-muted)' }} />{sup.email}</span> : null}
                        {sup.phone ? <span><Phone size={12} style={{ verticalAlign: 'middle', marginRight: 5, color: 'var(--text-muted)' }} />{sup.phone}</span> : null}
                        {!sup.email && !sup.phone ? '—' : null}
                      </div>
                    </td>
                    <td style={{ maxWidth: 260, fontSize: 12.5 }}>
                      {sup.address ? (
                        <span><MapPin size={12} style={{ verticalAlign: 'middle', marginRight: 4, color: 'var(--text-muted)' }} />{sup.address}</span>
                      ) : '—'}
                    </td>
                    <td className="num">
                      <Link to={`/products?supplier=${sup._id}`} style={{ fontWeight: 600, color: 'var(--accent)' }}>
                        {sup.productCount || 0}
                      </Link>
                    </td>
                    <td>
                      <span className={`badge ${sup.isActive !== false ? 'badge-success' : 'badge-neutral'}`}>
                        {sup.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="num">
                      <div className="row-actions">
                        <button type="button" className="btn btn-ghost btn-icon" title="Edit supplier" onClick={() => openEdit(sup)}>
                          <Edit2 size={14} />
                        </button>
                        {isAdmin ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            title="Delete supplier"
                            style={{ color: 'var(--danger)' }}
                            onClick={() => handleDelete(sup)}
                          >
                            <Trash2 size={14} />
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
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Supplier' : 'Add Supplier'}
        maxWidth={560}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="sup-form" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Supplier'}
            </button>
          </>
        }
      >
        <form id="sup-form" onSubmit={handleSubmit} className="form-grid">
          {formError ? <div className="alert alert-danger full">{formError}</div> : null}

          <div className="field full">
            <label className="field-label" htmlFor="sup-name">Company Name *</label>
            <input id="sup-name" type="text" className="input" value={form.name} onChange={setField('name')} required />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="sup-contact">Contact Person</label>
            <input id="sup-contact" type="text" className="input" value={form.contactPerson} onChange={setField('contactPerson')} />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="sup-phone">Phone</label>
            <input id="sup-phone" type="text" className="input" value={form.phone} onChange={setField('phone')} />
          </div>

          <div className="field full">
            <label className="field-label" htmlFor="sup-email">Email</label>
            <input id="sup-email" type="email" className="input" value={form.email} onChange={setField('email')} />
          </div>

          <div className="field full">
            <label className="field-label" htmlFor="sup-address">Address</label>
            <input id="sup-address" type="text" className="input" value={form.address} onChange={setField('address')} />
          </div>

          <div className="field full">
            <label className="field-label" htmlFor="sup-notes">Notes</label>
            <textarea id="sup-notes" className="textarea" value={form.notes} onChange={setField('notes')} />
          </div>

          {editing ? (
            <div className="field full">
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                />
                <span>Supplier is active</span>
              </label>
            </div>
          ) : null}
        </form>
      </Modal>
    </>
  );
}
