const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },

  photo: {
    type: String, // URL
    default: '',
  },

  grade: {
    type: String,
    required: true,
  },

  dropOffLocation: {
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
  },

  // Relationships
 parentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',      // refers to a User document (the parent)
    required: true,
  },

  assignedDriverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',      // refers to a User document (the driver)
    required: true,
  },

}, { timestamps: true });

module.exports = mongoose.model('Student', studentSchema);
