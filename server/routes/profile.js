const express = require('express');
const User = require('../models/User');
const Auction = require('../models/Auction');
const { protect } = require('../middleware/auth');
const { asyncHandler, NotFoundError, ValidationError } = require('../middleware/errorHandler');
const ratingService = require('../services/ratingService');
const fraudDetection = require('../services/fraudDetection');
const logger = require('../utils/logger');

const router = express.Router();

// @route   GET /api/users/:id
// @desc    Get public user profile
// @access  Public
router.get('/:id', asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id)
        .select('-password -riskSignals -email');

    if (!user) {
        throw new NotFoundError('User not found');
    }

    // Get recent auctions
    const recentAuctions = await Auction.find({ createdBy: user._id })
        .sort({ createdAt: -1 })
        .limit(6)
        .select('title currentPrice status imageUrl endTime');

    res.json({
        success: true,
        user: {
            id: user._id,
            username: user.username,
            profile: user.profile,
            stats: user.stats,
            rating: {
                asSellerScore: user.rating.asSellerScore,
                asSellerCount: user.rating.asSellerCount,
                asBuyerScore: user.rating.asBuyerScore,
                asBuyerCount: user.rating.asBuyerCount,
                breakdown: user.rating.breakdown
            },
            trustScore: user.trustScore,
            verification: user.verification,
            badges: user.badges,
            createdAt: user.createdAt
        },
        recentAuctions
    });
}));

// @route   PUT /api/users/me
// @desc    Update own profile
// @access  Private
router.put('/me', protect, asyncHandler(async (req, res) => {
    const { bio, avatarUrl, location, website } = req.body;

    const user = await User.findById(req.user._id);

    if (bio !== undefined) user.profile.bio = bio;
    if (avatarUrl !== undefined) user.profile.avatarUrl = avatarUrl;
    if (location !== undefined) user.profile.location = location;
    if (website !== undefined) user.profile.website = website;

    await user.save();

    logger.info(`Profile updated for user ${user.username}`);

    res.json({
        success: true,
        user: {
            id: user._id,
            username: user.username,
            profile: user.profile
        }
    });
}));

// @route   GET /api/users/:id/stats
// @desc    Get detailed user statistics
// @access  Public
router.get('/:id/stats', asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        throw new NotFoundError('User not found');
    }

    // Get additional computed stats
    const activeAuctions = await Auction.countDocuments({
        createdBy: user._id,
        status: 'active'
    });

    const completedAuctions = await Auction.countDocuments({
        createdBy: user._id,
        status: 'closed'
    });

    res.json({
        success: true,
        stats: {
            ...user.stats.toObject(),
            activeAuctions,
            completedAuctions,
            accountAgeDays: user.accountAgeDays,
            totalRatings: user.rating.asSellerCount + user.rating.asBuyerCount
        }
    });
}));

// @route   GET /api/users/:id/ratings
// @desc    Get user ratings
// @access  Public
router.get('/:id/ratings', asyncHandler(async (req, res) => {
    const { page = 1, limit = 20, role } = req.query;

    const result = await ratingService.getUserRatings(req.params.id, {
        page: parseInt(page),
        limit: parseInt(limit),
        role
    });

    res.json({
        success: true,
        ...result
    });
}));

// @route   POST /api/users/:id/rate
// @desc    Submit rating for a user (after auction)
// @access  Private
router.post('/:id/rate', protect, asyncHandler(async (req, res) => {
    const { auctionId, score, comment } = req.body;

    if (!auctionId || !score) {
        throw new ValidationError('Auction ID and score are required');
    }

    if (score < 1 || score > 5) {
        throw new ValidationError('Score must be between 1 and 5');
    }

    // Verify auction exists and is completed
    const auction = await Auction.findById(auctionId);
    if (!auction) {
        throw new NotFoundError('Auction not found');
    }

    if (auction.status !== 'closed') {
        throw new ValidationError('Can only rate after auction is completed');
    }

    // Determine role and verify eligibility
    const toUserId = req.params.id;
    const fromUserId = req.user._id.toString();

    let role;
    if (auction.createdBy.toString() === toUserId && auction.highestBidder?.toString() === fromUserId) {
        // Buyer rating seller
        role = 'seller';
    } else if (auction.highestBidder?.toString() === toUserId && auction.createdBy.toString() === fromUserId) {
        // Seller rating buyer
        role = 'buyer';
    } else {
        throw new ValidationError('You are not eligible to rate this transaction');
    }

    const rating = await ratingService.submitRating({
        fromUserId,
        toUserId,
        auctionId,
        role,
        score,
        comment,
        transactionValue: auction.currentPrice
    });

    res.status(201).json({
        success: true,
        message: 'Rating submitted successfully',
        rating
    });
}));

