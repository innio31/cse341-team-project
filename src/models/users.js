
import User from "./schemas/users.js";
import Role from "./schemas/roles.js";

/**
 * Find a role by its name.
 */
export async function getRoleByName(name) {
    return Role.findOne({ name }).lean();
}

/**
 * Find a user by username or email.
 */
export async function findUserByUsernameOrEmail(username, email) {
    return User.findOne({
        $or: [
            { username },
            { email },
        ],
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
            { email: identifier },
        ],
    })
        .select("+passwordHash")
        .populate("role");
}

/**
 * Create a new user.
 */
export async function createUser(userData) {
    return User.create(userData);
}
