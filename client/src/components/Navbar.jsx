import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const Navbar = () => {
    const { user, isAuthenticated, logout } = useAuth();
    const { isConnected } = useSocket();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        logout();
        setDropdownOpen(false);
        navigate('/');
    };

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

                            {/* Profile Dropdown */}
                            <div className="profile-dropdown" ref={dropdownRef}>
                                <button
                                    className="profile-trigger"
                                    onClick={() => setDropdownOpen(!dropdownOpen)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        padding: '6px 12px',
                                        borderRadius: '8px',
                                        transition: 'background 0.2s ease'
                                    }}
                                >
                                    {/* Avatar */}
                                    <div style={{
                                        width: 36,
                                        height: 36,
                                        borderRadius: '50%',
                                        background: 'var(--accent-gradient)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '0.875rem',
                                        fontWeight: 700,
                                        color: 'white'
                                    }}>
                                        {user?.username?.charAt(0).toUpperCase()}
                                    </div>
                                    <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                                        {user?.username}
                                    </span>
                                    <svg
                                        width={16}
                                        height={16}
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                        style={{
                                            transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                            transition: 'transform 0.2s ease',
                                            color: 'var(--text-muted)'
                                        }}
                                    >
                                        <path d="M6 9l6 6 6-6" />
                                    </svg>
                                </button>

                                {/* Dropdown Menu */}
                                {dropdownOpen && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '100%',
                                        right: 0,
                                        marginTop: '8px',
                                        minWidth: '200px',
                                        background: 'var(--bg-secondary)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '12px',
                                        boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
                                        overflow: 'hidden',
                                        zIndex: 1000,
                                        animation: 'fadeInUp 0.2s ease'
                                    }}>
                                        {/* User Info Header */}
                                        <div style={{
                                            padding: '16px',
                                            borderBottom: '1px solid var(--border-color)',
                                            background: 'var(--bg-tertiary)'
                                        }}>
                                            <p style={{ fontWeight: 600, marginBottom: '2px' }}>{user?.username}</p>
                                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user?.email}</p>
                                        </div>

                                        {/* Menu Items */}
                                        <div style={{ padding: '8px' }}>
                                            <Link
                                                to={`/profile/${user?.id}`}
                                                onClick={() => setDropdownOpen(false)}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '10px',
                                                    padding: '10px 12px',
                                                    borderRadius: '8px',
                                                    color: 'var(--text-primary)',
                                                    textDecoration: 'none',
                                                    transition: 'background 0.2s ease'
                                                }}
                                                className="dropdown-item"
                                            >
                                                <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                                    <circle cx="12" cy="7" r="4" />
                                                </svg>
                                                My Profile
                                            </Link>

                                            <Link
                                                to="/dashboard"
                                                onClick={() => setDropdownOpen(false)}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '10px',
                                                    padding: '10px 12px',
                                                    borderRadius: '8px',
                                                    color: 'var(--text-primary)',
                                                    textDecoration: 'none',
                                                    transition: 'background 0.2s ease'
                                                }}
                                                className="dropdown-item"
                                            >
                                                <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                                    <rect x="3" y="3" width="7" height="7" />
                                                    <rect x="14" y="3" width="7" height="7" />
                                                    <rect x="14" y="14" width="7" height="7" />
                                                    <rect x="3" y="14" width="7" height="7" />
                                                </svg>
                                                My Auctions
                                            </Link>
                                        </div>

                                        {/* Logout */}
                                        <div style={{
                                            padding: '8px',
                                            borderTop: '1px solid var(--border-color)'
                                        }}>
                                            <button
                                                onClick={handleLogout}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '10px',
                                                    padding: '10px 12px',
                                                    borderRadius: '8px',
                                                    width: '100%',
                                                    background: 'none',
                                                    border: 'none',
                                                    color: 'var(--error)',
                                                    cursor: 'pointer',
                                                    fontSize: '0.875rem',
                                                    transition: 'background 0.2s ease'
                                                }}
                                                className="dropdown-item"
                                            >
                                                <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                                    <polyline points="16 17 21 12 16 7" />
                                                    <line x1="21" y1="12" x2="9" y2="12" />
                                                </svg>
                                                Logout
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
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
