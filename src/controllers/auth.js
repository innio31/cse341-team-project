
import bcrypt from "bcrypt";
import {
    createUser,
    findUserByUsernameOrEmail,
    findUserForLogin,
    getRoleByName,
} from "../models/users.js";

/**
 * Process a new user registration.
 */
const registerUser = async (req, res, next) => {
    try {
        const { displayName, username, email, password } = req.body;

        // Validate required fields.
        if (
            !displayName?.trim() ||
            !username?.trim() ||
            !email?.trim() ||
            !password
        ) {
            return res.status(400).render("register", {
                title: "Create Account",
                error: "Please complete all required fields.",
            });
        }

        // Normalise username and email.
        const normalisedUsername = username.trim().toLowerCase();
        const normalisedEmail = email.trim().toLowerCase();

        // Check whether the username or email already exists.
        const existingUser = await findUserByUsernameOrEmail(
            normalisedUsername,
            normalisedEmail
        );

        if (existingUser) {
            return res.status(409).render("register", {
                title: "Create Account",
                error: "The username or email address is already registered.",
            });
        }

        // Retrieve the default customer role.
        const customerRole = await getRoleByName("customer");

        if (!customerRole) {
            return next(new Error("Customer role was not found."));
        }

        // Hash the password before storing it.
        const passwordHash = await bcrypt.hash(password, 12);

        // Create the new user.
        await createUser({
            displayName: displayName.trim(),
            username: normalisedUsername,
            email: normalisedEmail,
            passwordHash,
            role: customerRole._id,
        });

        // Redirect to login after successful registration.
        return res.redirect("/login?registered=true");
    } catch (error) {
        // Handle duplicate username or email errors.
        if (error.code === 11000) {
            return res.status(409).render("register", {
                title: "Create Account",
                error: "The username or email address is already registered.",
            });
        }

        return next(error);
    }
};

/**
 * Authenticate an existing user.
 */
const loginUser = async (req, res, next) => {
    try {
        const { identifier, password } = req.body;

        // Validate required fields.
        if (!identifier?.trim() || !password) {
            return res.status(400).render("login", {
                title: "Login",
                error: "Please enter your username or email and password.",
            });
        }

        // Normalise the username or email.
        const normalisedIdentifier = identifier.trim().toLowerCase();

        // Find the user and retrieve their password hash and role.
        const user = await findUserForLogin(normalisedIdentifier);

        if (!user) {
            return res.status(401).render("login", {
                title: "Login",
                error: "Invalid username/email or password.",
            });
        }

        // Compare the submitted password with the stored hash.
        const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).render("login", {
                title: "Login",
                error: "Invalid username/email or password.",
            });
        }

        // Ensure the user has a valid role.
        if (!user.role) {
            return next(new Error("User role was not found."));
        }

        // Regenerate the session after successful authentication.
        return req.session.regenerate((sessionError) => {
            if (sessionError) {
                return next(sessionError);
            }

            // Store only the necessary user information in the session.
            req.session.user = {
                id: user._id.toString(),
                displayName: user.displayName,
                username: user.username,
                email: user.email,
                role: user.role.name,
            };

            // Save the session before redirecting.
            return req.session.save((saveError) => {
                if (saveError) {
                    return next(saveError);
                }

                return res.redirect("/");
            });
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * Log out the authenticated user.
 */
const logoutUser = (req, res, next) => {
    req.session.destroy((error) => {
        if (error) {
            return next(error);
        }

        res.clearCookie('connect.sid', {
            path: '/',
        });

        return res.redirect('/');
    });
};

export { registerUser, loginUser, logoutUser };
