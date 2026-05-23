const JWT = require('jsonwebtoken');
const { hashPassword, comparePassword } = require('../helpers/authHelper');
const userModel = require('../models/userModel');

// REGISTER
const registerController = async (req, res) => {
  try {
    // 1. ADD 'role' HERE to destructure it from the frontend request
    const { name, email, password, role } = req.body;

    // validation
    if (!name) {
      return res.status(400).send({ success: false, message: "Name is required" });
    }
    if (!email) {
      return res.status(400).send({ success: false, message: "Email is required" });
    }
    if (!password || password.length < 6) {
      return res.status(400).send({
        success: false,
        message: "Password is required and should be at least 6 characters long",
      });
    }
    // VALIDATE ROLE
    if (!role) {
      return res.status(400).send({ success: false, message: "Role is required" });
    }

    // existing user
    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res.status(500).send({
        success: false,
        message: "Email already exists",
      });
    }

    // hashed password
    const hashedPassword = await hashPassword(password);

    // 2. SAVE USER WITH ROLE
    const user = await userModel({
      name,
      email,
      password: hashedPassword,
      role, // This now saves 'parent' or 'driver' correctly
    }).save();

    res.status(201).send({
      success: true,
      message: "User registered successfully, please login",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).send({
      success: false,
      message: "Error in Register API",
      error,
    });
  }
};

// LOGIN
const loginController = async (req, res) => {
  try {
    const { email, password } = req.body;
    // validation
    if (!email || !password) {
      return res.status(500).send({
        success: false,
        message: "Please Provide Email Or Password",
      });
    }
    // find user
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(500).send({
        success: false,
        message: "User Not Found",
      });
    }
    // match password
    const match = await comparePassword(password, user.password);
    if (!match) {
      return res.status(500).send({
        success: false,
        message: "Invalid username or password",
      });
    }
    // TOKEN JWT
    // Include role in the token if needed, or just return it in the user object below
    const token = await JWT.sign({ _id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    // undefined password before sending response
    user.password = undefined;

    // 3. THE RESPONSE (The user object now includes the 'role' automatically)
    res.status(200).send({
      success: true,
      message: "Login Successful",
      token,
      user, // Your frontend will check user.role here
    });
  } catch (error) {
    console.log(error);
    return res.status(500).send({
      success: false,
      message: "Error in Login API",
      error,
    });
  }
};

module.exports = { registerController, loginController };