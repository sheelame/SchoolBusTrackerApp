const express = require('express');
const {
  getAdminStats,
  getAllUsers,
  getAllStudents,
} = require('../controllers/adminController');

const router = express.Router();

router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.get('/students', getAllStudents);

module.exports = router;