const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const auditRepository = require('../repositories/audit.repository');

const router = express.Router();

router.get('/', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const { limit = 50, entityType, action, startDate, endDate } = req.query;
    const logs = await auditRepository.findRecent({
      limit: Math.min(Number.parseInt(limit) || 50, 200),
      entityType,
      action,
      startDate,
      endDate,
    });
    res.json({ success: true, data: logs });
  } catch (error) {
    console.error('Audit log fetch error:', error);
    res.status(500).json({ success: false, error: 'Gagal mengambil audit log' });
  }
});

module.exports = router;
