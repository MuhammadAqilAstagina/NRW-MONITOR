const express = require('express');
const router = express.Router();
const { apiResponse } = require('../utils/formatters');
const { nodeType: nodeTypeService } = require('../services');
const { requireRole } = require('../middleware/auth');

function handleError(res, error) {
  console.error('NodeType route error:', error);
  return apiResponse(res, { success: false, error: error.message || 'Internal server error', status: 500 });
}

router.get('/', async (req, res) => {
  try {
    const types = await nodeTypeService.getNodeTypes();
    apiResponse(res, { data: types });
  } catch (error) {
    handleError(res, error);
  }
});

router.post('/', requireRole('ADMIN'), async (req, res) => {
  try {
    const type = await nodeTypeService.createNodeType(req.body);
    apiResponse(res, { data: type, status: 201 });
  } catch (error) {
    handleError(res, error);
  }
});

router.put('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const type = await nodeTypeService.updateNodeType(req.params.id, req.body);
    apiResponse(res, { data: type });
  } catch (error) {
    handleError(res, error);
  }
});

router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const result = await nodeTypeService.deleteNodeType(req.params.id);
    apiResponse(res, { data: result });
  } catch (error) {
    handleError(res, error);
  }
});

module.exports = router;
