import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const isActive = (path) => location.pathname === path ? 'navbar-link active' : 'navbar-link';

    return (
        <nav className="navbar">
            <div className="navbar-logo" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }}>
                <div className="logo-icon">🔐</div>
                VaultShare
            </div>

            <div className="navbar-right">
                <div className="navbar-nav">
                    <button className={isActive('/dashboard')} onClick={() => navigate('/dashboard')}>
                        📊 Dashboard
                    </button>
                    <button className={isActive('/audit')} onClick={() => navigate('/audit')}>
                        📋 Audit Logs
                    </button>
                </div>

                <div className="navbar-user">
                    <span>{user?.email}</span>
                    <span className="user-org">{user?.org}</span>
                </div>

                <button className="btn-logout" onClick={handleLogout}>
                    Logout
                </button>
            </div>
        </nav>
    );
}
