import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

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
      case 'GET':
        await getLeads(req, res);
        break;

      case 'POST':
        await captureLead(req, res);
        break;

      default:
        res.setHeader('Allow', ['GET', 'POST']);
        res.status(405).json({
          ok: false,
          error: { code: 'METHOD_NOT_ALLOWED', message: `Method ${method} not allowed` }
        });
    }
  } catch (error) {
    console.error('Leads API error:', error);
    res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: error.message }
    });
  }
}

async function captureLead(req, res) {
  try {
    const { email, device, deviceInfo, serviceArea, firstName, lastName, phone, notes, source = 'web' } = req.body;

    // Validation
    if (!email) {
      return res.status(400).json({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email is required' }
      });
    }

    if (!supabase) {
      // Mock lead capture for development
      const mockLead = {
        id: Date.now().toString(),
        email,
        device: device || null,
        device_info: deviceInfo ? JSON.stringify(deviceInfo) : null,
        service_area: serviceArea || null,
        first_name: firstName || null,
        last_name: lastName || null,
        phone: phone || null,
        notes: notes || null,
        source,
        status: 'New',
        created_at: new Date().toISOString()
      };

      console.log('Mock lead capture:', mockLead);

      return res.status(201).json({
        ok: true,
        message: 'Lead captured successfully (mock mode)',
        data: mockLead
      });
    }

    // Check for existing lead to prevent duplicates
    const { data: existingLead } = await supabase
      .from('leads')
      .select('id')
      .eq('email', email)
      .eq('service_area', serviceArea)
      .single();

    if (existingLead) {
      return res.json({
        ok: true,
        message: 'Lead already exists',
        data: existingLead
      });
    }

    const leadData = {
      email,
      device: device || null,
      device_info: deviceInfo ? JSON.stringify(deviceInfo) : null,
      service_area: serviceArea || null,
      first_name: firstName || null,
      last_name: lastName || null,
      phone: phone || null,
      notes: notes || null,
      source,
      status: 'New',
      created_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('leads')
      .insert([leadData])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      ok: true,
      message: 'Lead captured successfully',
      data
    });
  } catch (error) {
    console.error('Lead capture error:', error);
    res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: error.message }
    });
  }
}

async function getLeads(req, res) {
  try {
    if (!supabase) {
      // Return mock data for development
      return res.json({
        ok: true,
        data: [
          {
            id: '1',
            email: 'lead@example.com',
            first_name: 'Jane',
            last_name: 'Doe',
            phone: '555-0123',
            service_area: 'Denver, CO',
            status: 'New',
            created_at: new Date().toISOString()
          }
        ]
      });
    }

    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ ok: true, data: data || [] });
  } catch (error) {
    res.status(500).json({
      ok: false,
      error: { code: 'DATABASE_ERROR', message: error.message }
    });
  }
}