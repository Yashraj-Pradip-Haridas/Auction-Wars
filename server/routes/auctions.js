const express = require('express');
const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const { protect } = require('../middleware/auth');
const { auctionValidation } = require('../middleware/validation');
const { createAuctionLimiter } = require('../middleware/rateLimiter');
const { asyncHandler, NotFoundError, AuthorizationError, ValidationError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const router = express.Router();

// @route   GET /api/auctions
// @desc    Get all active auctions
// @access  Public
router.get('/', asyncHandler(async (req, res) => {
    const { status = 'active', limit = 50, page = 1 } = req.query;

    const query = status === 'all' ? {} : { status };
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [auctions, total] = await Promise.all([
        Auction.find(query)
            .populate('createdBy', 'username trustScore profile rating verification badges')
            .populate('highestBidder', 'username')
            .sort({ endTime: 1 })
            .skip(skip)
            .limit(parseInt(limit)),
        Auction.countDocuments(query)
    ]);

    res.json({
        success: true,
        count: auctions.length,
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        auctions
    });
}));

// @route   GET /api/auctions/:id
// @desc    Get single auction with bid history
// @access  Public
router.get('/:id', auctionValidation.getById, asyncHandler(async (req, res) => {
    const auction = await Auction.findById(req.params.id)
        .populate('createdBy', 'username email profile trustScore rating verification badges')
        .populate('highestBidder', 'username email profile');

    if (!auction) {
        throw new NotFoundError('Auction not found');
    }

    // Get bid history
    const bids = await Bid.find({ auction: auction._id })
        .populate('bidder', 'username')
        .sort({ timestamp: -1 })
        .limit(20);

    res.json({
        success: true,
        auction,
        bids
    });
}));

// @route   POST /api/auctions
// @desc    Create new auction
// @access  Private
router.post('/', protect, createAuctionLimiter, auctionValidation.create, asyncHandler(async (req, res) => {
    const { title, description, startingPrice, durationMinutes, imageUrl } = req.body;

    // Calculate end time
    const endTime = new Date(Date.now() + durationMinutes * 60 * 1000);

    const auction = await Auction.create({
        title,
        description,
        startingPrice,
        currentPrice: startingPrice,
        endTime,
        imageUrl: imageUrl || '',
        createdBy: req.user._id
    });

    // Update user stats
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user._id, {
        $inc: { 'stats.auctionsCreated': 1 }
    });

    await auction.populate('createdBy', 'username trustScore profile');

    logger.info(`Auction created: ${auction.title} by ${req.user.username}`);

    res.status(201).json({
        success: true,
        auction
    });
}));

// @route   DELETE /api/auctions/:id
// @desc    Cancel auction (only by creator, only if no bids)
// @access  Private
router.delete('/:id', protect, auctionValidation.getById, asyncHandler(async (req, res) => {
    const auction = await Auction.findById(req.params.id);

    if (!auction) {
        throw new NotFoundError('Auction not found');
    }

    // Check ownership
    if (auction.createdBy.toString() !== req.user._id.toString()) {
        throw new AuthorizationError('Not authorized to cancel this auction');
    }

    // Can only cancel if no bids
    if (auction.bidCount > 0) {
        throw new ValidationError('Cannot cancel auction with existing bids');
    }

    auction.status = 'cancelled';
    await auction.save();

    logger.info(`Auction cancelled: ${auction.title} by ${req.user.username}`);

    res.json({
        success: true,
        message: 'Auction cancelled'
    });
}));

module.exports = router;
