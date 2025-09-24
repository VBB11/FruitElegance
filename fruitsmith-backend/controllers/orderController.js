const Order = require('../models/Order');
const Product = require('../models/Products');
const mongoose = require('mongoose');

const createOrderItemsSnapshot = async (cartItems) => {
  const productIds = cartItems.map(item => item._id);
  const products = await Product.find({ '_id': { $in: productIds } });

  return cartItems.map(cartItem => {
    const product = products.find(p => String(p._id) === String(cartItem._id));
    if (!product) {
      throw new Error(`Product with ID ${cartItem._id} not found.`);
    }
    return {
      productId: product._id,
      name: product.name,
      price: product.price,
      qty: cartItem.qty,
      image: product.image,
    };
  });
};

exports.createOrder = async (req, res) => {
  try {
    const { cart, shippingAddress, totalAmount } = req.body;
    const userId = req.user._id;

    if (!cart || cart.length === 0) {
      return res.status(400).json({ error: 'Cart is empty.' });
    }

    const orderItems = await createOrderItemsSnapshot(cart);

    const newOrder = new Order({
      userId,
      items: orderItems,
      shippingAddress,
      totalAmount,
      status: 'Processing',
      // You can add paymentInfo here when you integrate a payment gateway
    });

    const savedOrder = await newOrder.save();
    res.status(201).json(savedOrder);
  } catch (err) {
    console.error('Error creating order:', err);
    res.status(500).json({ error: 'Failed to create order.' });
  }
};

exports.getOrders = async (req, res) => {
  try {
    const userId = req.user._id;
    const orders = await Order.find({ userId }).sort({ orderDate: -1 });
    res.json(orders);
  } catch (err) {
    console.error('Error fetching orders:', err);
    res.status(500).json({ error: 'Failed to fetch orders.' });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const userId = req.user._id;
    const order = await Order.findOne({ _id: req.params.id, userId });

    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    res.json(order);
  } catch (err) {
    console.error('Error fetching order:', err);
    res.status(500).json({ error: 'Failed to fetch order.' });
  }
};