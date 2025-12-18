import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const CreateAuction = () => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [startingPrice, setStartingPrice] = useState('');
    const [durationMinutes, setDurationMinutes] = useState('60');
    const [imageUrl, setImageUrl] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await axios.post('/api/auctions', {
                title,
                description,
                startingPrice: parseFloat(startingPrice),
                durationMinutes: parseInt(durationMinutes),
                imageUrl
            });

            navigate(`/auction/${response.data.auction._id}`);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create auction');
        } finally {
            setLoading(false);
        }
    };

    const durationOptions = [
        { value: '5', label: '5 minutes' },
        { value: '15', label: '15 minutes' },
        { value: '30', label: '30 minutes' },
        { value: '60', label: '1 hour' },
        { value: '180', label: '3 hours' },
        { value: '360', label: '6 hours' },
        { value: '720', label: '12 hours' },
        { value: '1440', label: '24 hours' },
        { value: '4320', label: '3 days' },
        { value: '10080', label: '7 days' }
    ];

    return (
        <div className="page">
            <div className="container" style={{ maxWidth: '600px' }}>
                <div style={{ marginBottom: '2rem' }}>
                    <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                        Create Auction
                    </h1>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        List your item and start receiving bids
                    </p>
                </div>

                <div className="card" style={{ padding: '2rem' }}>
                    {error && (
                        <div className="bid-message error" style={{ marginBottom: '1.5rem' }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="title">Title *</label>
                            <input
                                id="title"
                                type="text"
                                className="form-input"
                                placeholder="e.g., Vintage Guitar from 1967"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                required
                                maxLength={100}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="description">Description *</label>
                            <textarea
                                id="description"
                                className="form-input form-textarea"
                                placeholder="Describe your item in detail..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                required
                                maxLength={1000}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="imageUrl">Image URL (optional)</label>
                            <input
                                id="imageUrl"
                                type="url"
                                className="form-input"
                                placeholder="https://example.com/image.jpg"
                                value={imageUrl}
                                onChange={(e) => setImageUrl(e.target.value)}
                            />
                            {imageUrl && (
                                <div style={{ marginTop: '0.5rem', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
                                    <img
                                        src={imageUrl}
                                        alt="Preview"
                                        style={{ width: '100%', height: '150px', objectFit: 'cover' }}
                                        onError={(e) => e.target.style.display = 'none'}
                                    />
                                </div>
                            )}
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div className="form-group">
                                <label className="form-label" htmlFor="startingPrice">Starting Price ($) *</label>
                                <input
                                    id="startingPrice"
                                    type="number"
                                    className="form-input"
                                    placeholder="0"
                                    value={startingPrice}
                                    onChange={(e) => setStartingPrice(e.target.value)}
                                    required
                                    min="0"
                                    step="0.01"
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label" htmlFor="duration">Duration *</label>
                                <select
                                    id="duration"
                                    className="form-input"
                                    value={durationMinutes}
                                    onChange={(e) => setDurationMinutes(e.target.value)}
                                    required
                                >
                                    {durationOptions.map(opt => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div style={{
                            background: 'var(--bg-secondary)',
                            padding: '1rem',
                            borderRadius: 'var(--radius-lg)',
                            marginBottom: '1.5rem'
                        }}>
                            <h4 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                                Auction Preview
                            </h4>
                            <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                                <p><strong>Title:</strong> {title || 'Your auction title'}</p>
                                <p><strong>Starting at:</strong> ${startingPrice || '0'}</p>
                                <p><strong>Duration:</strong> {durationOptions.find(d => d.value === durationMinutes)?.label}</p>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary w-full btn-lg"
                            disabled={loading}
                        >
                            {loading ? 'Creating...' : 'Create Auction'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default CreateAuction;
