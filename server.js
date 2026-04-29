const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('.')); // Serve static files (HTML, CSS, JS)

// Fallback data storage when MongoDB is not available
let useMongoDB = true;
let users = [];
let foodItems = [
  { _id: '1', name: 'Pizza Margherita', description: 'Classic pizza with tomato sauce, mozzarella, and basil', price: 12.99, category: 'Pizza', image: 'https://picsum.photos/300/200?random=1', available: true },
  { _id: '2', name: 'Burger', description: 'Juicy beef burger with lettuce, tomato, and cheese', price: 9.99, category: 'Burgers', image: 'https://picsum.photos/300/200?random=2', available: true },
  { _id: '3', name: 'Pasta Carbonara', description: 'Creamy pasta with bacon and parmesan', price: 11.99, category: 'Pasta', image: 'https://picsum.photos/300/200?random=3', available: true },
  { _id: '4', name: 'Salad', description: 'Fresh mixed greens with vinaigrette', price: 7.99, category: 'Salads', image: 'https://picsum.photos/300/200?random=4', available: true }
];
let orders = [];
let carts = [];

// Data persistence files
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const CARTS_FILE = path.join(DATA_DIR, 'carts.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

// Load data from files
function loadData() {
  try {
    if (fs.existsSync(USERS_FILE)) users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    if (fs.existsSync(ORDERS_FILE)) orders = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
    if (fs.existsSync(CARTS_FILE)) carts = JSON.parse(fs.readFileSync(CARTS_FILE, 'utf8'));
  } catch (err) {
    console.log('Error loading data:', err.message);
  }
}

// Save data to files
function saveData() {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
    fs.writeFileSync(CARTS_FILE, JSON.stringify(carts, null, 2));
  } catch (err) {
    console.log('Error saving data:', err.message);
  }
}

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/foodcart', {
})
.then(() => {
  console.log('MongoDB connected');
  useMongoDB = true;
})
.catch(err => {
  console.error('MongoDB connection error:', err.message);
  console.log('Falling back to file-based storage');
  useMongoDB = false;
  loadData();
});

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: String,
  phone: String,
  address: String,
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Food Item Schema
const foodItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  category: String,
  image: String,
  available: { type: Boolean, default: true }
});

const FoodItem = mongoose.model('FoodItem', foodItemSchema);

// Order Schema
const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    foodItem: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem' },
    quantity: Number,
    price: Number
  }],
  totalAmount: Number,
  status: { type: String, enum: ['pending', 'confirmed', 'preparing', 'ready', 'delivered'], default: 'pending' },
  deliveryAddress: String,
  paymentMethod: String,
  orderDate: { type: Date, default: Date.now }
});

const Order = mongoose.model('Order', orderSchema);

// Cart Schema
const cartSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    foodItem: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem' },
    quantity: Number
  }],
  createdAt: { type: Date, default: Date.now }
});

const Cart = mongoose.model('Cart', cartSchema);

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Access denied' });

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).json({ message: 'Invalid token' });
  }
};

// Auth Routes
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { username, email, password, name, phone, address } = req.body;

    if (useMongoDB) {
      // Check if user exists
      const existingUser = await User.findOne({ $or: [{ email }, { username }] });
      if (existingUser) return res.status(400).json({ message: 'User already exists' });

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = new User({ username, email, password: hashedPassword, name, phone, address });
      await user.save();

      res.status(201).json({ message: 'User created successfully' });
    } else {
      // File-based storage
      const existingUser = users.find(u => u.email === email || u.username === username);
      if (existingUser) return res.status(400).json({ message: 'User already exists' });

      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = {
        _id: Date.now().toString(),
        username,
        email,
        password: hashedPassword,
        name,
        phone,
        address,
        createdAt: new Date()
      };
      users.push(newUser);
      saveData();
      res.status(201).json({ message: 'User created successfully' });
    }
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (useMongoDB) {
      const user = await User.findOne({ email });
      if (!user) return res.status(400).json({ message: 'User not found' });

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) return res.status(400).json({ message: 'Invalid password' });

      const token = jwt.sign({ _id: user._id, email: user.email }, process.env.JWT_SECRET || 'your-secret-key');
      res.json({ token, user: { id: user._id, username: user.username, email: user.email, name: user.name } });
    } else {
      // File-based storage
      const user = users.find(u => u.email === email);
      if (!user) return res.status(400).json({ message: 'User not found' });

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) return res.status(400).json({ message: 'Invalid password' });

      const token = jwt.sign({ _id: user._id, email: user.email }, process.env.JWT_SECRET || 'your-secret-key');
      res.json({ token, user: { id: user._id, username: user.username, email: user.email, name: user.name } });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Menu Routes
