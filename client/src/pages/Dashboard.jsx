import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import AuctionCard from '../components/AuctionCard';

const Dashboard = () => {
    const [auctions, setAuctions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [timers, setTimers] = useState({});
    const { socket } = useSocket();

    // Fetch auctions
    useEffect(() => {
        const fetchAuctions = async () => {
            try {
                const response = await axios.get('/api/auctions');
                setAuctions(response.data.auctions);

                // Initialize timers
                const initialTimers = {};
                response.data.auctions.forEach(auction => {
                    initialTimers[auction._id] = Math.max(0, new Date(auction.endTime) - Date.now());
                });
                setTimers(initialTimers);
            } catch (err) {
                setError('Failed to load auctions');
            } finally {
                setLoading(false);
            }
        };

        fetchAuctions();
    }, []);

    // Update timers every second
    useEffect(() => {
        const interval = setInterval(() => {
            setTimers(prev => {
                const updated = { ...prev };
                Object.keys(updated).forEach(id => {
                    updated[id] = Math.max(0, updated[id] - 1000);
                });
                return updated;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    // Listen for real-time updates
    useEffect(() => {
        if (!socket) return;

        socket.on('new_bid', (data) => {
            setAuctions(prev => prev.map(auction => {
                if (auction._id === data.bid.auction) {
                    return {
                        ...auction,
                        currentPrice: data.currentPrice,
                        highestBidder: data.highestBidder,
                        bidCount: data.bidCount
                    };
                }
                return auction;
            }));
        });

        socket.on('auction_closed', ({ auctionId }) => {
            setAuctions(prev => prev.map(auction => {
                if (auction._id === auctionId) {
                    return { ...auction, status: 'closed' };
                }
                return auction;
            }));
        });

        return () => {
            socket.off('new_bid');
            socket.off('auction_closed');
        };
    }, [socket]);

    if (loading) {
        return (
            <div className="loading-page">
                <div className="spinner"></div>
                <p className="loading-text">Loading auctions...</p>
            </div>
        );
    }

    return (
        <div className="page">
            <div className="container">
                <div className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">Active Auctions</h1>
                        <p className="dashboard-subtitle">
                            {auctions.length} {auctions.length === 1 ? 'auction' : 'auctions'} available
                        </p>
                    </div>
                    <Link to="/create" className="btn btn-primary">
                        + Create Auction
                    </Link>
                </div>

                {error && (
                    <div className="bid-message error" style={{ marginBottom: '2rem' }}>
                        {error}
                    </div>
                )}

                <div className="auctions-grid">
                    {auctions.length === 0 ? (
                        <div className="empty-state">
                            <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <path d="M12 8v4m0 4h.01" />
                            </svg>
                            <h3 className="empty-state-title">No active auctions</h3>
                            <p className="empty-state-text">Be the first to create an auction!</p>
                            <Link to="/create" className="btn btn-primary">
                                Create Auction
                            </Link>
                        </div>
                    ) : (
                        auctions.map(auction => (
                            <AuctionCard
                                key={auction._id}
                                auction={auction}
                                remainingTime={timers[auction._id]}
                            />
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
