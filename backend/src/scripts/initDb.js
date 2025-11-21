import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { createUser } from '../db';

dotenv.config();

const init = async () => {
  try {
    console.log('DB Provider:', process.env.DB_PROVIDER || (process.env.SUPABASE_URL ? 'supabase' : 'sqlite'));
    if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
      console.log('Seeding admin user');
      try {
        const hashed = bcrypt.hashSync(process.env.SEED_ADMIN_PASSWORD, 10);
        await createUser({ id: 'seed-admin', email: process.env.SEED_ADMIN_EMAIL, firstName: 'Seed', lastName: 'Admin', password: hashed, role: 'admin' });
        console.log('Seed admin created');
      } catch (err) {
        console.warn('Seed admin failed:', err.message);
      }
    }
    console.log('DB is ready');
  } catch (err) {
    console.error('DB init failed:', err.message);
    process.exit(1);
  }
};

init();
