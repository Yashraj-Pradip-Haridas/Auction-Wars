const Auction = require('../models/Auction');

class TimerService {
    constructor(io) {
        this.io = io;
        this.timers = new Map();
        this.checkInterval = null;
    }

    start() {
        // Check auctions every second
        this.checkInterval = setInterval(() => this.checkAuctions(), 1000);
        console.log('Timer service started');
    }

    stop() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        this.timers.clear();
        console.log('Timer service stopped');
    }

    async checkAuctions() {
        try {
            // Find all active auctions
            const activeAuctions = await Auction.find({ status: 'active' })
                .populate('highestBidder', 'username');

            const now = Date.now();

            for (const auction of activeAuctions) {
                const remainingTime = auction.endTime.getTime() - now;
                const auctionId = auction._id.toString();

                if (remainingTime <= 0) {
                    // Auction has ended
                    auction.status = 'closed';
                    await auction.save();

                    // Notify all users in the room
                    this.io.to(auctionId).emit('auction_closed', {
                        auctionId,
                        winner: auction.highestBidder,
                        finalPrice: auction.currentPrice
                    });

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
}

module.exports = TimerService;
