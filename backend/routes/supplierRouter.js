const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Supplier = require('../models/Supplier');
const User = require('../models/User');
const Product = require('../models/Product');
const { protect, supplierOrAdmin, adminOnly } = require('../middleware');

const ALLOWED_PROFILE_FIELDS = [
  'businessName',
  'ownerName',
  'email',
  'phone',
  'businessType',
  'description',
  'logoUrl',
  'categories',
  'gstNumber',
  'panNumber',
  'registrationNumber',
  'warehouseAddress',
  'dispatchSlaHours',
  'supportsWhiteLabel',
  'minOrderValue',
  'bankDetails',
];

function pickAllowedFields(source, allowedKeys) {
  const result = {};
  for (const key of allowedKeys) {
    if (source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

async function computeSupplierCatalogStats(supplierUserId) {
  const objectId = mongoose.Types.ObjectId.isValid(supplierUserId)
    ? new mongoose.Types.ObjectId(supplierUserId)
    : supplierUserId;

  const [summary] = await Product.aggregate([
    { $match: { supplier: objectId } },
    {
      $group: {
        _id: null,
        totalProducts: { $sum: 1 },
        activeProducts: {
          $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
        },
        outOfStockProducts: {
          $sum: {
            $cond: [
              { $or: [{ $eq: ['$status', 'out_of_stock'] }, { $eq: ['$stock', 0] }] },
              1,
              0,
            ],
          },
        },
        lowStockProducts: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$manageStock', true] },
                  { $gt: ['$stock', 0] },
                  { $lte: ['$stock', '$lowStockThreshold'] },
                ],
              },
              1,
              0,
            ],
          },
        },
        totalStockUnits: { $sum: '$stock' },
        totalOrders: { $sum: '$orderCount' },
        estimatedInventoryValue: { $sum: { $multiply: ['$basePrice', '$stock'] } },
      },
    },
  ]);

  return (
    summary || {
      totalProducts: 0,
      activeProducts: 0,
      outOfStockProducts: 0,
      lowStockProducts: 0,
      totalStockUnits: 0,
      totalOrders: 0,
      estimatedInventoryValue: 0,
    }
  );
}

/**
 * @route   GET /api/suppliers
 * @desc    List public verified suppliers with search, category, and pagination
 * @access  Public
 */
