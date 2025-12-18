import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

// Format time remaining
const formatTime = (ms) => {
    if (ms <= 0) return '00:00:00';

    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const LiveAuction = () => {
    const { id } = useParams();
    const { socket, isConnected } = useSocket();
    const { user } = useAuth();

    const [auction, setAuction] = useState(null);
    const [bids, setBids] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [remainingTime, setRemainingTime] = useState(0);

    // Bidding state
    const [bidAmount, setBidAmount] = useState('');
    const [bidError, setBidError] = useState('');
    const [bidSuccess, setBidSuccess] = useState('');
    const [bidding, setBidding] = useState(false);

    // Fetch auction data
    useEffect(() => {
        const fetchAuction = async () => {
            try {
                const response = await axios.get(`/api/auctions/${id}`);
                setAuction(response.data.auction);
                setBids(response.data.bids);
                setRemainingTime(Math.max(0, new Date(response.data.auction.endTime) - Date.now()));
            } catch (err) {
                setError('Failed to load auction');
            } finally {
                setLoading(false);
            }
        };

        fetchAuction();
    }, [id]);

    // Join auction room via WebSocket
    useEffect(() => {
        if (!socket || !isConnected || !id) return;

        socket.emit('join_auction', id);

        // Socket event listeners
        socket.on('auction_state', (data) => {
            setAuction(data.auction);
            setBids(data.bids);
            setRemainingTime(data.remainingTime);
        });

        socket.on('new_bid', (data) => {
            setAuction(prev => ({
                ...prev,
                currentPrice: data.currentPrice,
                highestBidder: data.highestBidder,
                bidCount: data.bidCount
            }));
            setBids(prev => [data.bid, ...prev.slice(0, 9)]);
        });

        socket.on('timer_update', (data) => {
            if (data.auctionId === id) {
                setRemainingTime(data.remainingTime);
            }
        });

        socket.on('auction_closed', (data) => {
            if (data.auctionId === id) {
                setAuction(prev => ({ ...prev, status: 'closed' }));
                setRemainingTime(0);
            }
        });

        socket.on('bid_accepted', (data) => {
            setBidSuccess(data.message);
            setBidError('');
            setBidAmount('');
            setBidding(false);
        });

        socket.on('bid_rejected', (data) => {
            setBidError(data.message);
            setBidSuccess('');
            setBidding(false);
        });

        return () => {
            socket.emit('leave_auction', id);
            socket.off('auction_state');
            socket.off('new_bid');
            socket.off('timer_update');
            socket.off('auction_closed');
            socket.off('bid_accepted');
            socket.off('bid_rejected');
        };
    }, [socket, isConnected, id]);

    // Handle bid submission
    const handleBid = (e) => {
        e.preventDefault();

        const amount = parseFloat(bidAmount);

        if (isNaN(amount) || amount <= 0) {
            setBidError('Please enter a valid bid amount');
            return;
        }

        if (amount <= auction.currentPrice) {
            setBidError(`Bid must be higher than $${auction.currentPrice}`);
            return;
        }

        setBidding(true);
        setBidError('');
        setBidSuccess('');

        socket.emit('place_bid', { auctionId: id, amount });
    };

    // Quick bid buttons
    const quickBidAmounts = auction ? [
        Math.ceil(auction.currentPrice * 1.05),
        Math.ceil(auction.currentPrice * 1.10),
        Math.ceil(auction.currentPrice * 1.25)
    ] : [];

    if (loading) {
        return (
            <div className="loading-page">
                <div className="spinner"></div>
                <p className="loading-text">Loading auction...</p>
            </div>
        );
    }

    if (error || !auction) {
        return (
            <div className="page">
                <div className="container" style={{ textAlign: 'center', paddingTop: '4rem' }}>
                    <h2>Auction not found</h2>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>
                        {error || 'This auction does not exist or has been removed.'}
                    </p>
                    <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: '2rem' }}>
                        Back to Auctions
                    </Link>
                </div>
            </div>
        );
    }

    const isEnded = auction.status === 'closed' || remainingTime <= 0;
    const isUrgent = remainingTime > 0 && remainingTime < 60000; // Less than 1 minute
    const isOwner = user?.id === auction.createdBy?._id;
    const isWinning = user?.id === auction.highestBidder?._id;

    return (
        <div className="live-auction">
            {/* Main Content */}
            <div className="auction-main">
                {/* Image */}
                <div className="auction-image-container">
                    {auction.imageUrl ? (
                        <img src={auction.imageUrl} alt={auction.title} className="auction-image" />
                    ) : (
                        <div className="auction-image" style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'linear-gradient(135deg, var(--bg-elevated) 0%, var(--bg-card) 100%)'
                        }}>
                            <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1">
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <path d="M21 15l-5-5L5 21" />
                            </svg>
                        </div>
                    )}
                    <div className={`auction-status-badge ${isEnded ? 'closed' : ''}`}>
                        {!isEnded && <span className="live-indicator"></span>}
                        {isEnded ? 'Auction Ended' : 'Live'}
                    </div>
                </div>

                {/* Details */}
                <div className="auction-details">
                    <h1 className="auction-title">{auction.title}</h1>
                    <p className="auction-description">{auction.description}</p>

                    <div className="auction-meta">
                        <div className="auction-meta-item">
                            <span className="auction-meta-label">Created by</span>
                            <span className="auction-meta-value">{auction.createdBy?.username}</span>
                        </div>
                        <div className="auction-meta-item">
                            <span className="auction-meta-label">Starting Price</span>
                            <span className="auction-meta-value">${auction.startingPrice?.toLocaleString()}</span>
                        </div>
                        <div className="auction-meta-item">
                            <span className="auction-meta-label">Total Bids</span>
                            <span className="auction-meta-value">{auction.bidCount || 0}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bidding Panel */}
            <div className="bidding-panel">
                {/* Timer */}
                <div className="bidding-header">
                    <div className="bidding-timer">
                        <div className="bidding-timer-label">
                            {isEnded ? 'Auction Ended' : 'Time Remaining'}
                        </div>
                        <div className={`bidding-timer-value ${isUrgent ? 'urgent' : ''}`}>
                            {formatTime(remainingTime)}
                        </div>
                    </div>

                    <div className="bidding-current">
                        <div className="bidding-current-label">Current Bid</div>
                        <div className="bidding-current-price">
                            ${auction.currentPrice?.toLocaleString()}
                        </div>
                        {auction.highestBidder && (
                            <div className="bidding-current-bidder">
                                by {auction.highestBidder.username}
                                {isWinning && ' (You)'}
                            </div>
                        )}
                    </div>
                </div>

                {/* Bid Form */}
                <div className="bidding-body">
                    {isEnded ? (
                        <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                            <h3 style={{ marginBottom: '0.5rem' }}>
                                {auction.highestBidder
                                    ? `Winner: ${auction.highestBidder.username}`
                                    : 'No bids placed'}
                            </h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                                Final price: ${auction.currentPrice?.toLocaleString()}
                            </p>
                        </div>
                    ) : isOwner ? (
                        <div className="bid-message" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
                            You cannot bid on your own auction
                        </div>
                    ) : (
                        <form className="bid-form" onSubmit={handleBid}>
                            {bidError && (
                                <div className="bid-message error">{bidError}</div>
                            )}
                            {bidSuccess && (
                                <div className="bid-message success">{bidSuccess}</div>
                            )}

                            <div className="bid-input-wrapper">
                                <span className="bid-input-prefix">$</span>
                                <input
                                    type="number"
                                    className="bid-input"
                                    placeholder={`${auction.currentPrice + 1}`}
                                    value={bidAmount}
                                    onChange={(e) => setBidAmount(e.target.value)}
                                    min={auction.currentPrice + 1}
                                    step="1"
                                />
                            </div>

                            <div className="bid-quick-amounts">
                                {quickBidAmounts.map(amount => (
                                    <button
                                        key={amount}
                                        type="button"
                                        className="bid-quick-btn"
                                        onClick={() => setBidAmount(amount.toString())}
                                    >
                                        +{Math.round((amount / auction.currentPrice - 1) * 100)}%
                                    </button>
                                ))}
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary bid-submit"
                                disabled={bidding || !isConnected}
                            >
                                {bidding ? 'Placing Bid...' : 'Place Bid'}
                            </button>

                            {!isConnected && (
                                <p style={{ fontSize: '0.75rem', color: 'var(--warning)', textAlign: 'center', marginTop: '0.5rem' }}>
                                    Connecting to live updates...
                                </p>
                            )}
                        </form>
                    )}
                </div>

                {/* Bid History */}
                <div className="bid-history">
                    <h4 className="bid-history-title">Recent Bids</h4>
                    {bids.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                            No bids yet. Be the first!
                        </p>
                    ) : (
                        <div className="bid-history-list">
                            {bids.map((bid, index) => (
                                <div
                                    key={bid._id || index}
                                    className={`bid-history-item ${index === 0 ? 'winning' : ''}`}
                                >
                                    <div>
                                        <span className="bid-history-user">
                                            {bid.bidder?.username}
                                            {bid.bidder?._id === user?.id && ' (You)'}
                                        </span>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <span className="bid-history-amount">${bid.amount?.toLocaleString()}</span>
                                        <div className="bid-history-time">
                                            {new Date(bid.timestamp).toLocaleTimeString()}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LiveAuction;
