import { Link } from 'react-router-dom';

// Trust badge shown on auction pages
const TrustBadge = ({ seller, size = 'md' }) => {
    if (!seller) return null;

    const getTrustColor = (score) => {
        if (score >= 80) return '#10b981'; // green
        if (score >= 50) return '#f59e0b'; // yellow
        return '#ef4444'; // red
    };

    const getTrustLabel = (score) => {
        if (score >= 80) return 'Highly Trusted';
        if (score >= 50) return 'Verified';
        return 'New Seller';
    };

    const trustScore = seller.trustScore ?? 50;
    const rating = seller.rating?.asSellerScore || 0;
    const ratingCount = seller.rating?.asSellerCount || 0;

    const iconSize = size === 'lg' ? 20 : size === 'sm' ? 12 : 16;
    const padding = size === 'lg' ? '10px 16px' : size === 'sm' ? '4px 8px' : '6px 12px';
    const fontSize = size === 'lg' ? '0.875rem' : size === 'sm' ? '0.625rem' : '0.75rem';

    return (
        <Link
            to={`/profile/${seller._id || seller.id}`}
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding,
                borderRadius: '8px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                textDecoration: 'none',
                color: 'inherit',
                transition: 'all 0.2s ease'
            }}
            className="trust-badge-link"
        >
            {/* Avatar */}
            <div style={{
                width: iconSize * 1.5,
                height: iconSize * 1.5,
                borderRadius: '50%',
                background: 'var(--accent-gradient)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: fontSize,
                fontWeight: 700,
                color: 'white'
            }}>
                {seller.username?.charAt(0).toUpperCase()}
            </div>

            {/* Info */}
            <div>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize
                }}>
                    <span style={{ fontWeight: 600 }}>{seller.username}</span>
                    {seller.verification?.identity && (
                        <svg width={iconSize * 0.8} height={iconSize * 0.8} viewBox="0 0 24 24" fill="#3b82f6">
                            <path d="M12 2L3 7v5c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5zm4 10.59l-6-6L11.41 5 16 9.59 14.59 11l-3.59-3.59-2 2L14.59 15 18 11.59l-2-1z" />
                        </svg>
                    )}
                </div>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: `calc(${fontSize} - 0.1rem)`,
                    color: 'var(--text-muted)'
                }}>
                    {/* Rating */}
                    {ratingCount > 0 && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                            <svg width={iconSize * 0.7} height={iconSize * 0.7} viewBox="0 0 24 24" fill="var(--warning)">
                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                            </svg>
                            {rating.toFixed(1)} ({ratingCount})
                        </span>
                    )}

                    {/* Trust indicator */}
                    <span style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '2px',
                        color: getTrustColor(trustScore)
                    }}>
                        <span style={{
                            width: iconSize * 0.5,
                            height: iconSize * 0.5,
                            borderRadius: '50%',
                            background: getTrustColor(trustScore)
                        }} />
                        {getTrustLabel(trustScore)}
                    </span>
                </div>
            </div>
        </Link>
    );
};

// Fraud warning banner
const FraudWarning = ({ riskScore, signals }) => {
    if (riskScore <= 30) return null;

    const isHighRisk = riskScore > 50;

    return (
        <div style={{
            padding: '1rem',
            borderRadius: '8px',
            background: isHighRisk ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)',
            border: `1px solid ${isHighRisk ? 'rgba(239, 68, 68, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
            marginBottom: '1rem'
        }}>
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '0.5rem'
            }}>
                <svg width={20} height={20} viewBox="0 0 24 24" fill={isHighRisk ? '#ef4444' : '#f59e0b'}>
                    <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
                </svg>
                <span style={{
                    fontWeight: 700,
                    color: isHighRisk ? '#ef4444' : '#f59e0b'
                }}>
                    {isHighRisk ? 'High Risk Detected' : 'Caution Advised'}
                </span>
            </div>
            <ul style={{
                margin: 0,
                paddingLeft: '1.5rem',
                fontSize: '0.875rem',
                color: 'var(--text-secondary)'
            }}>
                {signals?.map((signal, i) => (
                    <li key={i}>{signal.details}</li>
                ))}
            </ul>
        </div>
    );
};

// Verification badges row
const VerificationBadges = ({ verification }) => {
    if (!verification) return null;

    const badges = [
        { key: 'email', label: 'Email Verified', icon: '✉️', verified: verification.email },
        { key: 'phone', label: 'Phone Verified', icon: '📱', verified: verification.phone },
        { key: 'identity', label: 'ID Verified', icon: '🪪', verified: verification.identity }
    ];

    return (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {badges.map(badge => (
                <span
                    key={badge.key}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        background: badge.verified ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-tertiary)',
                        color: badge.verified ? '#10b981' : 'var(--text-muted)',
                        border: `1px solid ${badge.verified ? 'rgba(16, 185, 129, 0.2)' : 'var(--border-color)'}`
                    }}
                >
                    {badge.icon} {badge.label}
                    {badge.verified && (
                        <svg width={12} height={12} viewBox="0 0 24 24" fill="#10b981">
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                        </svg>
                    )}
                </span>
            ))}
        </div>
    );
};

export { TrustBadge, FraudWarning, VerificationBadges };
