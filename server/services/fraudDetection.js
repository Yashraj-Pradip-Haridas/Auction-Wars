const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const User = require('../models/User');
const logger = require('../utils/logger');

class FraudDetectionService {
    constructor() {
        // Risk weights for different signals
        this.weights = {
            shillBidding: 30,
            bidVelocity: 15,
            priceAnomaly: 15,
            newAccount: 10,
            ratingMismatch: 20,
            withdrawalRate: 10
        };
    }

    /**
     * Analyze an auction for fraud signals
     * @param {string} auctionId 
     * @returns {Object} Analysis result with risk score and signals
     */
    async analyzeAuction(auctionId) {
        const auction = await Auction.findById(auctionId)
            .populate('createdBy')
            .populate('highestBidder');

        if (!auction) {
            throw new Error('Auction not found');
        }

        const signals = [];
        let riskScore = 0;

        // 1. Check for shill bidding (same creator bidding on own auction indirectly)
        const shillResult = await this.detectShillBidding(auction);
        if (shillResult.detected) {
            signals.push({ type: 'shill_bidding', severity: 'high', details: shillResult.details });
            riskScore += this.weights.shillBidding;
        }

        // 2. Check bid velocity anomalies
        const velocityResult = await this.analyzeBidVelocity(auctionId);
        if (velocityResult.anomalyDetected) {
            signals.push({ type: 'bid_velocity', severity: 'medium', details: velocityResult.details });
            riskScore += this.weights.bidVelocity;
        }

        // 3. Check price anomaly
        const priceResult = await this.analyzePriceAnomaly(auction);
        if (priceResult.anomalyDetected) {
            signals.push({ type: 'price_anomaly', severity: 'medium', details: priceResult.details });
            riskScore += this.weights.priceAnomaly;
        }

        // 4. Check if seller is new account
        if (auction.createdBy) {
            const accountAgeDays = Math.floor(
                (Date.now() - auction.createdBy.createdAt) / (1000 * 60 * 60 * 24)
            );
            if (accountAgeDays < 7) {
                signals.push({
                    type: 'new_account',
                    severity: 'low',
                    details: `Account is only ${accountAgeDays} days old`
                });
                riskScore += this.weights.newAccount;
            }
        }

        // 5. Check seller rating mismatch
        const ratingResult = await this.checkRatingMismatch(auction.createdBy);
        if (ratingResult.mismatchDetected) {
            signals.push({ type: 'rating_mismatch', severity: 'medium', details: ratingResult.details });
            riskScore += this.weights.ratingMismatch;
        }

        // Calculate trust level
        const trustLevel = this.calculateTrustLevel(riskScore);

        return {
            auctionId,
            riskScore: Math.min(100, riskScore),
            trustLevel,
            signals,
            analyzedAt: new Date(),
            recommendation: this.getRecommendation(riskScore)
        };
    }

    /**
     * Detect shill bidding patterns
     */
    async detectShillBidding(auction) {
        const bids = await Bid.find({ auction: auction._id })
            .populate('bidder')
            .sort({ timestamp: 1 });

        if (bids.length < 3) {
            return { detected: false };
        }

        const creatorId = auction.createdBy._id.toString();
        const suspiciousBidders = new Set();

        for (const bid of bids) {
            if (!bid.bidder) continue;

            // Check if bidder account was created very recently before this auction
            const bidderAge = auction.createdAt - bid.bidder.createdAt;
            const daysBefore = bidderAge / (1000 * 60 * 60 * 24);

            if (daysBefore < 2 && daysBefore >= 0) {
                suspiciousBidders.add(bid.bidder._id.toString());
            }

            // Check if bidder only bids on this seller's auctions
            const bidderAuctions = await Bid.distinct('auction', { bidder: bid.bidder._id });
            const sellerAuctions = await Auction.find({ createdBy: creatorId }).distinct('_id');

            const overlapCount = bidderAuctions.filter(a =>
                sellerAuctions.some(s => s.toString() === a.toString())
            ).length;

            if (bidderAuctions.length > 0 && overlapCount / bidderAuctions.length > 0.8) {
                suspiciousBidders.add(bid.bidder._id.toString());
            }
        }

        return {
            detected: suspiciousBidders.size > 0,
            details: `${suspiciousBidders.size} suspicious bidder(s) detected`
        };
    }

