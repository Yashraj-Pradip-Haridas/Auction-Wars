const Auction = require('../models/Auction');
const User = require('../models/User');
const { handleAuctionCompletion } = require('../socket/handlers');

class TimerService {
    constructor(io) {
        this.io = io;
        this.timers = new Map();
        this.checkInterval = null;
    }

    start() {
        // Check auctions every second
        this.checkInterval = setInterval(() => this.checkAuctions(), 1000);

        // Check for unpaid auctions every hour
        this.paymentCheckInterval = setInterval(() => this.checkUnpaidAuctions(), 60 * 60 * 1000);

        console.log('Timer service started');
    }

    stop() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        if (this.paymentCheckInterval) {
            clearInterval(this.paymentCheckInterval);
            this.paymentCheckInterval = null;
        }
        this.timers.clear();
        console.log('Timer service stopped');
    }

    async checkAuctions() {
        try {
            // Find all active auctions
            const activeAuctions = await Auction.find({ status: 'active' })
                .populate('createdBy', 'username email profile')
                .populate('highestBidder', 'username email');

            const now = Date.now();

            for (const auction of activeAuctions) {
                const remainingTime = auction.endTime.getTime() - now;
                const auctionId = auction._id.toString();

                if (remainingTime <= 0) {
                    // Auction has ended
                    auction.status = 'closed';
                    auction.paymentDeadline = new Date(now + 48 * 60 * 60 * 1000); // 48 hours to pay
                    await auction.save();

                    // Handle completion (update stats, notify users)
                    await handleAuctionCompletion(this.io, auction);

                    console.log(`Auction closed: ${auction.title} - Winner: ${auction.highestBidder?.username || 'No bids'}`);
                } else {
                    // Send timer update to users in this auction room
                    this.io.to(auctionId).emit('timer_update', {
                        auctionId,
                        remainingTime: Math.max(0, remainingTime)
                    });
                }
            }
        } catch (error) {
            console.error('Timer service error:', error);
        }
    }

    // Check for unpaid auctions and apply bans
    async checkUnpaidAuctions() {
        try {
            const now = new Date();

            // Find closed auctions past payment deadline that aren't paid
            const unpaidAuctions = await Auction.find({
                status: 'closed',
                paymentStatus: { $ne: 'paid' },
                paymentDeadline: { $lt: now },
                highestBidder: { $exists: true, $ne: null }
            }).populate('highestBidder');

            for (const auction of unpaidAuctions) {
                if (!auction.highestBidder) continue;

                // Mark auction as payment failed
                auction.paymentStatus = 'failed';
                await auction.save();

                // Apply ban to non-paying winner
                await this.applyNonPaymentBan(auction.highestBidder._id, auction);

                console.log(`Non-payment ban applied to ${auction.highestBidder.username} for auction: ${auction.title}`);
            }
        } catch (error) {
            console.error('Unpaid auction check error:', error);
        }
    }

    // Ban calculation algorithm based on user history
    async applyNonPaymentBan(userId, auction) {
        const user = await User.findById(userId);
        if (!user) return;

        // Get previous non-payment count
        const previousOffenses = user.banHistory?.filter(b => b.reason === 'non_payment').length || 0;

        // Progressive ban duration algorithm
        // 1st offense: 24 hours
        // 2nd offense: 72 hours (3 days)
        // 3rd offense: 168 hours (7 days)
        // 4th+ offense: 720 hours (30 days)
        const banDurations = [24, 72, 168, 720];
        const banHours = banDurations[Math.min(previousOffenses, banDurations.length - 1)];

        const banExpiry = new Date(Date.now() + banHours * 60 * 60 * 1000);

        // Update user with ban
        user.isBanned = true;
        user.banExpiry = banExpiry;
        user.banReason = `Non-payment for auction: ${auction.title}`;

        // Add to ban history
        if (!user.banHistory) user.banHistory = [];
        user.banHistory.push({
            reason: 'non_payment',
            auctionId: auction._id,
            auctionTitle: auction.title,
            amount: auction.currentPrice,
            banDuration: banHours,
            createdAt: new Date()
        });

        // Increase risk signals
        user.riskSignals.reportedCount += 1;
        user.recalculateTrustScore();

        await user.save();

        return { banHours, banExpiry };
    }
}

module.exports = TimerService;
