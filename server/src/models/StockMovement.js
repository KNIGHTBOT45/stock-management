import mongoose from 'mongoose';

export const MOVEMENT_TYPES = ['in', 'out', 'adjustment', 'return', 'damaged', 'transfer'];

const stockMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    movementType: {
      type: String,
      enum: MOVEMENT_TYPES,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Movement quantity must be a positive integer.',
      },
    },
    quantityChange: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: 'Quantity change must be an integer.',
      },
    },
    previousQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    resultingQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    reference: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

stockMovementSchema.index({ product: 1, timestamp: -1 });
stockMovementSchema.index({ timestamp: -1 });
stockMovementSchema.index({ movementType: 1, timestamp: -1 });

export const StockMovement = mongoose.model('StockMovement', stockMovementSchema);
