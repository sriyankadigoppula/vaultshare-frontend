import { useNavigate } from 'react-router-dom';
import '../index.css';

export default function LandingPage() {
    const navigate = useNavigate();

    return (
        <div className="landing-container">
            {/* Navigation */}
            <nav className="landing-nav">
                <div className="landing-logo">
                    <div className="shield-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        </svg>
                    </div>
                    <span>SecureVault</span>
                </div>
                <div className="nav-links">
                    <a href="#features">Features</a>
                    <a href="#how-it-works">How it Works</a>
                    <button className="btn-get-started" onClick={() => navigate('/login')}>Get Started</button>
                </div>
            </nav>

            {/* Hero Section */}
            <main className="landing-hero">
                <div className="hero-badge">
                    <span className="badge-dot"></span>
                    ENTERPRISE-GRADE PRIVATE SECURITY
                </div>

                <h1 className="hero-title">
                    Share Data <span className="text-gradient-green">Securely.</span><br />
                    Maintain <span className="text-gradient-blue italic">Privacy.</span>
                </h1>

                <p className="hero-subtitle">
                    SecureVault provides an unbreakable infrastructure for sharing sensitive documents.
                    Built on zero-trust principles and cutting-edge cryptography.
                </p>

                <div className="hero-actions">
                    <button className="btn-primary-dark" onClick={() => navigate('/login')}>
                        Launch Your Vault <span className="arrow">→</span>
                    </button>
                    <button className="btn-secondary-white">
                        Watch Demo
                    </button>
                </div>

                {/* Dashboard Preview / Mesh Background */}
                <div className="hero-preview-container">
                    <div className="hero-preview-card">
                        <div className="preview-mesh"></div>
                    </div>
                </div>
            </main>

            {/* Background Decorative Elements */}
            <div className="landing-bg-elements">
                <div className="bg-blob blob-1"></div>
                <div className="bg-blob blob-2"></div>
            </div>
        </div>
    );
}