// @route   GET /api/users/:id/trust
// @desc    Get trust analysis for a user
// @access  Public
router.get('/:id/trust', asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        throw new NotFoundError('User not found');
    }

    const summary = await ratingService.getRatingSummary(req.params.id);

    res.json({
        success: true,
        trust: {
            score: user.trustScore,
            level: user.trustScore >= 80 ? 'high' : user.trustScore >= 50 ? 'medium' : 'low',
            verification: user.verification,
            badges: user.badges,
            ratingSummary: summary
        }
    });
}));

// @route   GET /api/auctions/:id/analyze
// @desc    Get fraud analysis for an auction
// @access  Public
router.get('/auctions/:id/analyze', asyncHandler(async (req, res) => {
    const analysis = await fraudDetection.analyzeAuction(req.params.id);

    res.json({
        success: true,
        analysis
    });
}));

// @route   GET /api/users/:id/history
// @desc    Get user's auction history (created, won, participated)
// @access  Public
router.get('/:id/history', asyncHandler(async (req, res) => {
    const { type = 'all', page = 1, limit = 10 } = req.query;
    const userId = req.params.id;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    let query = {};
    let results = [];

    if (type === 'created' || type === 'all') {
        // Auctions created by user
        const created = await Auction.find({ createdBy: userId })
            .populate('highestBidder', 'username')
            .sort({ createdAt: -1 })
            .skip(type === 'created' ? skip : 0)
            .limit(type === 'created' ? parseInt(limit) : 5)
            .lean();

        results.push(...created.map(a => ({ ...a, _type: 'created' })));
    }

    if (type === 'won' || type === 'all') {
        // Auctions won by user
        const won = await Auction.find({
            highestBidder: userId,
            status: 'closed'
        })
            .populate('createdBy', 'username email profile')
            .sort({ endTime: -1 })
            .skip(type === 'won' ? skip : 0)
            .limit(type === 'won' ? parseInt(limit) : 5)
            .lean();

        results.push(...won.map(a => ({ ...a, _type: 'won' })));
    }

    if (type === 'participated' || type === 'all') {
        // Auctions participated in (via bids)
        const Bid = require('../models/Bid');
        const participatedAuctionIds = await Bid.distinct('auction', { bidder: userId });

        const participated = await Auction.find({
            _id: { $in: participatedAuctionIds },
            highestBidder: { $ne: userId } // Exclude won auctions
        })
            .populate('createdBy', 'username')
            .populate('highestBidder', 'username')
            .sort({ endTime: -1 })
            .skip(type === 'participated' ? skip : 0)
            .limit(type === 'participated' ? parseInt(limit) : 5)
            .lean();

        results.push(...participated.map(a => ({ ...a, _type: 'participated' })));
    }

    // Sort by date if showing all
    if (type === 'all') {
        results.sort((a, b) => new Date(b.endTime || b.createdAt) - new Date(a.endTime || a.createdAt));
        results = results.slice(0, parseInt(limit));
    }

    res.json({
        success: true,
        history: results,
        page: parseInt(page),
        type
    });
}));

// @route   POST /api/auctions/:id/confirm-payment
// @desc    Confirm payment for won auction (called by seller)
// @access  Private
router.post('/auctions/:id/confirm-payment', protect, asyncHandler(async (req, res) => {
    const auction = await Auction.findById(req.params.id);

    if (!auction) {
        throw new NotFoundError('Auction not found');
    }

    // Only seller can confirm payment
    if (auction.createdBy.toString() !== req.user._id.toString()) {
        throw new ValidationError('Only the seller can confirm payment');
    }

    if (auction.status !== 'closed') {
        throw new ValidationError('Auction must be closed');
    }

    if (auction.paymentStatus === 'paid') {
        throw new ValidationError('Payment already confirmed');
    }

    auction.paymentStatus = 'paid';
    auction.paidAt = new Date();
    await auction.save();

    logger.info(`Payment confirmed for auction ${auction.title}`);

    res.json({
        success: true,
        message: 'Payment confirmed successfully'
    });
}));

module.exports = router;
