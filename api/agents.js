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
    const { agentId } = req.query;

    switch (method) {
      case 'GET':
        if (agentId) {
          await getAgentById(req, res);
        } else {
          await getAgents(req, res);
        }
        break;

      case 'POST':
        await registerAgent(req, res);
        break;

      default:
        res.setHeader('Allow', ['GET', 'POST']);
        res.status(405).json({
          ok: false,
          error: { code: 'METHOD_NOT_ALLOWED', message: `Method ${method} not allowed` }
        });
    }
  } catch (error) {
    console.error('Agents API error:', error);
    res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: error.message }
    });
  }
}

async function getAgents(req, res) {
  try {
    if (!supabase) {
      // Return mock data for development
      return res.json({
        ok: true,
        data: [
          {
            id: '1',
            firstName: 'John',
            lastName: 'Smith',
            email: 'john@example.com',
            phone: '555-0123',
            serviceArea: 'Denver, CO',
            status: 'Approved',
            createdAt: new Date().toISOString()
          }
        ]
      });
    }

    const { data, error } = await supabase
      .from('agents')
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

async function getAgentById(req, res) {
  try {
    const { agentId } = req.query;

    if (!supabase) {
      // Return mock data for development
      return res.json({
        ok: true,
        data: {
          id: agentId,
          firstName: 'John',
          lastName: 'Smith',
          email: 'john@example.com',
          phone: '555-0123',
          serviceArea: 'Denver, CO',
          status: 'Approved'
        }
      });
    }

    const { data, error } = await supabase
      .from('agents')
      .select('*')
      .eq('id', agentId)
      .single();

    if (error && error.code !== 'PGRST116') { // Not found error
      throw error;
    }

    if (!data) {
      return res.status(404).json({
        ok: false,
        error: { code: 'NOT_FOUND', message: 'Agent not found' }
      });
    }

    res.json({ ok: true, data });
  } catch (error) {
    res.status(500).json({
      ok: false,
      error: { code: 'DATABASE_ERROR', message: error.message }
    });
  }
}

async function registerAgent(req, res) {
  try {
    const { firstName, lastName, email, phone, website, company, serviceArea, brokerageLicense, yearLicensed, leadEmail, awards, bio } = req.body;

    // Validation
    if (!firstName || !lastName || !email || !phone || !serviceArea || !yearLicensed) {
      return res.status(400).json({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'Missing required fields' }
      });
    }

    if (!supabase) {
      // Mock successful registration for development
      const mockAgent = {
        id: Date.now().toString(),
        firstName,
        lastName,
        email,
        phone,
        website: website || null,
        company: company || null,
        serviceArea,
        brokerageLicense: brokerageLicense || null,
        yearLicensed: parseInt(yearLicensed),
        leadEmail: leadEmail || null,
        awards: awards || null,
        bio: bio || null,
        status: 'Pending',
        createdAt: new Date().toISOString()
      };

      console.log('Mock agent registration:', mockAgent);

      return res.status(201).json({
        ok: true,
        message: 'Registration submitted successfully (mock mode)',
        data: mockAgent
      });
    }

    const agentData = {
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      website: website || null,
      company: company || null,
      service_area: serviceArea,
      brokerage_license: brokerageLicense || null,
      year_licensed: parseInt(yearLicensed),
      lead_email: leadEmail || null,
      awards: awards || null,
      bio: bio || null,
      status: 'Pending',
      created_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('agents')
      .insert([agentData])
      .select()
      .single();

    if (error) {
      if (error.code === '23505') { // Unique violation
        return res.status(409).json({
          ok: false,
          error: { code: 'DUPLICATE_EMAIL', message: 'Email already registered' }
        });
      }
      throw error;
    }

    res.status(201).json({
      ok: true,
      message: 'Registration submitted successfully',
      data
    });
  } catch (error) {
    console.error('Agent registration error:', error);
    res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: error.message }
    });
  }
}