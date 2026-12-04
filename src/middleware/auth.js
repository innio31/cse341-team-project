/**
 * Load the authenticated user from the session.
 * Make the user available to controllers and EJS templates.
 */
const loadUser = (req, res, next) => {
    req.user = req.session?.user || null;
    res.locals.user = req.user;
    res.locals.isAuthenticated = Boolean(req.user);

    return next();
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