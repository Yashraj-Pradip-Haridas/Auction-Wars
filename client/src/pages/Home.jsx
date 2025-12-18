import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Home = () => {
    const { isAuthenticated } = useAuth();

    return (
        <div className="page">
            <div className="container">
                {/* Hero Section */}
                <section style={{
                    textAlign: 'center',
                    padding: '4rem 0',
                    maxWidth: '800px',
                    margin: '0 auto'
                }}>
                    <h1 style={{
                        fontSize: 'clamp(2.5rem, 5vw, 4rem)',
                        fontWeight: 800,
                        lineHeight: 1.1,
                        marginBottom: '1.5rem'
                    }}>
                        Bid, Win, and <span className="text-gradient">Own</span> in{' '}
                        <span className="text-gradient">Real-Time</span>
                    </h1>

                    <p style={{
                        fontSize: '1.25rem',
                        color: 'var(--text-secondary)',
                        marginBottom: '2rem',
                        lineHeight: 1.7
                    }}>
                        Experience the thrill of live auctions. Watch bids unfold in real-time,
                        place your bets, and secure unique items from sellers worldwide.
                    </p>

                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        {isAuthenticated ? (
                            <>
                                <Link to="/dashboard" className="btn btn-primary btn-lg">
                                    Browse Auctions
                                </Link>
                                <Link to="/create" className="btn btn-secondary btn-lg">
                                    Create Auction
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link to="/signup" className="btn btn-primary btn-lg">
                                    Get Started Free
                                </Link>
                                <Link to="/login" className="btn btn-secondary btn-lg">
                                    Login
                                </Link>
                            </>
                        )}
                    </div>
                </section>

                {/* Features Section */}
                <section style={{ padding: '4rem 0' }}>
                    <h2 style={{
                        textAlign: 'center',
                        fontSize: '2rem',
                        fontWeight: 700,
                        marginBottom: '3rem'
                    }}>
                        Why <span className="text-gradient">AuctionHub</span>?
                    </h2>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                        gap: '2rem'
                    }}>
                        {/* Feature 1 */}
                        <div className="card" style={{ padding: '2rem' }}>
                            <div style={{
                                width: 48,
                                height: 48,
                                borderRadius: 'var(--radius-lg)',
                                background: 'var(--accent-gradient)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '1rem'
                            }}>
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                                    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                                </svg>
                            </div>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                                Real-Time Bidding
                            </h3>
                            <p style={{ color: 'var(--text-secondary)' }}>
                                Watch bids update instantly with WebSocket technology. Never miss a moment.
                            </p>
                        </div>

                        {/* Feature 2 */}
                        <div className="card" style={{ padding: '2rem' }}>
                            <div style={{
                                width: 48,
                                height: 48,
                                borderRadius: 'var(--radius-lg)',
                                background: 'var(--accent-gradient)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '1rem'
                            }}>
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                </svg>
                            </div>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                                Secure & Trusted
                            </h3>
                            <p style={{ color: 'var(--text-secondary)' }}>
                                JWT authentication and encrypted connections keep your data safe.
                            </p>
                        </div>

                        {/* Feature 3 */}
                        <div className="card" style={{ padding: '2rem' }}>
                            <div style={{
                                width: 48,
                                height: 48,
                                borderRadius: 'var(--radius-lg)',
                                background: 'var(--accent-gradient)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '1rem'
                            }}>
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M12 6v6l4 2" />
                                </svg>
                            </div>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                                Live Countdowns
                            </h3>
                            <p style={{ color: 'var(--text-secondary)' }}>
                                Synchronized timers ensure fair bidding until the very last second.
                            </p>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Home;
