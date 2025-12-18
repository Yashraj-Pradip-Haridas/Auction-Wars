const Rating = require('../models/Rating');
const User = require('../models/User');
const logger = require('../utils/logger');

class RatingService {
    /**
     * Submit a rating after auction completion
     */
    async submitRating({ fromUserId, toUserId, auctionId, role, score, comment, transactionValue }) {
        // Check if rating already exists
        const existingRating = await Rating.findOne({ from: fromUserId, auction: auctionId });
        if (existingRating) {
            throw new Error('You have already rated this transaction');
        }

        // Create rating
        const rating = await Rating.create({
            from: fromUserId,
            to: toUserId,
            auction: auctionId,
            role,
            score,
            comment,
            transactionValue
        });

        // Update user's rating
        await this.updateUserRating(toUserId);

        logger.info(`Rating submitted: ${score} stars from ${fromUserId} to ${toUserId}`);

        return rating;
    }

    /**
     * Update user's aggregate rating
     */
    async updateUserRating(userId) {
        const user = await User.findById(userId);
        if (!user) return null;

        // Calculate weighted ratings
        const sellerRating = await Rating.calculateWeightedRating(userId, 'seller');
        const buyerRating = await Rating.calculateWeightedRating(userId, 'buyer');
        const breakdown = await Rating.getRatingBreakdown(userId);

        // Update user document
        user.rating.asSellerScore = sellerRating.score;
        user.rating.asSellerCount = sellerRating.count;
        user.rating.asBuyerScore = buyerRating.score;
        user.rating.asBuyerCount = buyerRating.count;
        user.rating.breakdown = breakdown;

        // Recalculate trust score
        user.recalculateTrustScore();

        // Check for badges
        this.checkAndAwardBadges(user);

        await user.save();

        return user;
    }

    /**
     * Check and award badges based on user stats
     */
    checkAndAwardBadges(user) {
        const totalRatings = user.rating.asSellerCount + user.rating.asBuyerCount;
        const overallRating = parseFloat(user.overallRating) || 0;

        // Top Rated: 4.5+ rating with 10+ reviews
        if (overallRating >= 4.5 && totalRatings >= 10) {
            user.addBadge('top_rated');
        }

        // Power Bidder: 50+ bids placed
        if (user.stats.totalBidsPlaced >= 50) {
            user.addBadge('power_bidder');
        }

        // Verified Seller: 20+ completed auctions with good rating
        if (user.stats.auctionsCreated >= 20 && user.rating.asSellerScore >= 4.0) {
            user.addBadge('verified_seller');
        }

        // Trusted: Trust score 80+
        if (user.trustScore >= 80) {
            user.addBadge('trusted');
        }

        // New User badge (auto-added for accounts < 30 days)
        if (user.accountAgeDays < 30) {
            user.addBadge('new_user');
        }
    }

    /**
     * Get ratings for a user
     */
    async getUserRatings(userId, options = {}) {
        const { page = 1, limit = 20, role = null } = options;

        const query = { to: userId, isHidden: false };
        if (role) query.role = role;

        const [ratings, total] = await Promise.all([
            Rating.find(query)
                .populate('from', 'username profile.avatarUrl')
                .populate('auction', 'title')
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            Rating.countDocuments(query)
        ]);

        return {
            ratings,
            total,
            page,
            pages: Math.ceil(total / limit)
        };
    }

    /**
     * Get rating summary for display
     */
    async getRatingSummary(userId) {
        const user = await User.findById(userId);
        if (!user) return null;

        return {
            overallRating: user.overallRating,
            asSellerScore: user.rating.asSellerScore,
            asSellerCount: user.rating.asSellerCount,
            asBuyerScore: user.rating.asBuyerScore,
            asBuyerCount: user.rating.asBuyerCount,
            breakdown: user.rating.breakdown,
            trustScore: user.trustScore,
            badges: user.badges
        };
    }
}

module.exports = new RatingService();
