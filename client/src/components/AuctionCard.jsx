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

const AuctionCard = ({ auction, remainingTime }) => {
    const isUrgent = remainingTime && remainingTime < 300000; // Less than 5 minutes
    const isEnded = remainingTime <= 0 || auction.status === 'closed';

    return (
        <Link to={`/auction/${auction._id}`} className="card auction-card">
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

                <div className="auction-card-footer">
                    <span className="auction-card-bids">
                        {auction.bidCount || 0} bids
                    </span>
                    <span className="btn btn-secondary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}>
                        View Auction →
                    </span>
                </div>
            </div>
        </Link>
    );
};

export default AuctionCard;