app.get('/api/menu', async (req, res) => {
  try {
    if (useMongoDB) {
      const items = await FoodItem.find({ available: true });
      res.json(items);
    } else {
      // File-based storage
      res.json(foodItems.filter(item => item.available));
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Cart Routes
app.get('/api/cart', verifyToken, async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id }).populate('items.foodItem');
    res.json(cart || { items: [] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/cart/add', verifyToken, async (req, res) => {
  try {
    const { foodItemId, quantity } = req.body;
    let cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      cart = new Cart({ userId: req.user._id, items: [] });
    }
    const existingItem = cart.items.find(item => item.foodItem.toString() === foodItemId);
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({ foodItem: foodItemId, quantity });
    }
    await cart.save();
    res.json(cart);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/cart/remove/:itemId', verifyToken, async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (cart) {
      cart.items = cart.items.filter(item => item._id.toString() !== req.params.itemId);
      await cart.save();
    }
    res.json(cart);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Order Routes
app.post('/api/orders', verifyToken, async (req, res) => {
  try {
    const { items, deliveryAddress, paymentMethod } = req.body;
    const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const order = new Order({
      userId: req.user._id,
      items,
      totalAmount,
      deliveryAddress,
      paymentMethod
    });
    await order.save();
    // Clear cart after order
    await Cart.findOneAndDelete({ userId: req.user._id });
    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/orders', verifyToken, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).populate('items.foodItem').sort({ orderDate: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Profile Routes
app.get('/api/profile', verifyToken, async (req, res) => {
  try {
    if (useMongoDB) {
      const user = await User.findById(req.user._id).select('-password');
      if (!user) return res.status(404).json({ message: 'User not found' });
      res.json(user);
    } else {
      // File-based storage
      const user = users.find(u => u._id === req.user._id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/profile', verifyToken, async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    
    if (useMongoDB) {
      const user = await User.findByIdAndUpdate(req.user._id, { name, phone, address }, { returnDocument: 'after' }).select('-password');
      res.json(user);
    } else {
      // File-based storage
      const userIndex = users.findIndex(u => u._id === req.user._id);
      if (userIndex === -1) return res.status(404).json({ message: 'User not found' });
      
      users[userIndex] = {
        ...users[userIndex],
        name: name || users[userIndex].name,
        phone: phone || users[userIndex].phone,
        address: address || users[userIndex].address
      };
      saveData();
      
      const { password, ...userWithoutPassword } = users[userIndex];
      res.json(userWithoutPassword);
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Payment Route (simplified)
app.post('/api/payment', verifyToken, async (req, res) => {
  // In a real app, integrate with payment gateway
  res.json({ message: 'Payment processed successfully' });
});

// Seed some sample data
app.post('/api/seed', async (req, res) => {
  try {
    const sampleFoods = [
      { name: 'Pizza Margherita', description: 'Classic pizza with tomato sauce, mozzarella, and basil', price: 12.99, category: 'Pizza' },
      { name: 'Burger', description: 'Juicy beef burger with lettuce, tomato, and cheese', price: 9.99, category: 'Burgers' },
      { name: 'Pasta Carbonara', description: 'Creamy pasta with bacon and parmesan', price: 11.99, category: 'Pasta' },
      { name: 'Salad', description: 'Fresh mixed greens with vinaigrette', price: 7.99, category: 'Salads' }
    ];
    await FoodItem.insertMany(sampleFoods);
    res.json({ message: 'Sample data seeded' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});