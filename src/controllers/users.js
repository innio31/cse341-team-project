import mongoose from 'mongoose';
import {
  countUsersByRole,
  getPaginatedUsers,
  getSafeUserById,
  updateUserById,
  deleteUserById
} from '../models/users.js';

const VALID_ROLES = ['customer', 'admin'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const canManageUser = (reqUser, targetUserId) => {
  return reqUser.role === 'admin' || reqUser.id === targetUserId;
};

/**
 * GET /users – render the protected User Admin EJS page.
 */
export const usersAdminPage = (req, res) => {
  return res.render('users', {
    title: 'User Management'
  });
};

/**
 * GET /api/users – return paginated users for admins,
 * or only the signed-in user's record for customers.
 */
export const getUsers = async (req, res) => {
  try {
    const pageValue = req.query.page ?? '1';
    const limitValue = req.query.limit ?? '10';

    // Validate pagination parameters.
    if (
      typeof pageValue !== 'string' ||
      !/^[1-9]\d*$/.test(pageValue) ||
      typeof limitValue !== 'string' ||
      !/^[1-9]\d*$/.test(limitValue)
    ) {
      return res.status(400).json({
        message: 'Page and limit must be positive integers.'
      });
    }

    const page = Number(pageValue);
    const limit = Number(limitValue);

    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
      limit > 10
    ) {
      return res.status(400).json({
        message: 'Page must be a valid positive integer and limit cannot exceed 10.'
      });
    }

    let users;
    let totalItems;

    if (req.user.role === 'admin') {
      const result = await getPaginatedUsers(page, limit);
      users = result.users;
      totalItems = result.totalItems;
    } else {
      const ownUser = await getSafeUserById(req.user.id);

      if (!ownUser) {
        return res.status(404).json({ message: 'User not found.' });
      }

      totalItems = 1;
      users = page === 1 ? [ownUser] : [];
    }

    const totalPages = Math.ceil(totalItems / limit);

    return res.status(200).json({
      users,
      pagination: {
        currentPage: page,
        perPage: limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });
  } catch (error) {
    console.error('GET /api/users failed:', error);
    return res.status(500).json({
      message: 'Unable to retrieve users.'
    });
  }
};

/**
 * PUT /api/users/:id – update a user's profile (self or admin; only admin may change roles).
 */
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user id.' });
    }

    if (!canManageUser(req.user, id)) {
      return res.status(403).json({ message: 'Forbidden: you can only update your own account.' });
    }

    const { displayName, username, email, role } = req.body ?? {};

    if (
      typeof displayName !== 'string' ||
      !displayName.trim() ||
      typeof username !== 'string' ||
      !username.trim() ||
      typeof email !== 'string' ||
      !EMAIL_REGEX.test(email.trim())
    ) {
      return res.status(400).json({
        message: 'Valid displayName, username, and email are required.'
      });
    }

    const updates = {
      displayName,
      username,
      email
    };

    if (role !== undefined) {
      if (req.user.role !== 'admin') {
        if (role !== req.user.role) {
          return res.status(403).json({
            message: 'Forbidden: only administrators can change user roles.'
          });
        }
      } else {
        if (typeof role !== 'string' || !VALID_ROLES.includes(role.trim().toLowerCase())) {
          return res.status(400).json({
            message: 'Role must be either customer or admin.'
          });
        }
        updates.roleName = role.trim().toLowerCase();
      }
    }

    const existingUser = await getSafeUserById(id);
    if (!existingUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Prevent demoting the last remaining administrator
    if (
      existingUser.role === 'admin' &&
      updates.roleName !== undefined &&
      updates.roleName !== 'admin'
    ) {
      const adminCount = await countUsersByRole('admin');
      if (adminCount <= 1) {
        return res.status(409).json({
          message: 'Cannot demote the last remaining administrator.'
        });
      }
    }

    const updatedUser = await updateUserById(id, updates);
    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Keep the signed-in session synchronized if the user updated their own record
    if (req.user.id === updatedUser.id && req.session?.user) {
      req.session.user = {
        id: updatedUser.id,
        displayName: updatedUser.displayName,
        username: updatedUser.username,
        email: updatedUser.email,
        role: updatedUser.role
      };
    }

    return res.status(200).json(updatedUser);
  } catch (error) {
    console.error('PUT /api/users/:id failed:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A user with that username or email already exists.'
      });
    }

    if (error.name === 'ValidationError' || error.name === 'CastError' || error.code === 'INVALID_ROLE') {
      return res.status(400).json({ message: 'Invalid user data.' });
    }

    return res.status(500).json({ message: 'Unable to update user.' });
  }
};

/**
 * DELETE /api/users/:id – delete a user (self or admin).
 */
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user id.' });
    }

    if (!canManageUser(req.user, id)) {
      return res.status(403).json({ message: 'Forbidden: you can only delete your own account.' });
    }

    const existingUser = await getSafeUserById(id);
    if (!existingUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Prevent deleting the last remaining administrator
    if (existingUser.role === 'admin') {
      const adminCount = await countUsersByRole('admin');
      if (adminCount <= 1) {
        return res.status(409).json({
          message: 'Cannot delete the last remaining administrator.'
        });
      }
    }

    const deletedUser = await deleteUserById(id);
    if (!deletedUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (req.user.id === deletedUser.id && req.session) {
      await new Promise((resolve) => {
        req.session.destroy(() => {
          resolve();
        });
      });
      res.clearCookie('connect.sid', { path: '/' });
      return res.status(200).json({
        message: 'Your account has been deleted.',
        selfDeleted: true
      });
    }

    return res.status(204).send();
  } catch (error) {
    console.error('DELETE /api/users/:id failed:', error);
    return res.status(500).json({ message: 'Unable to delete user.' });
  }
};
