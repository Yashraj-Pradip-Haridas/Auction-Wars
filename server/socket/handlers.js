const Auction = require('../models/Auction');
const Bid = require('../models/Bid');

const setupSocketHandlers = (io) => {
    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.user.username} (${socket.id})`);

        // Join auction room
        socket.on('join_auction', async (auctionId) => {
            try {
                const auction = await Auction.findById(auctionId)
                    .populate('createdBy', 'username')
                    .populate('highestBidder', 'username');

                if (!auction) {
                    socket.emit('error', { message: 'Auction not found' });
                    return;
                }

                // Join the room
                socket.join(auctionId);
                console.log(`${socket.user.username} joined auction: ${auctionId}`);

                // Send current auction state to the user
                const bids = await Bid.find({ auction: auctionId })
                    .populate('bidder', 'username')
                    .sort({ timestamp: -1 })
                    .limit(10);

                socket.emit('auction_state', {
                    auction,
                    bids,
                    remainingTime: Math.max(0, auction.endTime - Date.now())
                });
            } catch (error) {
                socket.emit('error', { message: 'Failed to join auction' });
            }
        });

        // Leave auction room
        socket.on('leave_auction', (auctionId) => {
            socket.leave(auctionId);
            console.log(`${socket.user.username} left auction: ${auctionId}`);
        });

        // Place bid
        socket.on('place_bid', async ({ auctionId, amount }) => {
            try {
                const auction = await Auction.findById(auctionId);

                if (!auction) {
                    socket.emit('bid_rejected', { message: 'Auction not found' });
                    return;
                }

                // Check if auction is still active
                if (auction.status !== 'active') {
                    socket.emit('bid_rejected', { message: 'Auction is no longer active' });
                    return;
                }

                // Check if auction has expired
                if (new Date() > auction.endTime) {
                    auction.status = 'closed';
                    await auction.save();
                    socket.emit('bid_rejected', { message: 'Auction has ended' });
                    io.to(auctionId).emit('auction_closed', {
                        auction,
                        winner: auction.highestBidder
                    });
                    return;
                }

                // Validate bid amount
                if (amount <= auction.currentPrice) {
                    socket.emit('bid_rejected', {
                        message: `Bid must be higher than current price: $${auction.currentPrice}`
                    });
                    return;
                }

                // Check if user is bidding on their own auction
                if (auction.createdBy.toString() === socket.user._id.toString()) {
                    socket.emit('bid_rejected', { message: 'Cannot bid on your own auction' });
                    return;
                }

                // Create the bid
                const bid = await Bid.create({
                    auction: auctionId,
                    bidder: socket.user._id,
                    amount
                });

                // Update auction
                auction.currentPrice = amount;
                auction.highestBidder = socket.user._id;
                auction.bidCount += 1;
                await auction.save();

                // Populate bid info
                await bid.populate('bidder', 'username');

                // Notify the bidder
                socket.emit('bid_accepted', {
                    message: 'Bid placed successfully',
                    bid
                });

                // Broadcast new bid to all users in the room
                io.to(auctionId).emit('new_bid', {
                    bid,
                    currentPrice: auction.currentPrice,
                    highestBidder: {
                        _id: socket.user._id,
                        username: socket.user.username
                    },
                    bidCount: auction.bidCount
                });

                console.log(`New bid: $${amount} by ${socket.user.username} on auction ${auctionId}`);
            } catch (error) {
                console.error('Bid error:', error);
                socket.emit('bid_rejected', { message: 'Failed to place bid' });
            }
        });

        // Disconnect
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.user.username} (${socket.id})`);
        });
    });
};

module.exports = setupSocketHandlers;
