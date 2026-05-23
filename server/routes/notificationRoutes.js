const express = require('express');
const router = express.Router();
const Notification = require('../models/notificationModel'); // make sure this exists

// CREATE notification
router.post('/create', async (req, res) => {
  try {
    const { parentId, title, message, type } = req.body;

    const notification = await Notification.create({
      parentId,
      title,
      message,
      type
    });

    res.status(201).send({
      success: true,
      notification
    });
  } catch (error) {
    console.error(error);
    res.status(500).send({
      success: false,
      message: 'Error creating notification'
    });
  }
});

// ✅ GET notifications by parentId
router.get('/:parentId', async (req, res) => {
  try {
    const notifications = await Notification
      .find({ parentId: req.params.parentId })
      .sort({ createdAt: -1 });

    res.status(200).send({
      success: true,
      notifications
    });
  } catch (error) {
    console.error(error);
    res.status(500).send({
      success: false,
      message: 'Error fetching notifications'
    });
  }
});

module.exports = router;
