const express = require('express');
const router = express.Router();

const {
  createStudentController,
  getStudentsController,
  updateStudentStatusController,
} = require('../controllers/studentController');

// Create a new student
router.post('/', createStudentController);

// Get students (parent or driver)
router.get('/', getStudentsController);

// ✅ UPDATE student status
router.patch('/:id', updateStudentStatusController);

module.exports = router;