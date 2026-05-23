const User = require('../models/userModel');
const Student = require('../models/studentModel');
const Notification = require('../models/notificationModel');


exports.getAdminStats = async (req, res) => {
  try {
    const users = await User.countDocuments();
    const students = await Student.countDocuments();
    const notifications = await Notification.countDocuments();

    res.status(200).send({
      success: true,
      stats: {
        users,
        students,
        notifications,
      },
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: 'Error fetching admin stats',
      error,
    });
  }
};
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });

    res.status(200).send({
      success: true,
      users,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: 'Error fetching users',
      error,
    });
  }
};

exports.getAllStudents = async (req, res) => {
  try {
    const students = await Student.find().sort({ createdAt: -1 });

    res.status(200).send({
      success: true,
      students,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      success: false,
      message: 'Error fetching students',
      error,
    });
  }
};