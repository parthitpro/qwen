const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const redis = require('redis');
const Stripe = require('stripe');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Socket.io setup for real-time notifications
const io = new Server(server, {
  cors: {
    origin: process.env.STOREFRONT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// Redis client for inventory locking
const redisClient = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

// Stripe initialization
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

// Middleware
app.use(cors());
app.use(express.json());

// Redis connection
redisClient.on('error', (err) => console.error('Redis Client Error', err));

(async () => {
  await redisClient.connect();
  console.log('Connected to Redis');
})();

// ============================================
// Inventory Locking Mechanism
// ============================================

/**
 * Lock inventory for a product to prevent overselling
 * Uses Redis SETNX for atomic locking
 */
async function lockInventory(productId, quantity, userId) {
  const lockKey = `inventory:lock:${productId}`;
  const stockKey = `inventory:stock:${productId}`;
  
  // Try to acquire lock with expiry (10 minutes)
  const lockAcquired = await redisClient.set(lockKey, userId, {
    NX: true,
    EX: 600, // 10 minutes expiry
  });
  
  if (!lockAcquired) {
    return { success: false, message: 'Product is currently locked by another user' };
  }
  
  // Check available stock
  const currentStock = await redisClient.get(stockKey);
  if (!currentStock || parseInt(currentStock) < quantity) {
    await redisClient.del(lockKey);
    return { success: false, message: 'Insufficient stock' };
  }
  
  // Reserve the stock
  await redisClient.decrBy(stockKey, quantity);
  
  return { 
    success: true, 
    lockKey,
    message: 'Inventory locked successfully' 
  };
}

/**
 * Release inventory lock (e.g., when cart is abandoned)
 */
async function releaseInventory(productId, userId) {
  const lockKey = `inventory:lock:${productId}`;
  const currentLock = await redisClient.get(lockKey);
  
  if (currentLock === userId) {
    await redisClient.del(lockKey);
    return { success: true, message: 'Lock released' };
  }
  
  return { success: false, message: 'Lock not held by this user' };
}

// ============================================
// API Routes
// ============================================

/**
 * POST /api/cart/add
 * Lock inventory when adding to cart
 */
app.post('/api/cart/add', async (req, res) => {
  try {
    const { productId, quantity, userId } = req.body;
    
    if (!productId || !quantity || !userId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const result = await lockInventory(productId, quantity, userId);
    
    if (!result.success) {
      return res.status(409).json(result);
    }
    
    res.json(result);
  } catch (error) {
    console.error('Error locking inventory:', error);
    res.status(500).json({ error: 'Failed to lock inventory' });
  }
});

/**
 * POST /api/cart/release
 * Release inventory lock when removing from cart or checkout cancelled
 */
app.post('/api/cart/release', async (req, res) => {
  try {
    const { productId, userId } = req.body;
    
    if (!productId || !userId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const result = await releaseInventory(productId, userId);
    res.json(result);
  } catch (error) {
    console.error('Error releasing inventory:', error);
    res.status(500).json({ error: 'Failed to release inventory' });
  }
});

/**
 * POST /api/payment/create-intent
 * Create Stripe PaymentIntent for checkout
 */
app.post('/api/payment/create-intent', async (req, res) => {
  try {
    const { amount, currency = 'usd', orderId, vendorAccounts } = req.body;
    
    if (!amount || !orderId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // For multi-vendor orders, we need to handle split payments via Stripe Connect
    // This is a simplified version - in production you'd create transfer groups
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency,
      metadata: { orderId },
      automatic_payment_methods: { enabled: true },
    });
    
    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error) {
    console.error('Error creating payment intent:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

/**
 * POST /api/webhooks/stripe
 * Handle Stripe webhooks for payment events
 */
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  
  let event;
  
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  
  // Handle the event
  switch (event.type) {
    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object;
      
      // Extract order ID from metadata
      const orderId = paymentIntent.metadata.orderId;
      
      console.log(`Payment succeeded for order: ${orderId}`);
      
      // TODO: Update order status to PAID in database
      // TODO: Decrement actual stock in database
      // TODO: Create transfers to vendors (Stripe Connect)
      
      // Emit real-time notification to vendor dashboard
      io.emit('new-order', {
        orderId,
        paymentIntentId: paymentIntent.id,
        amount: paymentIntent.amount,
        timestamp: new Date().toISOString(),
      });
      
      break;
      
    case 'payment_intent.payment_failed':
      const failedPayment = event.data.object;
      console.log(`Payment failed for order: ${failedPayment.metadata.orderId}`);
      
      // TODO: Release inventory locks
      // TODO: Update order status to FAILED
      
      break;
      
    default:
      console.log(`Unhandled event type: ${event.type}`);
  }
  
  res.json({ received: true });
});

// ============================================
// Socket.io Events
// ============================================

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // Vendor joins their room to receive order notifications
  socket.on('vendor-join', (vendorId) => {
    socket.join(`vendor:${vendorId}`);
    console.log(`Vendor ${vendorId} joined`);
  });
  
  // Customer joins their room to receive order updates
  socket.on('customer-join', (customerId) => {
    socket.join(`customer:${customerId}`);
    console.log(`Customer ${customerId} joined`);
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// ============================================
// Health Check
// ============================================

app.get('/health', async (req, res) => {
  try {
    await redisClient.ping();
    res.json({ status: 'healthy', redis: 'connected' });
  } catch (error) {
    res.status(503).json({ status: 'unhealthy', redis: 'disconnected' });
  }
});

// Start server
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Inventory & Payment Service running on port ${PORT}`);
});

module.exports = app;
