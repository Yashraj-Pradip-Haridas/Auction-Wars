import { Link } from 'react-router-dom';

// Format time remaining
const formatTime = (ms) => {
    if (ms <= 0) return 'Ended';

    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
    const days = Math.floor(ms / (1000 * 60 * 60 * 24));

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m ${seconds}s`;
};

// Trust indicator component
const TrustIndicator = ({ score }) => {
    const getColor = (s) => {
        if (s >= 80) return '#10b981';
        if (s >= 50) return '#f59e0b';
        return '#ef4444';
    };

    const getLabel = (s) => {
        if (s >= 80) return 'Trusted';
        if (s >= 50) return 'Verified';
        return 'New';
    };

    return (
        <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.65rem',
            color: getColor(score),
            fontWeight: 600
        }}>
            <span style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: getColor(score)
            }} />
            {getLabel(score)}
        </span>
    );
};

const AuctionCard = ({ auction, remainingTime }) => {
    const isUrgent = remainingTime && remainingTime < 300000; // Less than 5 minutes
    const isEnded = remainingTime <= 0 || auction.status === 'closed';
    const seller = auction.createdBy;

    return (
        <div className="card auction-card">
            <Link to={`/auction/${auction._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div style={{ position: 'relative' }}>
                    {auction.imageUrl ? (
                        <img
                            src={auction.imageUrl}
                            alt={auction.title}
                            className="card-image"
                        />
                    ) : (
                        <div className="card-image" style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'linear-gradient(135deg, var(--bg-elevated) 0%, var(--bg-card) 100%)'
                        }}>
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <path d="M21 15l-5-5L5 21" />
                            </svg>
                        </div>
                    )}
                    <span className={`auction-card-badge ${isEnded ? 'closed' : ''}`}>
                        {isEnded ? 'Closed' : 'Live'}
                    </span>
                </div>

                <div className="card-body">
                    <h3 className="card-title">{auction.title}</h3>
                    <p className="card-description">{auction.description}</p>

                    <div className="auction-card-price">
                        <span className="auction-card-price-label">Current Bid</span>
                        <span className="auction-card-price-value">
                            ${auction.currentPrice?.toLocaleString()}
                        </span>
                    </div>

                    <div className={`auction-card-timer ${isEnded ? 'ended' : isUrgent ? 'urgent' : ''}`}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <path d="M12 6v6l4 2" />
                        </svg>
                        {isEnded ? 'Auction Ended' : formatTime(remainingTime)}
                    </div>
                </div>
            </Link>

            {/* Seller Info Row */}
            <div style={{
                padding: '0.75rem 1rem',
                borderTop: '1px solid var(--border-color)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--bg-tertiary)',
                borderRadius: '0 0 12px 12px'
            }}>
                {seller && (
                    <Link
                        to={`/profile/${seller._id}`}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            textDecoration: 'none',
                            color: 'inherit'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            background: 'var(--accent-gradient)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            color: 'white'
                        }}>
                            {seller.username?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <div style={{ fontSize: '0.8rem', fontWeight: 500 }}>
                                {seller.username}
                            </div>
                            {seller.trustScore !== undefined && (
                                <TrustIndicator score={seller.trustScore} />
                            )}
                        </div>
                    </Link>
                )}

                <span style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-muted)'
                }}>
                    {auction.bidCount || 0} bids
                </span>
            </div>
        </div>
    );
};

export default AuctionCard;
