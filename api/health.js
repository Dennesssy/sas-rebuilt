export default function handler(req, res) {
  res.status(200).json({
    status: 'healthy',
    deployment: 'vercel',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    platform: 'sas-rebuilt'
  });
}