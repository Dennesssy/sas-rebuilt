import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With, Content-Type, Accept, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    const { method } = req;

    switch (method) {
      case 'POST':
        if (req.url.includes('/login')) {
          await login(req, res);
        } else if (req.url.includes('/register')) {
          await register(req, res);
        } else {
          res.status(404).json({
            ok: false,
            error: { code: 'NOT_FOUND', message: 'Auth endpoint not found' }
          });
        }
        break;

      case 'GET':
        if (req.url.includes('/me')) {
          await getMe(req, res);
        } else {
          res.status(404).json({
            ok: false,
            error: { code: 'NOT_FOUND', message: 'Auth endpoint not found' }
          });
        }
        break;

      default:
        res.setHeader('Allow', ['GET', 'POST']);
        res.status(405).json({
          ok: false,
          error: { code: 'METHOD_NOT_ALLOWED', message: `Method ${method} not allowed` }
        });
    }
  } catch (error) {
    console.error('Auth API error:', error);
    res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: error.message }
    });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email and password required' }
      });
    }

    if (!supabase) {
      // Mock login for development
      const mockUser = {
        id: '1',
        email,
        role: 'admin',
        firstName: 'Test',
        lastName: 'User'
      };

      const token = jwt.sign(mockUser, JWT_SECRET, { expiresIn: '7d' });

      return res.json({
        ok: true,
        message: 'Login successful (mock mode)',
        data: {
          token,
          user: mockUser
        }
      });
    }

    // Find user by email
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user) {
      return res.status(401).json({
        ok: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' }
      });
    }

    // Verify password (if password hash exists)
    if (user.password_hash) {
      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        return res.status(401).json({
          ok: false,
          error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' }
        });
      }
    }

    // Update last login
    await supabase
      .from('users')
      .update({ last_login: new Date().toISOString() })
      .eq('id', user.id);

    // Create JWT token
    const tokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.first_name,
      lastName: user.last_name
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      ok: true,
      message: 'Login successful',
      data: {
        token,
        user: tokenPayload
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: error.message }
    });
  }
}

async function register(req, res) {
  try {
    const { email, password, firstName, lastName, role = 'agent' } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'All fields required' }
      });
    }

    if (!supabase) {
      // Mock registration for development
      const mockUser = {
        id: Date.now().toString(),
        email,
        role,
        firstName,
        lastName,
        createdAt: new Date().toISOString()
      };

      console.log('Mock user registration:', mockUser);

      return res.status(201).json({
        ok: true,
        message: 'Registration successful (mock mode)',
        data: mockUser
      });
    }

    // Check if user already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();

    if (existingUser) {
      return res.status(409).json({
        ok: false,
        error: { code: 'EMAIL_EXISTS', message: 'Email already registered' }
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const userData = {
      email,
      password_hash: passwordHash,
      first_name: firstName,
      last_name: lastName,
      role,
      is_active: true,
      created_at: new Date().toISOString()
    };

    const { data: user, error } = await supabase
      .from('users')
      .insert([userData])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      ok: true,
      message: 'Registration successful',
      data: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: error.message }
    });
  }
}

async function getMe(req, res) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        ok: false,
        error: { code: 'UNAUTHORIZED', message: 'Authorization token required' }
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);

    if (!supabase) {
      // Mock user data for development
      return res.json({
        ok: true,
        data: {
          id: decoded.id,
          email: decoded.email,
          role: decoded.role,
          firstName: decoded.firstName,
          lastName: decoded.lastName
        }
      });
    }

    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, role, first_name, last_name, created_at, last_login')
      .eq('id', decoded.id)
      .single();

    if (error || !user) {
      return res.status(404).json({
        ok: false,
        error: { code: 'NOT_FOUND', message: 'User not found' }
      });
    }

    res.json({
      ok: true,
      data: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name,
        createdAt: user.created_at,
        lastLogin: user.last_login
      }
    });
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        ok: false,
        error: { code: 'INVALID_TOKEN', message: 'Invalid token' }
      });
    }

    res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: error.message }
    });
  }
}