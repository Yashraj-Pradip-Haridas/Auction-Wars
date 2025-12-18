import { useState } from 'react';
import axios from 'axios';

const RatingModal = ({ isOpen, onClose, auctionId, userId, username, role, onRatingSubmitted }) => {
    const [score, setScore] = useState(5);
    const [comment, setComment] = useState('');
    const [hoveredStar, setHoveredStar] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            await axios.post(`/api/users/${userId}/rate`, {
                auctionId,
                score,
                comment
            });

            onRatingSubmitted?.();
            onClose();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to submit rating');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(4px)'
        }}>
            <div className="card" style={{
                width: '100%',
                maxWidth: 450,
                padding: '2rem',
                animation: 'fadeInUp 0.3s ease'
            }}>
                <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
                    Rate {username}
                </h2>
                <p style={{
                    textAlign: 'center',
                    color: 'var(--text-muted)',
                    marginBottom: '1.5rem',
                    fontSize: '0.875rem'
                }}>
                    {role === 'seller' ? 'How was your experience with this seller?' : 'How was this buyer?'}
                </p>

                <form onSubmit={handleSubmit}>
                    {/* Star Rating Input */}
                    <div style={{
                        display: 'flex',
                        justifyContent: 'center',
                        gap: '8px',
                        marginBottom: '1.5rem'
                    }}>
                        {[1, 2, 3, 4, 5].map(star => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setScore(star)}
                                onMouseEnter={() => setHoveredStar(star)}
                                onMouseLeave={() => setHoveredStar(0)}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: 0,
                                    transition: 'transform 0.2s ease'
                                }}
                            >
                                <svg
                                    width={40}
                                    height={40}
                                    viewBox="0 0 24 24"
                                    fill={(hoveredStar || score) >= star ? 'var(--warning)' : 'var(--text-muted)'}
                                    style={{
                                        transition: 'fill 0.2s ease, transform 0.2s ease',
                                        transform: (hoveredStar || score) >= star ? 'scale(1.1)' : 'scale(1)'
                                    }}
                                >
                                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                </svg>
                            </button>
                        ))}
                    </div>

                    {/* Score label */}
                    <p style={{ textAlign: 'center', marginBottom: '1rem', fontWeight: 600 }}>
                        {score === 1 && 'Poor'}
                        {score === 2 && 'Fair'}
                        {score === 3 && 'Good'}
                        {score === 4 && 'Very Good'}
                        {score === 5 && 'Excellent'}
                    </p>

                    {/* Comment */}
                    <div className="form-group">
                        <label className="form-label">Comment (optional)</label>
                        <textarea
                            className="form-input"
                            rows={3}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Share your experience..."
                            maxLength={500}
                            style={{ resize: 'vertical' }}
                        />
                        <p style={{
                            fontSize: '0.75rem',
                            color: 'var(--text-muted)',
                            textAlign: 'right',
                            marginTop: '0.25rem'
                        }}>
                            {comment.length}/500
                        </p>
                    </div>

                    {error && (
                        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                            {error}
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={onClose}
                            style={{ flex: 1 }}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            style={{ flex: 1 }}
                            disabled={loading}
                        >
                            {loading ? 'Submitting...' : 'Submit Rating'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default RatingModal;
