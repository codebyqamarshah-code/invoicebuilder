const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/invoice_builder';

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('✅ MongoDB connected successfully'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// User Schema
const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  userType: { type: String, default: 'individual' },
  businessType: { type: String, default: 'online' },
  businessLine: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

// Invoice Schema
const invoiceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  invoiceNumber: { type: String, required: true },
  issueDate: { type: Date, required: true },
  dueDate: { type: Date, required: true },
  template: { type: String, default: 'Blank Template' },
  logo: { type: String, default: '' },

  sender: {
    companyName: String,
    firstName: String,
    lastName: String,
    email: String,
    phone: String,
    address1: String,
    address2: String,
    postalCode: String,
    city: String,
    country: String,
    website: String,
    taxNumber: String
  },

  receiver: {
    companyName: String,
    firstName: String,
    lastName: String,
    email: String,
    phone: String,
    address1: String,
    address2: String,
    postalCode: String,
    city: String,
    country: String,
    website: String,
    taxNumber: String
  },

  items: [{
    description: String,
    quantity: Number,
    price: Number,
    total: Number
  }],

  customFields: [{
    label: String,
    value: String
  }],

  companyInfo: {
    companyName: String,
    taxId: String,
    address: String
  },

  subtotal: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  currency: { type: String, default: 'USD' },
  terms: { type: String, default: '' },

  payment: {
    method: { type: String, default: 'bank' },
    dueDate: Date,
    instructions: String
  },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Models
const User = mongoose.model('User', userSchema);
const Invoice = mongoose.model('Invoice', invoiceSchema);

// Authentication Middleware
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

// Guest Authentication Middleware
const authenticateGuest = (req, res, next) => {
  const guestId = req.headers['guest-id'];

  if (!guestId) {
    return res.status(401).json({ error: 'Guest ID required' });
  }

  req.guestId = guestId;
  next();
};

// Routes

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// User Registration
app.post('/api/register', async (req, res) => {
  try {
    console.log('📝 Registration attempt for:', req.body.email);

    const { firstName, lastName, email, password, userType, businessType, businessLine } = req.body;

    // Validation
    if (!firstName || !lastName || !email || !password || !businessLine) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const user = new User({
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      email,
      password: hashedPassword,
      userType: userType || 'individual',
      businessType: businessType || 'online',
      businessLine
    });

    await user.save();
    console.log('✅ User registered successfully:', user.email);

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        userType: user.userType
      }
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// User Login
app.post('/api/login', async (req, res) => {
  try {
    console.log('🔐 Login attempt for:', req.body.email);

    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log('✅ Login successful for:', user.email);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        userType: user.userType
      }
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Guest Login
app.post('/api/guest-login', (req, res) => {
  try {
    const guestId = 'guest_' + Date.now();

    console.log('👤 Guest session created:', guestId);

    res.json({
      message: 'Guest session created',
      guestId,
      user: {
        id: guestId,
        fullName: 'Guest User',
        email: 'guest@example.com',
        userType: 'guest'
      }
    });

  } catch (error) {
    console.error('❌ Guest login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get User Profile
app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        userType: req.user.userType,
        businessType: req.user.businessType,
        businessLine: req.user.businessLine,
        createdAt: req.user.createdAt
      }
    });
  } catch (error) {
    console.error('❌ Profile fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create New Invoice
app.post('/api/invoices', authenticateToken, async (req, res) => {
  try {
    console.log('📄 Creating new invoice for user:', req.user.email);

    const invoiceData = {
      userId: req.user._id,
      invoiceNumber: req.body.invoiceNumber || `INV-${Date.now()}`,
      issueDate: req.body.issueDate || new Date(),
      dueDate: req.body.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      template: req.body.template || 'Blank Template',
      ...req.body
    };

    const invoice = new Invoice(invoiceData);
    await invoice.save();

    console.log('✅ Invoice created successfully:', invoice.invoiceNumber);

    res.status(201).json({
      message: 'Invoice created successfully',
      invoice
    });

  } catch (error) {
    console.error('❌ Invoice creation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get User Invoices
app.get('/api/invoices', authenticateToken, async (req, res) => {
  try {
    console.log('📋 Fetching invoices for user:', req.user.email);

    const invoices = await Invoice.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select('-__v');

    console.log(`✅ Found ${invoices.length} invoices for user`);

    res.json({
      invoices
    });

  } catch (error) {
    console.error('❌ Invoice fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get Single Invoice
app.get('/api/invoices/:id', authenticateToken, async (req, res) => {
  try {
    const invoice = await Invoice.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json({ invoice });

  } catch (error) {
    console.error('❌ Single invoice fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update Invoice
app.put('/api/invoices/:id', authenticateToken, async (req, res) => {
  try {
    console.log('✏️ Updating invoice:', req.params.id);

    const invoice = await Invoice.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id
      },
      {
        ...req.body,
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    );

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    console.log('✅ Invoice updated successfully:', invoice.invoiceNumber);

    res.json({
      message: 'Invoice updated successfully',
      invoice
    });

  } catch (error) {
    console.error('❌ Invoice update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete Invoice
app.delete('/api/invoices/:id', authenticateToken, async (req, res) => {
  try {
    console.log('🗑️ Deleting invoice:', req.params.id);

    const invoice = await Invoice.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    console.log('✅ Invoice deleted successfully:', invoice.invoiceNumber);

    res.json({
      message: 'Invoice deleted successfully'
    });

  } catch (error) {
    console.error('❌ Invoice deletion error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save Guest Invoice (Temporary storage)
app.post('/api/guest/invoices', authenticateGuest, async (req, res) => {
  try {
    console.log('💾 Saving guest invoice for:', req.guestId);

    // For guest users, we'll store invoices in a temporary collection
    // or add a guestId field to the main invoice collection
    const invoiceData = {
      guestId: req.guestId,
      invoiceNumber: req.body.invoiceNumber || `GUEST-INV-${Date.now()}`,
      issueDate: req.body.issueDate || new Date(),
      dueDate: req.body.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      template: req.body.template || 'Blank Template',
      ...req.body
    };

    const invoice = new Invoice(invoiceData);
    await invoice.save();

    console.log('✅ Guest invoice saved successfully');

    res.status(201).json({
      message: 'Invoice saved successfully',
      invoice
    });

  } catch (error) {
    console.error('❌ Guest invoice save error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get Guest Invoices
app.get('/api/guest/invoices', authenticateGuest, async (req, res) => {
  try {
    const invoices = await Invoice.find({ guestId: req.guestId })
      .sort({ createdAt: -1 })
      .select('-__v');

    res.json({ invoices });

  } catch (error) {
    console.error('❌ Guest invoices fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Convert Guest to Registered User (Transfer invoices)
app.post('/api/convert-guest', authenticateToken, async (req, res) => {
  try {
    const { guestId } = req.body;

    if (!guestId) {
      return res.status(400).json({ error: 'Guest ID is required' });
    }

    console.log(`🔄 Converting guest ${guestId} to user ${req.user._id}`);

    // Find all guest invoices and update userId
    const result = await Invoice.updateMany(
      { guestId: guestId },
      {
        $set: { userId: req.user._id },
        $unset: { guestId: 1 }
      }
    );

    console.log(`✅ Converted ${result.modifiedCount} invoices from guest to user`);

    res.json({
      message: `Successfully converted ${result.modifiedCount} invoices to your account`,
      convertedCount: result.modifiedCount
    });

  } catch (error) {
    console.error('❌ Guest conversion error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Invoice Builder API is running',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// 404 Handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error Handler
app.use((error, req, res, next) => {
  console.error(' Unhandled error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

// Start Server
app.listen(PORT, () => {
  console.log(` Invoice Builder Server running on port ${PORT}`);
  console.log(` MongoDB: ${MONGODB_URI}`);
  console.log(` Health check: http://localhost:${PORT}/api/health`);
});

module.exports = app;