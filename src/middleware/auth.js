import mongoose from "mongoose";
import { getSafeUserById } from "../models/users.js";

/**
 * Load the authenticated user from the session and synchronize their latest
 * database record (including role) so role changes or deletions take effect
 * immediately on existing sessions.
 */
const loadUser = async (req, res, next) => {
    try {
        const sessionUser = req.session?.user;

        if (!sessionUser?.id) {
            req.user = null;
            res.locals.user = null;
            res.locals.isAuthenticated = false;
            return next();
        }

        const freshUser = mongoose.Types.ObjectId.isValid(sessionUser.id)
            ? await getSafeUserById(sessionUser.id)
            : null;

        if (!freshUser) {
            await new Promise((resolve) => {
                req.session.destroy(() => {
                    resolve();
                });
            });
            res.clearCookie("connect.sid", { path: "/" });
            req.user = null;
            res.locals.user = null;
            res.locals.isAuthenticated = false;
            return next();
        }

        const currentUser = {
            id: freshUser.id,
            displayName: freshUser.displayName,
            username: freshUser.username,
            email: freshUser.email,
            role: freshUser.role,
        };

        req.session.user = currentUser;
        req.user = currentUser;
        res.locals.user = currentUser;
        res.locals.isAuthenticated = true;

        return next();
    } catch (error) {
        return next(error);
    }
};

/**
 * Require the user to be authenticated for API requests.
 * Return HTTP 401 if the user is not logged in.
 */
const requireApiLogin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: "Authentication required.",
        });
    }

    return next();
};

/**
 * Require the user to be authenticated for page requests.
 * Redirect to the login page if the user is not logged in.
 */
const requirePageLogin = (req, res, next) => {
    if (!req.user) {
        return res.redirect("/login");
    }

    return next();
};

/**
 * Require a specific role for API requests.
 * Return HTTP 401 if unauthenticated and HTTP 403 if wrong role.
 */
const requireApiRole = (role) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: "Authentication required.",
            });
        }

        if (req.user.role !== role) {
            return res.status(403).json({
                error: "Forbidden. Insufficient permissions.",
            });
        }

        return next();
    };
};

/**
 * Require a specific role for page requests.
 * Redirect to login if unauthenticated.
 * Render the 403 page if the user lacks permission.
 */
const requirePageRole = (role) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.redirect("/login");
        }

        if (req.user.role !== role) {
            return res.status(403).render("errors/403", {
                title: "Forbidden",
                error: "You do not have permission to access this page.",
            });
        }

        return next();
    };
};

export {
    loadUser,
    requireApiLogin,
    requirePageLogin,
    requireApiRole,
    requirePageRole,
};
