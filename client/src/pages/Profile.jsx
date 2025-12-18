import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

// Star rating display component
const StarRating = ({ score, size = 'md' }) => {
    const fullStars = Math.floor(score);
    const hasHalfStar = score % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    const starSize = size === 'lg' ? 24 : size === 'sm' ? 14 : 18;

    return (
        <div style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
            {[...Array(fullStars)].map((_, i) => (
                <svg key={`full-${i}`} width={starSize} height={starSize} viewBox="0 0 24 24" fill="var(--warning)" stroke="none">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
            ))}
            {hasHalfStar && (
                <svg width={starSize} height={starSize} viewBox="0 0 24 24" fill="none">
                    <defs>
                        <linearGradient id="half">
                            <stop offset="50%" stopColor="var(--warning)" />
                            <stop offset="50%" stopColor="var(--text-muted)" />
                        </linearGradient>
                    </defs>
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="url(#half)" />
                </svg>
            )}
            {[...Array(emptyStars)].map((_, i) => (
                <svg key={`empty-${i}`} width={starSize} height={starSize} viewBox="0 0 24 24" fill="var(--text-muted)" stroke="none">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
            ))}
        </div>
    );
};

// Badge component
const Badge = ({ type }) => {
    const badges = {
        verified_seller: { label: 'Verified Seller', color: '#10b981', icon: '✓' },
        top_rated: { label: 'Top Rated', color: '#f59e0b', icon: '★' },
        power_bidder: { label: 'Power Bidder', color: '#6366f1', icon: '⚡' },
        trusted: { label: 'Trusted', color: '#8b5cf6', icon: '🛡️' },
        new_user: { label: 'New User', color: '#71717a', icon: '🆕' },
        premium: { label: 'Premium', color: '#ec4899', icon: '💎' }
    };

    const badge = badges[type] || { label: type, color: '#71717a', icon: '•' };

    return (
        <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 10px',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 600,
            background: `${badge.color}20`,
            color: badge.color,
            border: `1px solid ${badge.color}40`
        }}>
            {badge.icon} {badge.label}
        </span>
    );
};

// Auction type badge
const AuctionTypeBadge = ({ type }) => {
    const types = {
        won: { label: '🏆 Won', color: '#10b981' },
        created: { label: '📦 Created', color: '#6366f1' },
        participated: { label: '🎯 Participated', color: '#f59e0b' }
    };

    const t = types[type] || { label: type, color: '#71717a' };

    return (
        <span style={{
            padding: '2px 8px',
            borderRadius: '4px',
            fontSize: '0.7rem',
            fontWeight: 600,
            background: `${t.color}20`,
            color: t.color
        }}>
            {t.label}
        </span>
    );
};

// Trust score meter
const TrustMeter = ({ score }) => {
    const getColor = (s) => {
        if (s >= 80) return 'var(--success)';
        if (s >= 50) return 'var(--warning)';
        return 'var(--error)';
    };

    return (
        <div style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Trust Score</span>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: getColor(score) }}>{score}/100</span>
            </div>
            <div style={{
                width: '100%',
                height: '8px',
                background: 'var(--bg-secondary)',
                borderRadius: '4px',
                overflow: 'hidden'
            }}>
                <div style={{
                    width: `${score}%`,
                    height: '100%',
                    background: getColor(score),
                    borderRadius: '4px',
                    transition: 'width 0.5s ease'
                }} />
            </div>
        </div>
    );
};

