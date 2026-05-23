const Student = require('../models/studentModel');

// CREATE STUDENT
exports.createStudentController = async (req, res) => {
  try {
    const { name, photo, grade, dropOffLocation, parentId, driverId } = req.body;

    // Basic validation
    if (
      !name ||
      !grade ||
      !dropOffLocation ||
      dropOffLocation.latitude === undefined ||
      dropOffLocation.longitude === undefined ||
      !parentId ||
      !driverId
    ) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided',
      });
    }

    const student = await Student.create({
      name,
      photo,
      grade,
      dropOffLocation: {
        latitude: dropOffLocation.latitude,
        longitude: dropOffLocation.longitude,
      },
      parentId,
      assignedDriverId: driverId,
    });

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      student,
    });

  } catch (error) {
    console.error('Create student error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create student',
    });
  }
};

// GET ALL STUDENTS
exports.getStudentsController = async (req, res) => {
  try {
    const { parentId, assignedDriverId } = req.query;

    let filter = {};

    // Parent app → only their children
    if (parentId) {
      filter.parentId = parentId;
    }

    // Driver app → only assigned students
    if (assignedDriverId) {
      filter.assignedDriverId = assignedDriverId;
    }

    const students = await Student.find(filter)
      .populate('parentId', 'name email')
      .populate('assignedDriverId', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json(students); // 👈 IMPORTANT: return array directly
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch students',
    });
  }
};
// UPDATE STUDENT STATUS
exports.updateStudentStatusController = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required',
      });
    }

    const student = await Student.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Student status updated',
      student,
    });
  } catch (error) {
    console.error('Update student status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update student status',
    });
  }
};
