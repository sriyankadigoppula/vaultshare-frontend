import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import ShareModal from '../components/ShareModal';
import { useAuth } from '../context/AuthContext';
import { getFiles, uploadFile, revokeAllFileLinks, getShareLinks, deleteFile, emergencyRevokeAll, getRiskScore } from '../api';

export default function DashboardPage() {
    const { user } = useAuth();
    const [files, setFiles] = useState([]);
    const [shareLinks, setShareLinks] = useState([]);
    const [shareFile, setShareFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [toast, setToast] = useState(null);
    const [riskData, setRiskData] = useState(null);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            const [filesRes, linksRes] = await Promise.all([getFiles(), getShareLinks()]);
            setFiles(filesRes.data.files);
            setShareLinks(linksRes.data.shareLinks);
            try {
                const riskRes = await getRiskScore();
                setRiskData(riskRes.data);
            } catch (e) { /* risk score optional */ }
        } catch (err) {
            console.error('Failed to load data:', err);
        }
    };

    const handleUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploading(true);
        try {
            await uploadFile(file);
            showToast('success', `✅ "${file.name}" uploaded securely.`);
            loadData();
        } catch (err) {
            showToast('error', err.response?.data?.error || 'Upload failed.');
        } finally { setUploading(false); e.target.value = ''; }
    };

    const handleRevoke = async (fileId, fileName) => {
        if (!confirm(`Revoke ALL access to "${fileName}"? Recipients will immediately lose access.`)) return;
        try {
            await revokeAllFileLinks(fileId);
            showToast('success', `🛡️ All access to "${fileName}" has been revoked.`);
            loadData();
        } catch (err) {
            showToast('error', err.response?.data?.error || 'Failed to revoke access.');
        }
    };

    const handleEmergencyRevoke = async () => {
        if (!confirm('🚨 EMERGENCY REVOKE ALL\n\nThis will IMMEDIATELY revoke ALL active share links for ALL files.\n\nThis action cannot be undone. Continue?')) return;
        try {
            const res = await emergencyRevokeAll();
            showToast('success', `🚨 Emergency revoke complete! ${res.data.revokedCount} links revoked.`);
            loadData();
        } catch (err) {
            showToast('error', err.response?.data?.error || 'Failed to emergency revoke.');
        }
    };

    const handleDelete = async (fileId, fileName) => {
        if (!confirm(`Permanently delete "${fileName}"? This action cannot be undone.`)) return;
        try {
            await deleteFile(fileId);
            showToast('success', `🗑️ "${fileName}" has been deleted.`);
            loadData();
        } catch (err) {
            showToast('error', err.response?.data?.error || 'Failed to delete file.');
        }
    };

    const showToast = (type, message) => {
        setToast({ type, message });
        setTimeout(() => setToast(null), 4000);
    };

    const getFileIcon = (type) => {
        const icons = { PDF: '📄', Image: '🖼️', Video: '🎬', Document: '📝' };
        return icons[type] || '📎';
    };

    const getActiveLinks = (fileId) =>
        shareLinks.filter((l) => l.fileId === fileId && !l.revoked && new Date(l.expiresAt) > new Date());

    const formatSize = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const totalActiveLinks = shareLinks.filter((l) => !l.revoked && new Date(l.expiresAt) > new Date()).length;
    const totalViews = shareLinks.reduce((sum, l) => sum + l.currentViews, 0);
    const revokedCount = shareLinks.filter((l) => l.revoked).length;
    const screenshotAttempts = shareLinks.reduce((sum, l) => sum + (l.screenshotAttempts || 0), 0);
    const geoViolations = shareLinks.reduce((sum, l) => sum + (l.geoViolations || 0), 0);
    const deviceViolations = shareLinks.reduce((sum, l) => sum + (l.deviceViolations || 0), 0);

    return (
        <>
            <Navbar />
            <div className="dashboard container">
                {toast && (
                    <div className="toast-container">
                        <div className={`toast ${toast.type}`}>{toast.message}</div>
                    </div>
                )}

                {/* Header */}
                <div className="dashboard-header">
                    <div>
                        <h1>📊 Secure Dashboard</h1>
                        <div className="header-subtitle">Welcome back, {user?.email} — {user?.org}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <span className="compliance-badge">GDPR</span>
                            <span className="compliance-badge">HIPAA</span>
                            <span className="compliance-badge">SOC 2</span>
                            <span className="compliance-badge">ISO 27001</span>
                        </div>
                        <button className="btn-emergency" onClick={handleEmergencyRevoke} title="Revoke ALL active share links immediately">
                            🚨 Emergency Revoke All
                        </button>
                    </div>
                </div>

                {/* Risk Score Panel + Stats */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px', marginBottom: '24px' }}>

                    {/* Risk Score Panel */}
                    <div className="risk-score-panel">
                        <div className="risk-score-header">
                            <h3>📊 Security Risk Score</h3>
                            <div className="risk-score-subtitle">AI-powered threat assessment</div>
                        </div>
                        {riskData ? (
                            <>
                                <div className="risk-score-circle" style={{ '--risk-color': riskData.riskColor }}>
                                    <div className="risk-score-number" style={{ color: riskData.riskColor }}>{riskData.riskScore}</div>
                                    <div className="risk-score-label" style={{ color: riskData.riskColor }}>{riskData.riskLevel}</div>
                                    <div className="risk-score-out-of">/100</div>
                                </div>
                                {riskData.riskFactors.length > 0 ? (
                                    <div className="risk-factors">
                                        {riskData.riskFactors.map((f, i) => (
                                            <div key={i} className={`risk-factor-item ${f.severity}`}>
                                                <span className="risk-factor-icon">{f.icon}</span>
                                                <div className="risk-factor-info">
                                                    <div className="risk-factor-label">{f.label}</div>
                                                    <div className="risk-factor-desc">{f.description}</div>
                                                </div>
                                                <span className={`risk-factor-count ${f.severity}`}>{f.count}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div style={{ textAlign: 'center', padding: '16px', color: '#22C55E', fontSize: '13px' }}>
                                        ✅ No threats detected. All systems secure.
                                    </div>
                                )}
                            </>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                                <div className="spinner" style={{ width: 24, height: 24, borderWidth: 2, margin: '0 auto' }}></div>
                                <p style={{ marginTop: '12px', fontSize: '13px' }}>Calculating...</p>
                            </div>
                        )}
                    </div>

                    {/* Stats Grid */}
                    <div>
                        <div className="stats-bar" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '12px' }}>
                            <div className="stat-card">
                                <div className="stat-icon">📁</div>
                                <div className="stat-value">{files.length}</div>
                                <div className="stat-label">Secure Files</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon">🔗</div>
                                <div className="stat-value">{totalActiveLinks}</div>
                                <div className="stat-label">Active Links</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon">👁️</div>
                                <div className="stat-value">{totalViews}</div>
                                <div className="stat-label">Total Views</div>
                            </div>
                        </div>
                        <div className="stats-bar" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                            <div className="stat-card">
                                <div className="stat-icon">🛡️</div>
                                <div className="stat-value">{revokedCount}</div>
                                <div className="stat-label">Revoked</div>
                            </div>
                            <div className="stat-card" style={{ borderLeft: screenshotAttempts > 0 ? '3px solid #EF4444' : 'none' }}>
                                <div className="stat-icon">📵</div>
                                <div className="stat-value" style={{ color: screenshotAttempts > 0 ? '#EF4444' : 'inherit' }}>{screenshotAttempts}</div>
                                <div className="stat-label">Screenshots</div>
                            </div>
                            <div className="stat-card" style={{ borderLeft: geoViolations > 0 ? '3px solid #F59E0B' : 'none' }}>
                                <div className="stat-icon">🌍</div>
                                <div className="stat-value" style={{ color: geoViolations > 0 ? '#F59E0B' : 'inherit' }}>{geoViolations}</div>
                                <div className="stat-label">Geo Blocks</div>
                            </div>
                            <div className="stat-card" style={{ borderLeft: deviceViolations > 0 ? '3px solid #8B5CF6' : 'none' }}>
                                <div className="stat-icon">💻</div>
                                <div className="stat-value" style={{ color: deviceViolations > 0 ? '#8B5CF6' : 'inherit' }}>{deviceViolations}</div>
                                <div className="stat-label">Device Blocks</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Upload */}
                <div className="upload-section">
                    <div className="upload-icon">☁️</div>
                    <h3>{uploading ? 'Encrypting & uploading securely...' : 'Upload Secure File'}</h3>
                    <p>PDF, Images, Videos, Documents — up to 50MB • SHA-256 integrity • Geo-fence & device lock ready</p>
                    {uploading ? (
                        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16 }}>
                            <div className="spinner"></div>
                        </div>
                    ) : (
                        <button className="btn-upload">⬆ Choose File to Upload</button>
                    )}
                    <input type="file" onChange={handleUpload} disabled={uploading}
                        accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.mp4,.webm,.doc,.docx,.txt" />
                </div>

                {/* Files */}
                <div className="file-section">
                    <div className="file-section-header">
                        <h2>📂 Your Files</h2>
                        <div className="security-badge">🔒 SHA-256 verified • Device locked • Geo-fenced • Secure streaming</div>
                    </div>

                    {files.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-icon">📂</div>
                            <h3>No files yet</h3>
                            <p>Upload your first secure file to get started.</p>
                        </div>
                    ) : (
                        <table className="file-table">
                            <thead>
                                <tr>
                                    <th>File Name</th>
                                    <th>Type</th>
                                    <th>Size</th>
                                    <th>Upload Date</th>
                                    <th>Active Links</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {files.map((file) => (
                                    <tr key={file.id}>
                                        <td>
                                            <div className="file-name-cell">
                                                <div className={`file-icon ${file.type.toLowerCase()}`}>
                                                    {getFileIcon(file.type)}
                                                </div>
                                                {file.name}
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`file-type-badge ${file.type.toLowerCase()}`}>
                                                {file.type}
                                            </span>
                                        </td>
                                        <td>{formatSize(file.size)}</td>
                                        <td>{new Date(file.createdAt).toLocaleDateString()}</td>
                                        <td>
                                            <span style={{ fontWeight: 600, color: getActiveLinks(file.id).length > 0 ? '#22C55E' : '#94A3B8' }}>
                                                {getActiveLinks(file.id).length}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="file-actions">
                                                <button className="btn-share" onClick={() => setShareFile(file)}>🔗 Share</button>
                                                <button className="btn-revoke" onClick={() => handleRevoke(file.id, file.name)}>⛔ Revoke</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Compliance Footer */}
                <div style={{ marginTop: '24px', textAlign: 'center', padding: '16px', background: 'rgba(34,197,94,0.04)', borderRadius: '12px', border: '1px solid rgba(34,197,94,0.1)' }}>
                    <div style={{ fontSize: '12px', color: '#64748B' }}>
                        🔐 VaultShare Zero-Trust Platform — SHA-256 • Geo-Fencing • Device Lock • Secure Streaming • DRM • Complete Audit Trail • GDPR & HIPAA Compliant
                    </div>
                </div>
            </div>

            {shareFile && (
                <ShareModal file={shareFile} onClose={() => setShareFile(null)} onSuccess={() => { loadData(); }} />
            )}
        </>
    );
}
