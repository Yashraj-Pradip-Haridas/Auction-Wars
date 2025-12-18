import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const Navbar = () => {
    const { user, isAuthenticated, logout } = useAuth();
    const { isConnected } = useSocket();

    return (
        <nav className="navbar">
            <div className="navbar-container">
                <Link to="/" className="navbar-logo">
                    <svg viewBox="0 0 24 24" fill="none" stroke="url(#gradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <defs>
                            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#6366f1" />
                                <stop offset="100%" stopColor="#a855f7" />
                            </linearGradient>
                        </defs>
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 6v6l4 2" />
                    </svg>
                    AuctionHub
                </Link>

                <div className="navbar-nav">
                    <Link to="/dashboard" className="navbar-link">
                        Auctions
                    </Link>
                    {isAuthenticated && (
                        <Link to="/create" className="navbar-link">
                            Create
                        </Link>
                    )}
                </div>

                <div className="navbar-user">
                    {isAuthenticated ? (
                        <>
                            {isConnected && (
                                <span className="navbar-link" style={{ color: 'var(--success)', fontSize: '0.75rem' }}>
                                    ● Live
                                </span>
                            )}
                            <span className="navbar-username">
                                {user?.username}
                            </span>
                            <button onClick={logout} className="btn btn-ghost">
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="btn btn-ghost">
                                Login
                            </Link>
                            <Link to="/signup" className="btn btn-primary">
                                Sign Up
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
