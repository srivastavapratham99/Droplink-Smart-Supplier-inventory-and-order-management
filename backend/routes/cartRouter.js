const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { protect } = require('../middleware');

function getValidUserId(req) {
  const raw = req.user?._id || req.user?.id;
  if (!raw) return null;
  const str = raw.toString();
  return mongoose.Types.ObjectId.isValid(str) ? new mongoose.Types.ObjectId(str) : null;
}

/**
 * @route   GET /api/cart
 * @desc    Get authenticated user's cart
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    const userId = getValidUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Valid user authentication required' });
    }

    let cart = await Cart.findOne({ user: userId }).populate(
      'items.product',
      'name sku basePrice costPrice stock status imageUrl images supplier'
    );

    if (!cart) {
      cart = await Cart.create({ user: userId, items: [] });
    }

    res.status(200).json({
      success: true,
      data: cart,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   POST /api/cart/items
 * @desc    Add a product to cart or increment quantity
 * @access  Private
 */
router.post('/items', protect, async (req, res) => {
  try {
    const userId = getValidUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Valid user authentication required' });
    }

    const { productId, quantity = 1 } = req.body;
    const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1);

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ success: false, message: 'Valid productId is required' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.manageStock && product.stock <= 0) {
      return res.status(400).json({ success: false, message: 'Product is currently out of stock' });
    }

    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = new Cart({ user: userId, items: [] });
    }

    const existingItem = cart.items.find(
      (item) => item.product.toString() === product._id.toString()
    );

    const newQuantity = (existingItem ? existingItem.quantity : 0) + qtyToAdd;
    if (product.manageStock && newQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} unit(s) available in stock`,
      });
    }

    const primaryImage = product.imageUrl || product.images?.[0]?.url || '';

    if (existingItem) {
      existingItem.quantity = newQuantity;
      existingItem.price = product.basePrice;
      existingItem.costPrice = product.costPrice || 0;
      existingItem.imageUrl = primaryImage;
      existingItem.name = product.name;
    } else {
      cart.items.push({
        product: product._id,
        supplier: product.supplier || null,
        name: product.name,
        sku: product.sku || '',
        price: product.basePrice,
        costPrice: product.costPrice || 0,
        imageUrl: primaryImage,
        quantity: qtyToAdd,
      });
    }

    await cart.save();

    res.status(200).json({
      success: true,
      message: `${product.name} added to cart`,
      data: cart,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * @route   PATCH /api/cart/items/:productId
 * @desc    Set item quantity in cart (0 removes the item)
 * @access  Private
 */
router.patch('/items/:productId', protect, async (req, res) => {
  try {
    const userId = getValidUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Valid user authentication required' });
    }

    const { productId } = req.params;
    const quantity = parseInt(req.body.quantity, 10);

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid productId' });
    }
    if (Number.isNaN(quantity) || quantity < 0) {
      return res.status(400).json({ success: false, message: 'Quantity must be 0 or greater' });
    }

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    const itemIndex = cart.items.findIndex((i) => i.product.toString() === productId);
    if (itemIndex === -1) {
      return res.status(404).json({ success: false, message: 'Item not found in cart' });
    }

    if (quantity === 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      const product = await Product.findById(productId);
      if (product && product.manageStock && quantity > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Only ${product.stock} unit(s) available in stock`,
        });
      }
      cart.items[itemIndex].quantity = quantity;
    }

    await cart.save();

    res.status(200).json({
      success: true,
      message: 'Cart updated',
      data: cart,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * @route   DELETE /api/cart/items/:productId
 * @desc    Remove a specific item from cart
 * @access  Private
 */
router.delete('/items/:productId', protect, async (req, res) => {
  try {
    const userId = getValidUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Valid user authentication required' });
    }

    const { productId } = req.params;
    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    await cart.save();

    res.status(200).json({
      success: true,
      message: 'Item removed from cart',
      data: cart,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   DELETE /api/cart
 * @desc    Clear all items from the authenticated user's cart
 * @access  Private
 */
router.delete('/', protect, async (req, res) => {
  try {
    const userId = getValidUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Valid user authentication required' });
    }

    const cart = await Cart.findOneAndUpdate(
      { user: userId },
      { $set: { items: [] } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Cart cleared',
      data: cart || { user: userId, items: [], totalItems: 0, subtotal: 0 },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @route   POST /api/cart/checkout
 * @desc    Convert cart items into an Order, update product stock, and clear cart
 * @access  Private
 */
router.post('/checkout', protect, async (req, res) => {
  try {
    const userId = getValidUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Valid user authentication required' });
    }

    const { customerName, customerPhone = '', shippingAddress, retailerStore, notes = '', items: clientItems } =
      req.body;

    if (!customerName || !shippingAddress) {
      return res.status(400).json({
        success: false,
        message: 'Customer name and shipping address are required to place an order',
      });
    }

    let cart = await Cart.findOne({ user: userId });
    const sourceItems =
      cart && cart.items.length > 0
        ? cart.items
        : Array.isArray(clientItems)
        ? clientItems
        : [];

    if (sourceItems.length === 0) {
      return res.status(400).json({ success: false, message: 'Your cart is empty' });
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const entry of sourceItems) {
      const prodId = entry.product || entry._id;
      const qty = Math.max(1, parseInt(entry.quantity || entry.qty, 10) || 1);

      if (!prodId || !mongoose.Types.ObjectId.isValid(prodId)) {
        continue;
      }

      const product = await Product.findById(prodId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product "${entry.name || prodId}" is no longer available`,
        });
      }

      if (product.manageStock && product.stock < qty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name}" (available: ${product.stock})`,
        });
      }

      const unitPrice = Number(product.basePrice) || 0;
      totalAmount += unitPrice * qty;

      orderItems.push({
        product: product._id,
        supplier: product.supplier || null,
        name: product.name,
        sku: product.sku || '',
        price: unitPrice,
        qty,
        imageUrl: product.imageUrl || product.images?.[0]?.url || '',
      });

      if (product.manageStock) {
        product.stock = Math.max(0, product.stock - qty);
        if (product.stock === 0) {
          product.status = 'out_of_stock';
        }
      }
      product.orderCount = (product.orderCount || 0) + qty;
      await product.save();
    }

    if (orderItems.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid products found to checkout' });
    }

    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;
    const order = await Order.create({
      orderNumber,
      user: userId,
      retailerStore: retailerStore || req.user.storeName || req.user.name || 'Droplink Direct',
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      shippingAddress: shippingAddress.trim(),
      notes: notes.trim(),
      items: orderItems,
      totalAmount,
      status: 'Pending',
    });

    if (cart) {
      cart.items = [];
      await cart.save();
    }

    res.status(201).json({
      success: true,
      message: `Order ${orderNumber} placed successfully`,
      data: order,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
