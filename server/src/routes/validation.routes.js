const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const { validateEntity, getDataQualitySummary } = require('../services/validation.service');

router.post('/check', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const { entityType, data, context } = req.body;
    if (!entityType || !data) return res.status(400).json({ success: false, error: 'entityType & data required' });
    const result = await validateEntity(entityType, data, context || {});
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Validation check error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/data-quality/summary', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const summary = await getDataQualitySummary();
    res.json({ success: true, data: summary });
  } catch (error) {
    console.error('Data quality summary error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