router.get('/', async (req, res) => {
  try {
    const {
      search,
      category,
      businessType,
      city,
      page = 1,
      limit = 20,
      sort = '-rating.average',
    } = req.query;

    const query = {
      isActive: true,
      verificationStatus: 'verified',
    };

    if (search) {
      query.$text = { $search: search };
    }
    if (category) {
      query.categories = category;
    }
    if (businessType) {
      query.businessType = businessType;
    }
    if (city) {
      query['warehouseAddress.city'] = { $regex: city, $options: 'i' };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [suppliers, total] = await Promise.all([
      Supplier.find(query)
        .select('-bankDetails -panNumber -gstNumber -registrationNumber -rejectionReason')
        .populate('user', 'name email companyName isVerifiedSupplier rating')
        .sort(sort)
        .skip(skip)
        .limit(limitNum),
      Supplier.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: suppliers.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: suppliers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   GET /api/suppliers/admin/all
 * @desc    List all suppliers (all statuses) for Admin governance
 * @access  Private (Admin Only)
 */
router.get('/admin/all', protect, adminOnly, async (req, res) => {
  try {
    const { verificationStatus, isActive, search, page = 1, limit = 50 } = req.query;

    const query = {};
    if (verificationStatus && verificationStatus !== 'all') {
      query.verificationStatus = verificationStatus;
    }
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    if (search) {
      query.$or = [
        { businessName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { ownerName: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [suppliers, total] = await Promise.all([
      Supplier.find(query)
        .populate('user', 'name email role status isVerifiedSupplier')
        .sort('-createdAt')
        .skip(skip)
        .limit(limitNum),
      Supplier.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: suppliers.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: suppliers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   GET /api/suppliers/me
 * @desc    Get current authenticated supplier's own profile & catalog summary
 * @access  Private (Supplier / Admin)
 */
router.get('/me', protect, supplierOrAdmin, async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const supplier = await Supplier.findOne({ user: userId }).populate(
      'user',
      'name email role companyName isVerifiedSupplier status'
    );

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier profile not found. Complete onboarding to create your supplier profile.',
      });
    }

    const catalogStats = await computeSupplierCatalogStats(userId);

    res.status(200).json({
      success: true,
      data: supplier,
      catalogStats,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   GET /api/suppliers/me/dashboard
 * @desc    Get live inventory & fulfillment overview for the logged-in supplier
 * @access  Private (Supplier / Admin)
 */
router.get('/me/dashboard', protect, supplierOrAdmin, async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const [supplier, catalogStats, recentProducts] = await Promise.all([
      Supplier.findOne({ user: userId }).select('-bankDetails'),
      computeSupplierCatalogStats(userId),
      Product.find({ supplier: userId })
        .select('name sku basePrice stock lowStockThreshold status isApproved updatedAt')
        .sort('-updatedAt')
        .limit(5),
    ]);

    res.status(200).json({
      success: true,
      data: {
        supplier: supplier || null,
        catalogStats,
        recentProducts,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   POST /api/suppliers/onboard
 * @desc    Create a supplier profile for the authenticated user
 * @access  Private
 */
router.post('/onboard', protect, async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const existingSupplier = await Supplier.findOne({ user: userId });
    if (existingSupplier) {
      return res.status(400).json({
        success: false,
        message: 'A supplier profile already exists for this account',
      });
    }

    const payload = pickAllowedFields(req.body, ALLOWED_PROFILE_FIELDS);

    if (!payload.businessName) {
      payload.businessName = req.user.companyName || req.user.name || '';
    }
    if (!payload.email) {
      payload.email = req.user.email || '';
    }
    if (!payload.ownerName) {
      payload.ownerName = req.user.name || '';
    }

    if (!payload.businessName || !payload.email) {
      return res.status(400).json({
        success: false,
        message: 'Business name and email are required to create a supplier profile',
      });
    }

    const supplier = await Supplier.create({
      ...payload,
      user: userId,
      verificationStatus: req.user.role === 'admin' ? 'verified' : 'pending',
      verifiedAt: req.user.role === 'admin' ? new Date() : null,
    });

    // Keep linked User record metadata in sync
    await User.findByIdAndUpdate(userId, {
      companyName: supplier.businessName,
      ...(supplier.phone ? { phone: supplier.phone } : {}),
    }).catch(() => null);

    res.status(201).json({
      success: true,
      message: 'Supplier profile created and submitted for verification',
      data: supplier,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * @route   PUT /api/suppliers/me
 * @desc    Update authenticated supplier's own business profile
 * @access  Private (Supplier / Admin)
 */
router.put('/me', protect, supplierOrAdmin, async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const updates = pickAllowedFields(req.body, ALLOWED_PROFILE_FIELDS);

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid supplier profile fields provided for update',
      });
    }

    const supplier = await Supplier.findOneAndUpdate(
      { user: userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier profile not found' });
    }

    if (updates.businessName || updates.phone) {
      await User.findByIdAndUpdate(userId, {
        ...(updates.businessName ? { companyName: updates.businessName } : {}),
        ...(updates.phone ? { phone: updates.phone } : {}),
      }).catch(() => null);
    }

    res.status(200).json({
      success: true,
      message: 'Supplier profile updated successfully',
      data: supplier,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * @route   PATCH /api/suppliers/:id/verify
 * @desc    Approve, reject, or suspend a supplier profile and sync linked User status
 * @access  Private (Admin Only)
 */
router.patch('/:id/verify', protect, adminOnly, async (req, res) => {
  try {
    const { verificationStatus, rejectionReason = '', isActive } = req.body;
    const allowedStatuses = ['pending', 'under_review', 'verified', 'rejected', 'suspended'];

    if (!verificationStatus || !allowedStatuses.includes(verificationStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid verificationStatus. Allowed values: ${allowedStatuses.join(', ')}`,
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid supplier ID' });
    }

    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier profile not found' });
    }

    supplier.verificationStatus = verificationStatus;
    supplier.rejectionReason = verificationStatus === 'rejected' ? rejectionReason : '';

    if (verificationStatus === 'verified') {
      supplier.verifiedAt = new Date();
      supplier.verifiedBy = req.user._id || req.user.id;
      supplier.isActive = isActive !== undefined ? Boolean(isActive) : true;
    } else if (verificationStatus === 'suspended') {
      supplier.isActive = false;
    } else if (isActive !== undefined) {
      supplier.isActive = Boolean(isActive);
    }

    await supplier.save();

    // Sync verification state onto the linked User account
    const userStatus =
      verificationStatus === 'suspended'
        ? 'suspended'
        : verificationStatus === 'verified'
        ? 'active'
        : 'pending_approval';

    await User.findByIdAndUpdate(supplier.user, {
      isVerifiedSupplier: verificationStatus === 'verified',
      status: userStatus,
    }).catch(() => null);

    res.status(200).json({
      success: true,
      message: `Supplier verification status updated to ${verificationStatus}`,
      data: supplier,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * @route   GET /api/suppliers/:idOrSlug
 * @desc    Get public supplier storefront profile and approved product preview
 * @access  Public
 */
router.get('/:idOrSlug', async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrSlug);
    const query = isObjectId ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };

    const supplier = await Supplier.findOne(query)
      .select('-bankDetails -panNumber -gstNumber -registrationNumber -rejectionReason')
      .populate('user', 'name companyName isVerifiedSupplier rating');

    if (!supplier || !supplier.isActive || supplier.verificationStatus !== 'verified') {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    const products = await Product.find({
      supplier: supplier.user?._id || supplier.user,
      status: 'active',
      isApproved: true,
    })
      .select('name slug category basePrice compareAtPrice stock imageUrl rating')
      .sort('-createdAt')
      .limit(24);

    res.status(200).json({
      success: true,
      data: supplier,
      products,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   DELETE /api/suppliers/:id
 * @desc    Delete a supplier profile
 * @access  Private (Admin Only)
 */
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid supplier ID' });
    }

    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier profile not found' });
    }

    await supplier.deleteOne();

    await User.findByIdAndUpdate(supplier.user, {
      isVerifiedSupplier: false,
    }).catch(() => null);

    res.status(200).json({
      success: true,
      message: 'Supplier profile deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
