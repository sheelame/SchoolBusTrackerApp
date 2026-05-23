const notificationModel = require('../models/notificationModel');

// Create a new notification (called by ParentHome.js)
const createNotificationController = async (req, res) => {
    try {
        const { parentId, title, message, type } = req.body;
        const notification = await new notificationModel({
            parentId,
            title,
            message,
            type
        }).save();
        
        res.status(201).send({
            success: true,
            message: "Notification saved to history",
            notification
        });
    } catch (error) {
        console.log(error);
        res.status(500).send({ success: false, message: "Error saving notification" });
    }
};

// Get all notifications for a specific parent
const getParentNotificationsController = async (req, res) => {
    try {
        const notifications = await notificationModel
            .find({ parentId: req.params.parentId })
            .sort({ createdAt: -1 }); // Newest first
            
        res.status(200).send({
            success: true,
            total: notifications.length,
            notifications
        });
    } catch (error) {
        console.log(error);
        res.status(500).send({ success: false, message: "Error fetching history" });
    }
};

module.exports = { createNotificationController, getParentNotificationsController };