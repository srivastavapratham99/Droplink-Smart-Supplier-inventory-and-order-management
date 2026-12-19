const mongoose = require('mongoose');

/**
 * SupplierSchema — Mongoose schema for a wholesale supplier profile.
 *
 * Links 1-to-1 with a `User` document (`role: 'supplier'`) and stores
 * business verification, warehouse/SLA configuration, payout details,
 * and catalog performance metrics.
 */
const supplierSchema = new mongoose.Schema(
  {
    // ─── Account Link ────────────────────────────────────────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Linked user account is required'],
      unique: true,
    },

    // ─── Business Identity ───────────────────────────────────────────────────
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      maxlength: [150, 'Business name cannot exceed 150 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    ownerName: {
      type: String,
      default: '',
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Business email is required'],
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    businessType: {
      type: String,
      enum: ['manufacturer', 'wholesaler', 'distributor', 'brand', 'dropshipper'],
      default: 'wholesaler',
    },
    description: {
      type: String,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    logoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    categories: {
      type: [String],
      default: [],
    },

    // ─── Compliance & Registration ───────────────────────────────────────────
    gstNumber: {
      type: String,
      default: '',
      uppercase: true,
      trim: true,
    },
    panNumber: {
      type: String,
      default: '',
      uppercase: true,
      trim: true,
    },
    registrationNumber: {
      type: String,
      default: '',
      trim: true,
    },

    // ─── Warehouse & Fulfillment SLA ─────────────────────────────────────────
    warehouseAddress: {
      street: { type: String, default: '', trim: true },
      city: { type: String, default: '', trim: true },
      state: { type: String, default: '', trim: true },
      postalCode: { type: String, default: '', trim: true },
      country: { type: String, default: 'India', trim: true },
    },
    dispatchSlaHours: {
      type: Number,
      default: 24,
      min: [1, 'Dispatch SLA must be at least 1 hour'],
      max: [168, 'Dispatch SLA cannot exceed 168 hours'],
    },
    supportsWhiteLabel: {
      type: Boolean,
      default: true,
    },
    minOrderValue: {
      type: Number,
      default: 0,
      min: [0, 'Minimum order value cannot be negative'],
    },

    // ─── Settlement / Payout Details (Private) ───────────────────────────────
    bankDetails: {
      accountHolderName: { type: String, default: '', trim: true },
      bankName: { type: String, default: '', trim: true },
      accountNumber: { type: String, default: '', trim: true },
      ifscCode: { type: String, default: '', uppercase: true, trim: true },
      upiId: { type: String, default: '', trim: true },
    },

    // ─── Verification & Status ───────────────────────────────────────────────
    verificationStatus: {
      type: String,
      enum: ['pending', 'under_review', 'verified', 'rejected', 'suspended'],
      default: 'pending',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },

    // ─── Ratings & Performance Metrics ───────────────────────────────────────
    rating: {
      average: { type: Number, default: 5.0, min: 0, max: 5 },
      count: { type: Number, default: 0, min: 0 },
    },
    metrics: {
      totalProducts: { type: Number, default: 0, min: 0 },
      activeProducts: { type: Number, default: 0, min: 0 },
      totalOrdersFulfilled: { type: Number, default: 0, min: 0 },
      onTimeDispatchRate: { type: Number, default: 100, min: 0, max: 100 },
      totalRevenue: { type: Number, default: 0, min: 0 },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtuals
supplierSchema.virtual('isVerified').get(function () {
  return this.verificationStatus === 'verified';
});

// Indexes
supplierSchema.index({ verificationStatus: 1, isActive: 1 });
supplierSchema.index({ categories: 1 });
supplierSchema.index({ businessName: 'text', description: 'text', categories: 'text' });

// Auto-generate unique slug from businessName
supplierSchema.pre('save', function () {
  if (this.isModified('businessName') && !this.slug) {
    const base = this.businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    this.slug = `${base || 'supplier'}-${Date.now().toString(36)}`;
  }
});

const Supplier = mongoose.models.Supplier || mongoose.model('Supplier', supplierSchema);

module.exports = Supplier;
