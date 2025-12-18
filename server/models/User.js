const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: [true, 'Username is required'],
        unique: true,
        trim: true,
        minlength: [3, 'Username must be at least 3 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        trim: true,
        lowercase: true,
        match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [6, 'Password must be at least 6 characters'],
        select: false
    },

    // Profile Information
    profile: {
        bio: {
            type: String,
            maxlength: [500, 'Bio cannot exceed 500 characters'],
            default: ''
        },
        avatarUrl: {
            type: String,
            default: ''
        },
        location: {
            type: String,
            maxlength: [100, 'Location cannot exceed 100 characters'],
            default: ''
        },
        website: {
            type: String,
            default: ''
        }
    },

    // User Statistics
    stats: {
        auctionsCreated: { type: Number, default: 0 },
        auctionsWon: { type: Number, default: 0 },
        auctionsParticipated: { type: Number, default: 0 },
        totalBidsPlaced: { type: Number, default: 0 },
        totalSpent: { type: Number, default: 0 },
        totalEarned: { type: Number, default: 0 }
    },

    // Rating Information
    rating: {
        asSellerScore: { type: Number, default: 0, min: 0, max: 5 },
        asSellerCount: { type: Number, default: 0 },
        asBuyerScore: { type: Number, default: 0, min: 0, max: 5 },
        asBuyerCount: { type: Number, default: 0 },
        breakdown: {
            oneStar: { type: Number, default: 0 },
            twoStar: { type: Number, default: 0 },
            threeStar: { type: Number, default: 0 },
            fourStar: { type: Number, default: 0 },
            fiveStar: { type: Number, default: 0 }
        }
    },

    // Trust & Verification
    trustScore: {
        type: Number,
        default: 50, // Start at neutral
        min: 0,
        max: 100
    },

    verification: {
        email: { type: Boolean, default: false },
        phone: { type: Boolean, default: false },
        identity: { type: Boolean, default: false }
    },

    badges: [{
        type: {
            type: String,
            enum: ['verified_seller', 'top_rated', 'power_bidder', 'trusted', 'new_user', 'premium']
        },
        earnedAt: { type: Date, default: Date.now }
    }],

    // Fraud Detection Signals
    riskSignals: {
        sameIpBidding: { type: Number, default: 0 },
        bidVelocityAnomalies: { type: Number, default: 0 },
        auctionCancellations: { type: Number, default: 0 },
        reportedCount: { type: Number, default: 0 },
        nonPaymentCount: { type: Number, default: 0 },
        lastAnalyzed: { type: Date }
    },

    // Ban System
    isBanned: {
        type: Boolean,
        default: false
    },
    banExpiry: {
        type: Date
    },
    banReason: {
        type: String
    },
    banHistory: [{
        reason: { type: String, enum: ['non_payment', 'fraud', 'abuse', 'other'] },
        auctionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction' },
        auctionTitle: String,
        amount: Number,
        banDuration: Number, // hours
        createdAt: { type: Date, default: Date.now }
    }],

    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Indexes
userSchema.index({ 'rating.asSellerScore': -1 });
userSchema.index({ trustScore: -1 });
userSchema.index({ createdAt: 1 });

// Hash password before saving
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();

    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Virtual for overall rating
userSchema.virtual('overallRating').get(function () {
    const sellerWeight = this.rating.asSellerCount;
    const buyerWeight = this.rating.asBuyerCount;
    const totalWeight = sellerWeight + buyerWeight;

    if (totalWeight === 0) return 0;

    return (
        (this.rating.asSellerScore * sellerWeight + this.rating.asBuyerScore * buyerWeight) /
        totalWeight
    ).toFixed(1);
});

// Virtual for account age in days
userSchema.virtual('accountAgeDays').get(function () {
    return Math.floor((Date.now() - this.createdAt) / (1000 * 60 * 60 * 24));
});

// Method to update trust score
userSchema.methods.recalculateTrustScore = function () {
    let score = 50; // Base score

    // Positive factors
    if (this.verification.email) score += 10;
    if (this.verification.phone) score += 15;
    if (this.verification.identity) score += 20;

    // Rating factor (up to +15)
    const overallRating = parseFloat(this.overallRating) || 0;
    score += (overallRating / 5) * 15;

    // Account age factor (up to +10)
    const ageDays = this.accountAgeDays;
    score += Math.min(ageDays / 30, 10);

    // Negative factors (risk signals)
    score -= this.riskSignals.sameIpBidding * 10;
    score -= this.riskSignals.bidVelocityAnomalies * 5;
    score -= this.riskSignals.auctionCancellations * 3;
    score -= this.riskSignals.reportedCount * 8;

    // Clamp to 0-100
    this.trustScore = Math.max(0, Math.min(100, Math.round(score)));
    this.riskSignals.lastAnalyzed = new Date();

    return this.trustScore;
};

// Method to add badge
userSchema.methods.addBadge = function (badgeType) {
    const hasBadge = this.badges.some(b => b.type === badgeType);
    if (!hasBadge) {
        this.badges.push({ type: badgeType });
    }
};

module.exports = mongoose.model('User', userSchema);
