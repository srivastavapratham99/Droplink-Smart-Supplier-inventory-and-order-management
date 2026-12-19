const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { protect } = require('../middleware');

const router = express.Router();

const VALID_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

/**
 * Helper to restore stock for all items in an order (used on rollback or cancellation).
 */
async function restoreInventoryForItems(items) {
  for (const item of items) {
    const prod = await Product.findByIdAndUpdate(
      item.product,
      { $inc: { stock: item.qty } },
      { new: true }
    );
    if (prod && prod.manageStock && prod.stock > 0 && prod.status === 'out_of_stock') {
      prod.status = 'active';
      await prod.save();
    }
  }
}

/**
 * @route   POST /api/orders
 * @desc    Create a new dropshipping order and deduct product stock
 * @access  Private (Retailer / User / Admin / Supplier)
 */
router.post('/', protect, async (req, res) => {
  const decrementedItems = [];

  try {
    const {
      items,
      customerName,
      customerPhone = '',
      customerEmail = '',
      shippingAddress,
      retailerStore,
      notes = '',
      paymentStatus = 'Paid',
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one order item is required' });
    }

    if (!customerName || !customerName.trim()) {
      return res.status(400).json({ success: false, message: 'Customer name is required' });
    }

    if (!shippingAddress || !shippingAddress.trim()) {
      return res.status(400).json({ success: false, message: 'Shipping address is required' });
    }

    const orderItems = [];
    const supplierSet = new Set();
    let totalAmount = 0;

    for (const rawItem of items) {
      const productId = rawItem.productId || rawItem.product;
      const qty = Number(rawItem.qty);

      if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
        await restoreInventoryForItems(decrementedItems);
        return res.status(400).json({ success: false, message: 'Invalid product ID in order items' });
      }

      if (!Number.isInteger(qty) || qty < 1) {
        await restoreInventoryForItems(decrementedItems);
        return res.status(400).json({ success: false, message: 'Item quantity must be a positive integer' });
      }

      const product = await Product.findById(productId);
      if (!product) {
        await restoreInventoryForItems(decrementedItems);
        return res.status(404).json({ success: false, message: `Product ${productId} not found` });
      }

      if (product.status === 'discontinued' || product.status === 'inactive') {
        await restoreInventoryForItems(decrementedItems);
        return res.status(400).json({
          success: false,
          message: `Product "${product.name}" is currently unavailable for ordering`,
        });
      }

      // Atomic stock decrement when manageStock is enabled
      let updatedProduct;
      if (product.manageStock) {
        updatedProduct = await Product.findOneAndUpdate(
          { _id: product._id, stock: { $gte: qty } },
          { $inc: { stock: -qty, orderCount: 1 } },
          { new: true }
        );
        if (!updatedProduct) {
          await restoreInventoryForItems(decrementedItems);
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for "${product.name}". Available: ${product.stock}`,
          });
        }
        if (updatedProduct.stock === 0 && updatedProduct.status === 'active') {
          updatedProduct.status = 'out_of_stock';
          await updatedProduct.save();
        }
      } else {
        updatedProduct = await Product.findByIdAndUpdate(
          product._id,
          { $inc: { orderCount: 1 } },
          { new: true }
        );
      }

      decrementedItems.push({ product: product._id, qty });

      const unitPrice = Number(product.basePrice) || 0;
      const costPrice = Number(product.costPrice) || 0;
      const subtotal = unitPrice * qty;
      totalAmount += subtotal;

      const supplierId = product.supplier;
      if (supplierId) {
        supplierSet.add(String(supplierId));
      }

      const primaryImage =
        (product.images && product.images[0]?.url) || product.imageUrl || '';

      orderItems.push({
        product: product._id,
        supplier: supplierId,
        name: product.name,
        sku: product.sku || '',
        imageUrl: primaryImage,
        qty,
        unitPrice,
        costPrice,
        subtotal,
      });
    }

    const order = await Order.create({
      retailer: req.user._id || req.user.id,
      retailerStore: retailerStore || req.user.storeName || req.user.name || 'Direct Store',
      suppliers: Array.from(supplierSet),
      items: orderItems,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      shippingAddress: shippingAddress.trim(),
      notes: notes.trim(),
      totalAmount,
      paymentStatus: ['Pending', 'Paid', 'Refunded'].includes(paymentStatus) ? paymentStatus : 'Paid',
      status: 'Pending',
    });

    const populated = await Order.findById(order._id)
      .populate('retailer', 'name email storeName storePlatform')
      .populate('suppliers', 'name email companyName');

    return res.status(201).json({
      success: true,
      message: `Order ${order.orderNumber} placed successfully`,
      data: populated,
    });
  } catch (error) {
    if (decrementedItems.length > 0) {
      await restoreInventoryForItems(decrementedItems).catch(() => {});
    }
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   GET /api/orders
 * @desc    Get orders scoped by user role (Admin: all, Supplier: orders with their products, Retailer/User: own orders)
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    const { status, search } = req.query;
    const userId = req.user._id || req.user.id;
    const role = req.user.role;

    const filter = {};
    if (role === 'supplier') {
      filter.suppliers = userId;
    } else if (role !== 'admin') {
      filter.retailer = userId;
    }

    if (status && status !== 'All' && VALID_STATUSES.includes(status)) {
      filter.status = status;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { orderNumber: regex },
        { customerName: regex },
        { retailerStore: regex },
        { trackingNumber: regex },
      ];
    }

    const orders = await Order.find(filter)
      .populate('retailer', 'name email storeName storePlatform')
      .populate('suppliers', 'name email companyName')
      .sort({ createdAt: -1 });

    // Compute stats across all orders visible to this user (without status filter)
    const baseFilter = {};
    if (role === 'supplier') {
      baseFilter.suppliers = userId;
    } else if (role !== 'admin') {
      baseFilter.retailer = userId;
    }
    const allVisibleOrders = await Order.find(baseFilter).select('status totalAmount');

    const stats = {
      total: allVisibleOrders.length,
      pending: allVisibleOrders.filter((o) => o.status === 'Pending').length,
      processing: allVisibleOrders.filter((o) => o.status === 'Processing').length,
      shipped: allVisibleOrders.filter((o) => o.status === 'Shipped').length,
      delivered: allVisibleOrders.filter((o) => o.status === 'Delivered').length,
      cancelled: allVisibleOrders.filter((o) => o.status === 'Cancelled').length,
      totalRevenue: allVisibleOrders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0),
    };

    return res.status(200).json({
      success: true,
      count: orders.length,
      stats,
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   GET /api/orders/:id
 * @desc    Get single order by ID or orderNumber
 * @access  Private
 */
router.get('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { orderNumber: id };

    const order = await Order.findOne(query)
      .populate('retailer', 'name email storeName storePlatform')
      .populate('suppliers', 'name email companyName');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const userId = String(req.user._id || req.user.id);
    const isAdmin = req.user.role === 'admin';
    const isOwner = String(order.retailer?._id || order.retailer) === userId;
    const isOrderSupplier = order.suppliers.some(
      (s) => String(s?._id || s) === userId
    );

    if (!isAdmin && !isOwner && !isOrderSupplier) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this order' });
    }

    return res.status(200).json({ success: true, data: order });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   PATCH /api/orders/:id/status
 * @desc    Update order status and tracking info (Supplier/Admin fulfill; Retailer can cancel Pending order)
 * @access  Private
 */
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status, trackingNumber, carrier } = req.body;

    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const userId = String(req.user._id || req.user.id);
    const role = req.user.role;
    const isAdmin = role === 'admin';
    const isOwner = String(order.retailer) === userId;
    const isOrderSupplier = order.suppliers.some((s) => String(s) === userId);

    if (isAdmin || (role === 'supplier' && isOrderSupplier)) {
      // Suppliers & Admins can update any fulfillment status
    } else if (isOwner && status === 'Cancelled') {
      if (order.status !== 'Pending') {
        return res.status(400).json({
          success: false,
          message: 'Only Pending orders can be cancelled by the retailer',
        });
      }
    } else {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this order status',
      });
    }

    const previousStatus = order.status;

    if (status === 'Cancelled' && previousStatus !== 'Cancelled') {
      await restoreInventoryForItems(order.items);
      order.cancelledAt = new Date();
      if (order.paymentStatus === 'Paid') {
        order.paymentStatus = 'Refunded';
      }
    }

    if (status === 'Shipped') {
      order.shippedAt = order.shippedAt || new Date();
    }
    if (status === 'Delivered') {
      order.deliveredAt = order.deliveredAt || new Date();
    }

    order.status = status;
    if (trackingNumber !== undefined) order.trackingNumber = String(trackingNumber).trim();
    if (carrier !== undefined) order.carrier = String(carrier).trim();

    await order.save();

    const populated = await Order.findById(order._id)
      .populate('retailer', 'name email storeName storePlatform')
      .populate('suppliers', 'name email companyName');

    return res.status(200).json({
      success: true,
      message: `Order ${order.orderNumber} updated to ${status}`,
      data: populated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
