import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { login as apiLogin, register as apiRegister } from '../api';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
    const [isRegister, setIsRegister] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [org, setOrg] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { loginUser } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            let res;
            if (isRegister) {
                res = await apiRegister(email, password, org);
            } else {
                res = await apiLogin(email, password);
            }

            loginUser(res.data.user, res.data.token);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.error || 'Authentication failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-branding">
                <div className="brand-content">
                    <div className="brand-logo">
                        Vault<span>Share</span>
                    </div>
                    <div className="brand-tagline">
                        Control your data<br />even after sharing.
                    </div>
                    <div className="brand-desc">
                        Zero-Trust secure data exchange platform for organizations.
                        Share confidential files with post-share control, dynamic watermarking,
                        and complete audit trails.
                    </div>
                    <div className="brand-features">
                        <div className="brand-feature">
                            <div className="feature-icon">🔐</div>
                            End-to-end encrypted file sharing
                        </div>
                        <div className="brand-feature">
                            <div className="feature-icon">⏳</div>
                            Expiring & one-time access links
                        </div>
                        <div className="brand-feature">
                            <div className="feature-icon">👁️</div>
                            Dynamic watermarking on every view
                        </div>
                        <div className="brand-feature">
                            <div className="feature-icon">🛡️</div>
                            Suspicious access detection & alerts
                        </div>
                        <div className="brand-feature">
                            <div className="feature-icon">📋</div>
                            Complete compliance audit trail
                        </div>
                    </div>
                </div>
            </div>

            <div className="login-form-side">
                <div className="login-card">
                    <h2>{isRegister ? 'Create Account' : 'Welcome Back'}</h2>
                    <p className="login-subtitle">
                        {isRegister
                            ? 'Register your organization to get started.'
                            : 'Sign in to your secure dashboard.'}
                    </p>

                    {error && <div className="login-error">⚠️ {error}</div>}

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Email Address</label>
                            <input
                                type="email"
                                className="form-input"
                                placeholder="you@organization.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Password</label>
                            <input
                                type="password"
                                className="form-input"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        {isRegister && (
                            <div className="form-group">
                                <label>Organization Name</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="e.g. City Hospital, FinTech Corp"
                                    value={org}
                                    onChange={(e) => setOrg(e.target.value)}
                                />
                            </div>
                        )}

                        <button type="submit" className="btn-primary" disabled={loading}>
                            {loading ? (
                                <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }}></div> Please wait...</>
                            ) : (
                                <>{isRegister ? '🚀 Create Account' : '🔒 Sign In'}</>
                            )}
                        </button>
                    </form>

                    <div className="login-toggle">
                        {isRegister ? 'Already have an account? ' : "Don't have an account? "}
                        <button onClick={() => { setIsRegister(!isRegister); setError(''); }}>
                            {isRegister ? 'Sign In' : 'Register'}
                        </button>
                    </div>

                    <div className="login-security-note">
                        🔒 All access is encrypted and monitored
                    </div>
                </div>
            </div>
        </div>
    );
}
