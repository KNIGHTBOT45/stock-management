import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { Modal } from './Modal.jsx';

export function ProductFormModal({ open, onClose, product = null, categories = [], suppliers = [], onSaved }) {
  const { showToast } = useToast();
  const isEditing = Boolean(product?._id);

  const [form, setForm] = useState({
    sku: '',
    name: '',
    description: '',
    category: '',
    supplier: '',
    costPrice: '',
    sellingPrice: '',
    quantity: '0',
    reorderLevel: '10',
    unit: 'pcs',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (product) {
      setForm({
        sku: product.sku || '',
        name: product.name || '',
        description: product.description || '',
        category: product.category?._id || product.category || '',
        supplier: product.supplier?._id || product.supplier || '',
        costPrice: String(product.costPrice ?? ''),
        sellingPrice: String(product.sellingPrice ?? ''),
        quantity: String(product.quantity ?? 0),
        reorderLevel: String(product.reorderLevel ?? 10),
        unit: product.unit || 'pcs',
      });
    } else {
      setForm({
        sku: '',
        name: '',
        description: '',
        category: categories[0]?._id || '',
        supplier: '',
        costPrice: '',
        sellingPrice: '',
        quantity: '0',
        reorderLevel: '10',
        unit: 'pcs',
      });
    }
  }, [open, product, categories]);

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const payload = {
      sku: form.sku.trim().toUpperCase(),
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      supplier: form.supplier || null,
      costPrice: Number(form.costPrice),
      sellingPrice: Number(form.sellingPrice),
      reorderLevel: Number.parseInt(form.reorderLevel, 10),
      unit: form.unit.trim() || 'pcs',
    };

    if (!isEditing) {
      payload.quantity = Number.parseInt(form.quantity, 10) || 0;
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        await api.patch(`/products/${product._id}`, payload);
        showToast('Product updated.', 'success');
      } else {
        await api.post('/products', payload);
        showToast('Product created.', 'success');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? `Edit Product — ${product.sku}` : 'Add New Product'}
      maxWidth={640}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="product-form" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Product'}
          </button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="form-grid">
        {error ? <div className="alert alert-danger full">{error}</div> : null}

        <div className="field">
          <label className="field-label" htmlFor="p-sku">SKU *</label>
          <input
            id="p-sku"
            type="text"
            className="input mono"
            placeholder="e.g., EL-SCAN-101"
            value={form.sku}
            onChange={setField('sku')}
            required
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="p-unit">Unit</label>
          <input
            id="p-unit"
            type="text"
            className="input"
            placeholder="pcs, rolls, boxes"
            value={form.unit}
            onChange={setField('unit')}
          />
        </div>

        <div className="field full">
          <label className="field-label" htmlFor="p-name">Product Name *</label>
          <input
            id="p-name"
            type="text"
            className="input"
            placeholder="Wireless Barcode Scanner"
            value={form.name}
            onChange={setField('name')}
            required
          />
        </div>

        <div className="field full">
          <label className="field-label" htmlFor="p-desc">Description</label>
          <textarea
            id="p-desc"
            className="textarea"
            placeholder="Optional specification, dimensions, or handling notes..."
            value={form.description}
            onChange={setField('description')}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="p-cat">Category *</label>
          <select id="p-cat" className="select" value={form.category} onChange={setField('category')} required>
            <option value="">Select category</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="p-sup">Supplier</label>
          <select id="p-sup" className="select" value={form.supplier} onChange={setField('supplier')}>
            <option value="">No supplier assigned</option>
            {suppliers.map((sup) => (
              <option key={sup._id} value={sup._id}>
                {sup.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="p-cost">Cost Price ($) *</label>
          <input
            id="p-cost"
            type="number"
            min="0"
            step="0.01"
            className="input"
            value={form.costPrice}
            onChange={setField('costPrice')}
            required
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="p-sell">Selling Price ($) *</label>
          <input
            id="p-sell"
            type="number"
            min="0"
            step="0.01"
            className="input"
            value={form.sellingPrice}
            onChange={setField('sellingPrice')}
            required
          />
        </div>

        {!isEditing ? (
          <div className="field">
            <label className="field-label" htmlFor="p-qty">Opening Quantity</label>
            <input
              id="p-qty"
              type="number"
              min="0"
              step="1"
              className="input"
              value={form.quantity}
              onChange={setField('quantity')}
            />
          </div>
        ) : (
          <div className="field">
            <span className="field-label">Current Quantity</span>
            <input type="text" className="input" value={`${product.quantity} ${product.unit || 'pcs'}`} disabled />
            <span className="field-hint">Use Stock Movements to adjust quantities for audit tracking.</span>
          </div>
        )}

        <div className="field">
          <label className="field-label" htmlFor="p-reorder">Reorder Level *</label>
          <input
            id="p-reorder"
            type="number"
            min="0"
            step="1"
            className="input"
            value={form.reorderLevel}
            onChange={setField('reorderLevel')}
            required
          />
        </div>
      </form>
    </Modal>
  );
}
