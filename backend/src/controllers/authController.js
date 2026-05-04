const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authController = {
  register: async (req, res) => {
    try {
      const { email, password, full_name, phone, role } = req.body;

      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'Email already registered' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await User.create({
        email,
        password: hashedPassword,
        full_name,
        phone,
        role: role || 'tenant',
      });

      const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN,
      });

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: { user, token },
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Registration failed', error: error.message });
    }
  },

  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN,
      });

      const { password: _, ...userWithoutPassword } = user;

      res.json({
        success: true,
        message: 'Login successful',
        data: { user: userWithoutPassword, token },
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Login failed', error: error.message });
    }
  },

  getProfile: async (req, res) => {
    try {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const { password, ...userWithoutPassword } = user;
      res.json({ success: true, data: userWithoutPassword });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch profile', error: error.message });
    }
  },

  updateProfile: async (req, res) => {
    try {
      const { full_name, phone, avatar_url } = req.body;
      const updatedUser = await User.update(req.user.id, { full_name, phone, avatar_url });

      const { password, ...userWithoutPassword } = updatedUser;
      res.json({ success: true, message: 'Profile updated', data: userWithoutPassword });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update profile', error: error.message });
    }
  },

  changePassword: async (req, res) => {
    try {
      const { current_password, new_password } = req.body;
      const user = await User.findById(req.user.id);

      const isValid = await bcrypt.compare(current_password, user.password);
      if (!isValid) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect' });
      }

      const hashedPassword = await bcrypt.hash(new_password, 10);
      const pool = require('../config/database');
      await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, req.user.id]);

      res.json({ success: true, message: 'Password changed successfully' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to change password', error: error.message });
    }
  },
};

module.exports = authController;
