const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: {
      type: String,
      required: [true, "please add name"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "please add email"],
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "please add password"],
      min: 6,
      max: 64,
    },
    role: {
      type: String,
      // Change default to parent since they will be the majority
      default: "parent", 
      // This ensures only these 3 values can ever be saved
      enum: ["parent", "driver", "admin"], 
    },
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);