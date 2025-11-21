import express from 'express';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import bcrypt from 'bcryptjs';
import { createUser, getUserByEmail } from '../db';
import { requireRole } from '../middleware/auth.js';

const router = express.Router();

// Configure multer for CSV file uploads (memory storage)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
            cb(null, true);
        } else {
            cb(new Error('Only CSV files are allowed'));
        }
    }
});

/**
 * POST /api/import/users
 * Import users from CSV file
 * Requires admin role
 * 
 * Expected CSV format:
 * email,firstName,lastName,phone,company,role,licenseType,status
 */
router.post('/users', requireRole(['admin']), upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const csvContent = req.file.buffer.toString('utf-8');

        // Parse CSV with options
        const records = parse(csvContent, {
            columns: true, // Use first row as header
            skip_empty_lines: true,
            trim: true,
            cast: true
        });

        if (records.length === 0) {
            return res.status(400).json({ error: 'CSV file is empty' });
        }

        // Validate required columns
        const requiredColumns = ['email', 'firstName', 'lastName'];
        const headers = Object.keys(records[0]);
        const missingColumns = requiredColumns.filter(col => !headers.includes(col));

        if (missingColumns.length > 0) {
            return res.status(400).json({
                error: `Missing required columns: ${missingColumns.join(', ')}`
            });
        }

        const results = {
            total: records.length,
            imported: 0,
            skipped: 0,
            errors: []
        };

        // Default password for imported users
        const defaultPassword = process.env.IMPORT_DEFAULT_PASSWORD || 'ChangeMe123!';
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);

        // Process each record
        for (let i = 0; i < records.length; i++) {
            const record = records[i];
            const rowNumber = i + 2; // +2 because: 0-indexed + header row

            try {
                // Validate email
                if (!record.email || !record.email.includes('@')) {
                    results.errors.push({ row: rowNumber, error: 'Invalid email', data: record });
                    results.skipped++;
                    continue;
                }

                // Check if user already exists
                const existingUser = await getUserByEmail(record.email);
                if (existingUser) {
                    results.errors.push({
                        row: rowNumber,
                        error: 'User already exists',
                        email: record.email
                    });
                    results.skipped++;
                    continue;
                }

                // Prepare user data
                const userData = {
                    id: `imported-${Date.now()}-${i}`,
                    email: record.email.toLowerCase().trim(),
                    firstName: record.firstName || 'Imported',
                    lastName: record.lastName || 'User',
                    password: hashedPassword,
                    role: record.role && ['admin', 'agent', 'user'].includes(record.role)
                        ? record.role
                        : 'agent',
                    phone: record.phone || null,
                    company: record.company || null,
                    licenseType: record.licenseType || null,
                    onboarded: 0
                };

                // Create user
                await createUser(userData);
                results.imported++;

            } catch (error) {
                results.errors.push({
                    row: rowNumber,
                    error: error.message,
                    email: record.email
                });
                results.skipped++;
            }
        }

        // Return detailed results
        res.json({
            success: true,
            message: `Import completed: ${results.imported} users imported, ${results.skipped} skipped`,
            results: {
                total: results.total,
                imported: results.imported,
                skipped: results.skipped,
                errors: results.errors.slice(0, 100) // Limit to first 100 errors
            },
            defaultPassword: defaultPassword // Include in response so admin knows what to tell users
        });

    } catch (error) {
        console.error('CSV import error:', error);
        res.status(500).json({
            error: 'Import failed',
            details: error.message
        });
    }
});

/**
 * GET /api/import/template
 * Download CSV template for imports
 */
router.get('/template', requireRole(['admin']), (req, res) => {
    const template = `email,firstName,lastName,phone,company,role,licenseType,status
agent1@example.com,John,Doe,555-1234,ABC Realty,agent,premium,active
agent2@example.com,Jane,Smith,555-5678,XYZ Homes,agent,basic,active`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="user-import-template.csv"');
    res.send(template);
});

export default router;
