const express = require('express');

const router = express.Router();
const shipmentController = require('../controllers/shipmentController');

router.get('/', shipmentController.listShipments);
router.post('/', shipmentController.createShipment);
router.get('/:id/logs', shipmentController.listTrackingLogs);
router.post('/:id/logs', shipmentController.addTrackingLog);
router.put('/:id', shipmentController.updateShipment);
router.delete('/:id', shipmentController.deleteShipment);

module.exports = router;


