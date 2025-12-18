const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema({
    // Who is giving the rating
    from: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Who is receiving the rating
    to: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Related auction
    auction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Auction',
        required: true
    },
    // Role of the person being rated
    role: {
        type: String,
        enum: ['seller', 'buyer'],
        required: true
    },
    // Rating score (1-5 stars)
    score: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    // Optional comment
    comment: {
        type: String,
        maxlength: [500, 'Comment cannot exceed 500 characters'],
        default: ''
    },
    // Transaction value at time of rating (for weighted calculations)
    transactionValue: {
        type: Number,
        default: 0
    },
    // Flags
    isDisputed: {
        type: Boolean,
        default: false
    },
    isHidden: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Indexes
ratingSchema.index({ to: 1, createdAt: -1 });
ratingSchema.index({ from: 1, createdAt: -1 });
ratingSchema.index({ auction: 1 });
ratingSchema.index({ to: 1, role: 1 });

// Prevent duplicate ratings for same auction
ratingSchema.index({ from: 1, auction: 1 }, { unique: true });

// Static method to calculate weighted rating for a user
ratingSchema.statics.calculateWeightedRating = async function (userId, role = null) {
    const matchQuery = { to: userId, isHidden: false };
    if (role) matchQuery.role = role;

    const ratings = await this.find(matchQuery).sort({ createdAt: -1 }).limit(100);

    if (ratings.length === 0) {
        return { score: 0, count: 0 };
    }

    let weightedSum = 0;
    let weightSum = 0;

    const now = Date.now();
    const sixMonthsMs = 180 * 24 * 60 * 60 * 1000;

    for (const rating of ratings) {
        // Recency decay factor (e^(-days/180))
        const ageMs = now - rating.createdAt.getTime();
        const recencyFactor = Math.exp(-ageMs / sixMonthsMs);

        // Transaction value factor (log scale)
        const valueFactor = Math.log(rating.transactionValue + 1) / 10 || 0.1;

        // Combined weight (minimum 0.1 to not zero out old ratings)
        const weight = Math.max(0.1, recencyFactor * (1 + valueFactor));

        weightedSum += rating.score * weight;
        weightSum += weight;
    }

    const weightedScore = weightSum > 0 ? weightedSum / weightSum : 0;

    return {
        score: Math.round(weightedScore * 10) / 10, // Round to 1 decimal
        count: ratings.length
    };
};

// Static method to get rating breakdown
ratingSchema.statics.getRatingBreakdown = async function (userId) {
    const breakdown = await this.aggregate([
        { $match: { to: new mongoose.Types.ObjectId(userId), isHidden: false } },
        {
            $group: {
                _id: '$score',
                count: { $sum: 1 }
            }
        }
    ]);

    const result = {
        oneStar: 0,
        twoStar: 0,
        threeStar: 0,
        fourStar: 0,
        fiveStar: 0
    };

    for (const b of breakdown) {
        switch (b._id) {
            case 1: result.oneStar = b.count; break;
            case 2: result.twoStar = b.count; break;
            case 3: result.threeStar = b.count; break;
            case 4: result.fourStar = b.count; break;
            case 5: result.fiveStar = b.count; break;
        }
    }

    return result;
};

module.exports = mongoose.model('Rating', ratingSchema);