const Profile = () => {
    const { id } = useParams();
    const { user: currentUser } = useAuth();
    const [user, setUser] = useState(null);
    const [recentAuctions, setRecentAuctions] = useState([]);
    const [auctionHistory, setAuctionHistory] = useState([]);
    const [ratings, setRatings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('auctions');
    const [historyFilter, setHistoryFilter] = useState('all');
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({ bio: '', location: '', avatarUrl: '' });

    const isOwnProfile = currentUser?.id === id;

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const [profileRes, ratingsRes, historyRes] = await Promise.all([
                    axios.get(`/api/users/${id}`),
                    axios.get(`/api/users/${id}/ratings?limit=5`),
                    axios.get(`/api/users/${id}/history?type=all&limit=10`)
                ]);

                setUser(profileRes.data.user);
                setRecentAuctions(profileRes.data.recentAuctions);
                setRatings(ratingsRes.data.ratings);
                setAuctionHistory(historyRes.data.history);
                setEditForm({
                    bio: profileRes.data.user.profile?.bio || '',
                    location: profileRes.data.user.profile?.location || '',
                    avatarUrl: profileRes.data.user.profile?.avatarUrl || ''
                });
            } catch (err) {
                console.error('Failed to load profile', err);
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [id]);

    const fetchHistory = async (type) => {
        try {
            const res = await axios.get(`/api/users/${id}/history?type=${type}&limit=10`);
            setAuctionHistory(res.data.history);
            setHistoryFilter(type);
        } catch (err) {
            console.error('Failed to load history', err);
        }
    };

    const handleUpdateProfile = async () => {
        try {
            const response = await axios.put('/api/users/me', editForm);
            setUser(prev => ({ ...prev, profile: response.data.user.profile }));
            setIsEditing(false);
        } catch (err) {
            console.error('Failed to update profile', err);
        }
    };

    if (loading) {
        return (
            <div className="loading-page">
                <div className="spinner"></div>
                <p className="loading-text">Loading profile...</p>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="page">
                <div className="container" style={{ textAlign: 'center', paddingTop: '4rem' }}>
                    <h2>User not found</h2>
                    <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: '2rem' }}>
                        Back to Dashboard
                    </Link>
                </div>
            </div>
        );
    }

    const overallRating = (
        (user.rating.asSellerScore * user.rating.asSellerCount +
            user.rating.asBuyerScore * user.rating.asBuyerCount) /
        (user.rating.asSellerCount + user.rating.asBuyerCount || 1)
    ).toFixed(1);

    return (
        <div className="page">
            <div className="container" style={{ maxWidth: '1000px' }}>
                {/* Profile Header */}
                <div className="card" style={{ padding: '2rem', marginBottom: '2rem' }}>
                    <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                        {/* Avatar */}
                        <div style={{
                            width: 120,
                            height: 120,
                            borderRadius: '50%',
                            background: 'var(--accent-gradient)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '3rem',
                            fontWeight: 700,
                            color: 'white',
                            flexShrink: 0
                        }}>
                            {user.profile?.avatarUrl ? (
                                <img
                                    src={user.profile.avatarUrl}
                                    alt={user.username}
                                    style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                                />
                            ) : (
                                user.username.charAt(0).toUpperCase()
                            )}
                        </div>

                        {/* User Info */}
                        <div style={{ flex: 1, minWidth: 250 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                                <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>{user.username}</h1>
                                {user.badges?.map((badge, i) => (
                                    <Badge key={i} type={badge.type} />
                                ))}
                            </div>

                            {isEditing ? (
                                <div style={{ marginTop: '1rem' }}>
                                    <input
                                        className="form-input"
                                        placeholder="Bio"
                                        value={editForm.bio}
                                        onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                                        style={{ marginBottom: '0.5rem' }}
                                    />
                                    <input
                                        className="form-input"
                                        placeholder="Location"
                                        value={editForm.location}
                                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                                        style={{ marginBottom: '0.5rem' }}
                                    />
                                    <input
                                        className="form-input"
                                        placeholder="Avatar URL"
                                        value={editForm.avatarUrl}
                                        onChange={(e) => setEditForm({ ...editForm, avatarUrl: e.target.value })}
                                    />
                                    <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                                        <button className="btn btn-primary" onClick={handleUpdateProfile}>Save</button>
                                        <button className="btn btn-secondary" onClick={() => setIsEditing(false)}>Cancel</button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                                        {user.profile?.bio || 'No bio yet'}
                                    </p>
                                    {user.profile?.location && (
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                                            📍 {user.profile.location}
                                        </p>
                                    )}
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                                        Member since {new Date(user.createdAt).toLocaleDateString()}
                                    </p>
                                    {isOwnProfile && (
                                        <button
                                            className="btn btn-secondary"
                                            style={{ marginTop: '1rem' }}
                                            onClick={() => setIsEditing(true)}
                                        >
                                            Edit Profile
                                        </button>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Rating & Trust */}
                        <div style={{ minWidth: 200 }}>
                            <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                                <div style={{ fontSize: '2.5rem', fontWeight: 800 }}>{overallRating}</div>
                                <StarRating score={parseFloat(overallRating)} size="lg" />
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                                    {user.rating.asSellerCount + user.rating.asBuyerCount} reviews
                                </p>
                            </div>
                            <TrustMeter score={user.trustScore} />
                        </div>
                    </div>
                </div>

                {/* Stats Grid */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '1rem',
                    marginBottom: '2rem'
                }}>
                    {[
                        { label: 'Auctions Created', value: user.stats?.auctionsCreated || 0 },
                        { label: 'Auctions Won', value: user.stats?.auctionsWon || 0 },
                        { label: 'Total Bids', value: user.stats?.totalBidsPlaced || 0 },
                        { label: 'Participated', value: user.stats?.auctionsParticipated || 0 }
                    ].map((stat, i) => (
                        <div key={i} className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                                {stat.value}
                            </div>
                            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                                {stat.label}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                    {['auctions', 'history', 'ratings'].map(tab => (
                        <button
                            key={tab}
                            className={`btn ${activeTab === tab ? 'btn-primary' : 'btn-ghost'}`}
                            onClick={() => setActiveTab(tab)}
                            style={{ textTransform: 'capitalize' }}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Tab Content - Recent Auctions */}
                {activeTab === 'auctions' && (
                    <div className="auctions-grid">
                        {recentAuctions.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', gridColumn: '1 / -1' }}>No auctions yet</p>
                        ) : (
                            recentAuctions.map(auction => (
                                <Link key={auction._id} to={`/auction/${auction._id}`} className="card auction-card">
                                    <div className="card-body">
                                        <h3 className="card-title">{auction.title}</h3>
                                        <div className="auction-card-price">
                                            <span className="auction-card-price-value">${auction.currentPrice}</span>
                                        </div>
                                        <span className={`auction-card-badge ${auction.status === 'closed' ? 'closed' : ''}`}>
                                            {auction.status === 'active' ? 'Live' : 'Closed'}
                                        </span>
                                    </div>
                                </Link>
                            ))
                        )}
                    </div>
                )}

                {/* Tab Content - Auction History */}
                {activeTab === 'history' && (
                    <div>
                        {/* History filter buttons */}
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                            {['all', 'won', 'created', 'participated'].map(filter => (
                                <button
                                    key={filter}
                                    className={`btn ${historyFilter === filter ? 'btn-secondary' : 'btn-ghost'}`}
                                    onClick={() => fetchHistory(filter)}
                                    style={{ fontSize: '0.875rem', textTransform: 'capitalize' }}
                                >
                                    {filter === 'won' && '🏆 '}{filter}
                                </button>
                            ))}
                        </div>

                        {/* History list */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {auctionHistory.length === 0 ? (
                                <p style={{ color: 'var(--text-muted)' }}>No auction history yet</p>
                            ) : (
                                auctionHistory.map((auction) => (
                                    <Link
                                        key={auction._id}
                                        to={`/auction/${auction._id}`}
                                        className="card"
                                        style={{
                                            padding: '1rem',
                                            textDecoration: 'none',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            gap: '1rem',
                                            flexWrap: 'wrap'
                                        }}
                                    >
                                        <div style={{ flex: 1, minWidth: 200 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                                <AuctionTypeBadge type={auction._type} />
                                                {auction._type === 'won' && (
                                                    <span style={{
                                                        padding: '2px 6px',
                                                        borderRadius: '4px',
                                                        fontSize: '0.65rem',
                                                        background: auction.paymentStatus === 'paid' ? '#10b98120' : '#f59e0b20',
                                                        color: auction.paymentStatus === 'paid' ? '#10b981' : '#f59e0b'
                                                    }}>
                                                        {auction.paymentStatus === 'paid' ? '✓ Paid' : '⏳ Pending'}
                                                    </span>
                                                )}
                                            </div>
                                            <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{auction.title}</h3>
                                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                {new Date(auction.endTime || auction.createdAt).toLocaleDateString()}
                                                {auction._type === 'won' && auction.createdBy && (
                                                    <> • Seller: <Link to={`/profile/${auction.createdBy._id}`} onClick={e => e.stopPropagation()} style={{ color: 'var(--accent-primary)' }}>{auction.createdBy.username}</Link></>
                                                )}
                                            </p>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                                                ${auction.currentPrice}
                                            </div>
                                            <span className={`auction-card-badge ${auction.status === 'closed' ? 'closed' : ''}`} style={{ fontSize: '0.7rem' }}>
                                                {auction.status === 'active' ? 'Live' : 'Ended'}
                                            </span>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {/* Tab Content - Ratings */}
                {activeTab === 'ratings' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {ratings.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)' }}>No ratings yet</p>
                        ) : (
                            ratings.map((rating, i) => (
                                <div key={i} className="card" style={{ padding: '1rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                                <StarRating score={rating.score} size="sm" />
                                                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                                                    as {rating.role}
                                                </span>
                                            </div>
                                            {rating.comment && (
                                                <p style={{ color: 'var(--text-secondary)' }}>{rating.comment}</p>
                                            )}
                                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                                                by <Link to={`/profile/${rating.from?._id}`} style={{ color: 'var(--accent-primary)' }}>{rating.from?.username}</Link> • {new Date(rating.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Profile;
