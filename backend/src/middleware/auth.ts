import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../auth/supabaseAuth';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

export const verifyToken = (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1] || (req.cookies as any)?.sas_refresh || null;
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    if (process.env.USE_SUPABASE_AUTH === 'true') {
      verifyAccessToken(token)
        .then((user) => {
          if (!user) return res.status(401).json({ error: 'Invalid token' });
          req.user = { id: user.id, email: user.email, role: user.user_metadata?.role || 'user' } as any;
          next();
        })
        .catch((err) => {
          return res.status(401).json({ error: 'Invalid token' });
        });
    } else {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      req.user = decoded;
      next();
    }
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

export const requireRole = (roles: string[]) => (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const userRole = (req.user as any).role || 'user';
  if (!roles.includes(userRole)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  next();
};

export const createToken = (payload: object) => jwt.sign(payload as any, JWT_SECRET, { expiresIn: '7d' });
