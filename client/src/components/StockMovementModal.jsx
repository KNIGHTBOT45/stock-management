import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { MOVEMENT_TYPE_META } from '../utils/format.js';
import { Modal } from './Modal.jsx';

export function StockMovementModal({ open, onClose, products = [], defaultProduct = null, defaultType = 'in', onSaved }) {
  const { showToast } = useToast();
  const [productId, setProductId] = useState('');
  const [movementType, setMovementType] = useState(defaultType);
  const [direction, setDirection] = useState('increase');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setProductId(defaultProduct?._id || products[0]?._id || '');
    setMovementType(defaultType || 'in');
    setDirection('increase');
    setQuantity('1');
    setReason('');
    setReference('');
    setError('');
  }, [open, defaultProduct, defaultType, products]);

  const selectedProduct =
    defaultProduct && defaultProduct._id === productId
      ? defaultProduct
      : products.find((p) => p._id === productId);

  const qtyNumber = Number.parseInt(quantity, 10);
  const effectiveDirection =
    movementType === 'adjustment'
      ? direction
      : MOVEMENT_TYPE_META[movementType]?.defaultDirection || 'increase';

  const projectedQty =
    selectedProduct && Number.isInteger(qtyNumber) && qtyNumber > 0
      ? selectedProduct.quantity + (effectiveDirection === 'increase' ? qtyNumber : -qtyNumber)
      : selectedProduct?.quantity;

  const isNegativeProjection = typeof projectedQty === 'number' && projectedQty < 0;
  const isLowProjection =
    typeof projectedQty === 'number' &&
    selectedProduct &&
    projectedQty >= 0 &&
    projectedQty <= selectedProduct.reorderLevel;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!productId) {
      setError('Please select a product.');
      return;
    }
    if (!Number.isInteger(qtyNumber) || qtyNumber < 1) {
      setError('Quantity must be a positive whole number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/stock-movements', {
        productId,
        movementType,
        quantity: qtyNumber,
        ...(movementType === 'adjustment' ? { direction } : {}),
        reason: reason.trim(),
        reference: reference.trim(),
      });

      if (res.warning) {
        showToast(res.warning, 'warning', 6000);
      } else {
        showToast('Stock movement recorded successfully.', 'success');
      }

      onSaved?.(res);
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
      title="Record Stock Movement"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="stock-movement-form"
            className="btn btn-primary"
            disabled={submitting || isNegativeProjection}
          >
            {submitting ? 'Saving...' : 'Record Movement'}
          </button>
        </>
      }
    >
      <form id="stock-movement-form" onSubmit={handleSubmit} className="form-grid">
        {error ? (
          <div className="alert alert-danger full">{error}</div>
        ) : null}

        <div className="field full">
          <label className="field-label" htmlFor="mv-product">Product</label>
          <select
            id="mv-product"
            className="select"
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            disabled={Boolean(defaultProduct)}
            required
          >
            {defaultProduct ? (
              <option value={defaultProduct._id}>
                {defaultProduct.sku} — {defaultProduct.name} ({defaultProduct.quantity} {defaultProduct.unit || 'pcs'})
              </option>
            ) : (
              products.map((product) => (
                <option key={product._id} value={product._id}>
                  {product.sku} — {product.name} ({product.quantity} {product.unit || 'pcs'})
                </option>
              ))
            )}
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="mv-type">Movement Type</label>
          <select
            id="mv-type"
            className="select"
            value={movementType}
            onChange={(e) => setMovementType(e.target.value)}
          >
            <option value="in">Stock In (+)</option>
            <option value="out">Stock Out (-)</option>
            <option value="return">Customer Return (+)</option>
            <option value="damaged">Damaged / Write-off (-)</option>
            <option value="transfer">Warehouse Transfer (-)</option>
            <option value="adjustment">Inventory Adjustment (±)</option>
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="mv-qty">Quantity</label>
          <input
            id="mv-qty"
            type="number"
            min="1"
            step="1"
            className="input"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />
        </div>

        {movementType === 'adjustment' ? (
          <div className="field full">
            <label className="field-label" htmlFor="mv-dir">Adjustment Direction</label>
            <select
              id="mv-dir"
              className="select"
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
            >
              <option value="increase">Increase stock (+)</option>
              <option value="decrease">Decrease stock (-)</option>
            </select>
          </div>
        ) : null}

        {selectedProduct ? (
          <div
            className={`alert full ${
              isNegativeProjection
                ? 'alert-danger'
                : isLowProjection
                  ? 'alert-warning'
                  : 'alert-info'
            }`}
          >
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Projected Stock:</strong> {selectedProduct.quantity} →{' '}
              <strong>{projectedQty}</strong> {selectedProduct.unit || 'pcs'} (reorder level:{' '}
              {selectedProduct.reorderLevel})
              {isNegativeProjection ? ' — Insufficient stock available.' : null}
              {!isNegativeProjection && isLowProjection
                ? projectedQty === 0
                  ? ' — This will leave the item out of stock.'
                  : ' — At or below reorder level.'
                : null}
            </div>
          </div>
        ) : null}

        <div className="field">
          <label className="field-label" htmlFor="mv-ref">Reference #</label>
          <input
            id="mv-ref"
            type="text"
            className="input"
            placeholder="e.g., PO-2026-450, SO-9012"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="mv-reason">Reason / Notes</label>
          <input
            id="mv-reason"
            type="text"
            className="input"
            placeholder="e.g., Supplier delivery, cycle count"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}
