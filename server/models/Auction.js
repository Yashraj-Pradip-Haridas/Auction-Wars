const mongoose = require('mongoose');

const auctionSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Auction title is required'],
        trim: true,
        maxlength: [100, 'Title cannot exceed 100 characters']
    },
    description: {
        type: String,
        required: [true, 'Description is required'],
        maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    imageUrl: {
        type: String,
        default: ''
    },
    startingPrice: {
        type: Number,
        required: [true, 'Starting price is required'],
        min: [0, 'Starting price cannot be negative']
    },
    currentPrice: {
        type: Number,
        default: function () {
            return this.startingPrice;
        }
    },
    highestBidder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    endTime: {
        type: Date,
        required: [true, 'End time is required']
    },
    status: {
        type: String,
        enum: ['active', 'closed', 'cancelled'],
        default: 'active'
    },
    bidCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Index for querying active auctions
auctionSchema.index({ status: 1, endTime: 1 });

// Virtual to check if auction is expired
auctionSchema.virtual('isExpired').get(function () {
    return new Date() > this.endTime;
});

module.exports = mongoose.model('Auction', auctionSchema);
