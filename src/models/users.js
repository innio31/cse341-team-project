import User from './schemas/users.js';
import Role from './schemas/roles.js';

/**
 * Format a populated Mongoose user document into a safe public object
 * without exposing passwordHash.
 * @param {object} userDoc
 * @returns {object|null}
 */
export function serializeUser(userDoc) {
  if (!userDoc) {
    return null;
  }

  return {
    id: userDoc._id.toString(),
    displayName: userDoc.displayName,
    username: userDoc.username,
    email: userDoc.email,
    role: userDoc.role?.name || 'customer',
    createdAt: userDoc.createdAt,
    updatedAt: userDoc.updatedAt
  };
}

/**
 * Find a role by its name.
 */
export async function getRoleByName(name) {
  return Role.findOne({ name }).lean();
}

/**
 * Count users that currently hold the specified role name.
 */
export async function countUsersByRole(roleName) {
  const roleDoc = await Role.findOne({ name: roleName }).lean();
  if (!roleDoc) {
    return 0;
  }

  return User.countDocuments({ role: roleDoc._id });
}

/**
 * Find a user by username or email.
 */
export async function findUserByUsernameOrEmail(username, email) {
  return User.findOne({
    $or: [
      { username },
      { email }
    ]
  });
}

/**
 * Find a user for login using username or email.
 * Include the password hash for password verification.
 */
export async function findUserForLogin(identifier) {
  return User.findOne({
    $or: [
      { username: identifier },
      { email: identifier }
    ]
  })
    .select('+passwordHash')
    .populate('role');
}

/**
 * Create a new user.
 */
export async function createUser(userData) {
  return User.create(userData);
}

/**
 * Retrieve all users with populated roles (passwordHash excluded).
 */
export async function getAllUsers() {
  const users = await User.find({})
    .select('-passwordHash')
    .populate('role')
    .sort({ username: 1 })
    .lean();

  return users.map(serializeUser);
}

/**
 * Retrieve a paginated list of users with populated roles.
 * Password hashes are excluded from the returned records.
 *
 * @param {number} page - The requested page number.
 * @param {number} limit - Maximum number of users per page.
 * @returns {Promise<{users: object[], totalItems: number}>}
 */
export async function getPaginatedUsers(page, limit) {
  const skip = (page - 1) * limit;

  const [userDocs, totalItems] = await Promise.all([
    User.find({})
      .select('-passwordHash')
      .populate('role')
      .sort({ username: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    User.countDocuments({})
  ]);

  return {
    users: userDocs.map(serializeUser),
    totalItems
  };
}

/**
 * Retrieve one safe user object by id (passwordHash excluded).
 */
export async function getSafeUserById(id) {
  const user = await User.findById(id)
    .select('-passwordHash')
    .populate('role')
    .lean();

  return serializeUser(user);
}

/**
 * Update allowed fields of a user by id and return the updated safe user object.
 */
export async function updateUserById(id, updates) {
  const allowedUpdates = {};

  if (updates.displayName !== undefined) {
    allowedUpdates.displayName = updates.displayName.trim();
  }
  if (updates.username !== undefined) {
    allowedUpdates.username = updates.username.trim().toLowerCase();
  }
  if (updates.email !== undefined) {
    allowedUpdates.email = updates.email.trim().toLowerCase();
  }
  if (updates.roleName !== undefined) {
    const roleDoc = await Role.findOne({ name: updates.roleName });
    if (!roleDoc) {
      const error = new Error('Invalid role name');
      error.code = 'INVALID_ROLE';
      throw error;
    }
    allowedUpdates.role = roleDoc._id;
  }

  const updated = await User.findByIdAndUpdate(id, allowedUpdates, {
    returnDocument: 'after',
    runValidators: true
  })
    .select('-passwordHash')
    .populate('role')
    .lean();

  return serializeUser(updated);
}

/**
 * Delete a user by id.
 */
export async function deleteUserById(id) {
  const deleted = await User.findByIdAndDelete(id)
    .select('-passwordHash')
    .populate('role')
    .lean();

  return serializeUser(deleted);
}
