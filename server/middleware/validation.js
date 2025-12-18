const { body, param, validationResult } = require('express-validator');

// Validation result handler middleware
const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array().map(err => ({
                field: err.path,
                message: err.msg
            }))
        });
    }
    next();
};

// Auth validation rules
const authValidation = {
    signup: [
        body('username')
            .trim()
            .isLength({ min: 3, max: 30 })
            .withMessage('Username must be 3-30 characters')
            .matches(/^[a-zA-Z0-9_]+$/)
            .withMessage('Username can only contain letters, numbers, and underscores'),
        body('email')
            .trim()
            .isEmail()
            .normalizeEmail()
            .withMessage('Please provide a valid email'),
        body('password')
            .isLength({ min: 6, max: 128 })
            .withMessage('Password must be 6-128 characters')
            .matches(/\d/)
            .withMessage('Password must contain at least one number'),
        validate
    ],
    login: [
        body('email')
            .trim()
            .isEmail()
            .normalizeEmail()
            .withMessage('Please provide a valid email'),
        body('password')
            .notEmpty()
            .withMessage('Password is required'),
        validate
    ]
};

// Auction validation rules
const auctionValidation = {
    create: [
        body('title')
            .trim()
            .isLength({ min: 3, max: 100 })
            .withMessage('Title must be 3-100 characters')
            .escape(),
        body('description')
            .trim()
            .isLength({ min: 10, max: 1000 })
            .withMessage('Description must be 10-1000 characters'),
        body('startingPrice')
            .isFloat({ min: 0, max: 1000000000 })
            .withMessage('Starting price must be a positive number'),
        body('durationMinutes')
            .isInt({ min: 1, max: 10080 }) // 1 minute to 7 days
            .withMessage('Duration must be between 1 minute and 7 days'),
        body('imageUrl')
            .optional()
            .trim()
            .isURL()
            .withMessage('Please provide a valid URL'),
        validate
    ],
    getById: [
        param('id')
            .isMongoId()
            .withMessage('Invalid auction ID'),
        validate
    ]
};

// Bid validation rules
const bidValidation = {
    place: [
        body('amount')
            .isFloat({ min: 0.01 })
            .withMessage('Bid amount must be greater than 0'),
        validate
    ]
};

module.exports = {
    validate,
    authValidation,
    auctionValidation,
    bidValidation
};