    /**
     * Analyze bid velocity for anomalies
     */
    async analyzeBidVelocity(auctionId) {
        const bids = await Bid.find({ auction: auctionId }).sort({ timestamp: 1 });

        if (bids.length < 5) {
            return { anomalyDetected: false };
        }

        // Calculate time gaps between bids
        const gaps = [];
        for (let i = 1; i < bids.length; i++) {
            gaps.push(bids[i].timestamp - bids[i - 1].timestamp);
        }

        // Check for suspiciously regular bidding patterns
        const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
        const variance = gaps.reduce((sum, gap) => sum + Math.pow(gap - avgGap, 2), 0) / gaps.length;
        const stdDev = Math.sqrt(variance);

        // Very low variance in timing can indicate automated/coordinated bidding
        const coefficientOfVariation = stdDev / avgGap;

        if (coefficientOfVariation < 0.1 && bids.length > 10) {
            return {
                anomalyDetected: true,
                details: 'Suspiciously regular bidding pattern detected'
            };
        }

        // Check for bid wars (rapid back-and-forth)
        const rapidBids = gaps.filter(g => g < 5000).length; // Less than 5 seconds
        if (rapidBids / gaps.length > 0.5) {
            return {
                anomalyDetected: true,
                details: 'Excessive rapid bidding detected'
            };
        }

        return { anomalyDetected: false };
    }

    /**
     * Analyze price anomalies
     */
    async analyzePriceAnomaly(auction) {
        // Get average starting price for similar auctions (same category/keywords)
        const titleWords = auction.title.toLowerCase().split(' ').slice(0, 3);

        const similarAuctions = await Auction.find({
            _id: { $ne: auction._id },
            status: 'closed',
            title: { $regex: titleWords.join('|'), $options: 'i' }
        }).limit(20);

        if (similarAuctions.length < 5) {
            return { anomalyDetected: false }; // Not enough data
        }

        const avgStartingPrice = similarAuctions.reduce((sum, a) => sum + a.startingPrice, 0) / similarAuctions.length;
        const avgFinalPrice = similarAuctions.reduce((sum, a) => sum + a.currentPrice, 0) / similarAuctions.length;

        // Check if starting price is unusually low (potential bait)
        if (auction.startingPrice < avgStartingPrice * 0.1) {
            return {
                anomalyDetected: true,
                details: `Starting price ($${auction.startingPrice}) is 90% below average ($${avgStartingPrice.toFixed(0)})`
            };
        }

        // Check if current price has exceeded typical range significantly
        if (auction.currentPrice > avgFinalPrice * 3) {
            return {
                anomalyDetected: true,
                details: `Current price ($${auction.currentPrice}) is 3x above typical final price ($${avgFinalPrice.toFixed(0)})`
            };
        }

        return { anomalyDetected: false };
    }

    /**
     * Check for rating mismatch
     */
    async checkRatingMismatch(user) {
        if (!user) return { mismatchDetected: false };

        const rating = user.rating?.asSellerScore || 0;
        const auctionCount = user.stats?.auctionsCreated || 0;

        // Low rating with high activity is suspicious
        if (auctionCount > 20 && rating < 2.5 && rating > 0) {
            return {
                mismatchDetected: true,
                details: `Seller has ${auctionCount} auctions but only ${rating}/5 rating`
            };
        }

        return { mismatchDetected: false };
    }

    /**
     * Calculate trust level based on risk score
     */
    calculateTrustLevel(riskScore) {
        if (riskScore <= 10) return 'high';
        if (riskScore <= 30) return 'medium';
        if (riskScore <= 50) return 'low';
        return 'very_low';
    }

    /**
     * Get recommendation based on risk score
     */
    getRecommendation(riskScore) {
        if (riskScore <= 10) {
            return 'This auction appears legitimate. Proceed with confidence.';
        }
        if (riskScore <= 30) {
            return 'Some minor concerns detected. Review seller profile before bidding.';
        }
        if (riskScore <= 50) {
            return 'Moderate risk detected. Exercise caution and verify seller credentials.';
        }
        return 'High risk detected. Consider avoiding this auction or request additional verification.';
    }

    /**
     * Update user risk signals and trust score
     */
    async updateUserRiskProfile(userId) {
        const user = await User.findById(userId);
        if (!user) return null;

        // Count cancellations
        const cancellations = await Auction.countDocuments({
            createdBy: userId,
            status: 'cancelled'
        });
        user.riskSignals.auctionCancellations = cancellations;

        // Recalculate trust score
        user.recalculateTrustScore();
        await user.save();

        logger.info(`Updated risk profile for user ${userId}: Trust score ${user.trustScore}`);

        return user;
    }
}

module.exports = new FraudDetectionService();
