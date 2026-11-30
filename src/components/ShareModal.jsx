import { useState } from 'react';
import { createShareLink } from '../api';

export default function ShareModal({ file, onClose, onSuccess }) {
    const [recipientEmail, setRecipientEmail] = useState('');
    const [duration, setDuration] = useState('24h');
    const [maxViews, setMaxViews] = useState('');
    const [viewOnly, setViewOnly] = useState(true);
    const [disableDownload, setDisableDownload] = useState(true);
    const [enableWatermark, setEnableWatermark] = useState(true);
    const [preventScreenshot, setPreventScreenshot] = useState(false);
    const [secureStream, setSecureStream] = useState(true);
    const [geoRestriction, setGeoRestriction] = useState('anywhere');
    const [generatedLink, setGeneratedLink] = useState('');
    const [accessCode, setAccessCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);
    const [error, setError] = useState('');

    const handleGenerate = async () => {
        if (!recipientEmail) {
            setError('Please enter a recipient email.');
            return;
        }
        setLoading(true);
        setError('');

        try {
            const res = await createShareLink({
                fileId: file.id,
                recipientEmail,
                duration,
                maxViews: maxViews ? parseInt(maxViews) : 0,
                permissions: { viewOnly, disableDownload, enableWatermark, preventScreenshot, secureStream },
                geoRestriction,
            });

            const token = res.data.shareLink.token;
            const link = `${window.location.origin}/view/${token}`;
            setGeneratedLink(link);
            setAccessCode(res.data.accessCode);
            onSuccess?.();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to create share link.');
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(generatedLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleCopyCode = () => {
        navigator.clipboard.writeText(accessCode);
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '560px' }}>
                <div className="modal-header">
                    <h2>🔗 Secure Share Settings</h2>
                    <button className="modal-close" onClick={onClose}>✕</button>
                </div>

                <div className="modal-body">
                    {error && <div className="login-error">⚠️ {error}</div>}

                    <div className="modal-section">
                        <div className="modal-section-title">Sharing "{file.name}"</div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <span className="compliance-badge">🔐 Encrypted</span>
                            <span className="compliance-badge">📋 Audit Logged</span>
                            <span className="compliance-badge">🛡️ Zero-Trust</span>
                            <span className="compliance-badge">📡 Secure Stream</span>
                        </div>
                    </div>

                    <div className="modal-section">
                        <div className="modal-section-title">Authorized Recipient</div>
                        <div className="form-group">
                            <input
                                type="email"
                                className="form-input"
                                placeholder="recipient@organization.com"
                                value={recipientEmail}
                                onChange={(e) => setRecipientEmail(e.target.value)}
                            />
                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                                Only this email + access code + verified device can open the file
                            </div>
                        </div>
                    </div>

                    <div className="modal-section">
                        <div className="modal-section-title">Access Controls</div>
                        <div className="form-row" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                            <div className="form-group">
                                <label>Duration</label>
                                <select className="form-select" value={duration} onChange={(e) => setDuration(e.target.value)}>
                                    <option value="1h">1 Hour</option>
                                    <option value="24h">24 Hours</option>
                                    <option value="7d">7 Days</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Max Views</label>
                                <input type="number" className="form-input" placeholder="∞" min="1" value={maxViews} onChange={(e) => setMaxViews(e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label>🌍 Geo-Fence</label>
                                <select className="form-select" value={geoRestriction} onChange={(e) => setGeoRestriction(e.target.value)} style={{ fontSize: '13px' }}>
                                    <option value="anywhere">🌐 Anywhere</option>
                                    <option value="india">🇮🇳 India Only</option>
                                    <option value="hyderabad">📍 Hyderabad Only</option>
                                    <option value="mumbai">📍 Mumbai Only</option>
                                    <option value="delhi">📍 Delhi Only</option>
                                    <option value="bangalore">📍 Bangalore Only</option>
                                    <option value="usa">🇺🇸 USA Only</option>
                                    <option value="uk">🇬🇧 UK Only</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="modal-section">
                        <div className="modal-section-title">Security & DRM</div>
                        <div className="checkbox-group">
                            <label className="checkbox-label">
                                <input type="checkbox" checked={viewOnly} onChange={(e) => setViewOnly(e.target.checked)} />
                                👁️ View only
                            </label>
                            <label className="checkbox-label">
                                <input type="checkbox" checked={disableDownload} onChange={(e) => setDisableDownload(e.target.checked)} />
                                🚫 Disable download
                            </label>
                            <label className="checkbox-label">
                                <input type="checkbox" checked={enableWatermark} onChange={(e) => setEnableWatermark(e.target.checked)} />
                                🛡️ Watermark protection
                            </label>
                            <label className="checkbox-label" style={{ background: preventScreenshot ? 'rgba(220,38,38,0.05)' : 'transparent', border: preventScreenshot ? '1px solid rgba(220,38,38,0.15)' : '1px solid transparent' }}>
                                <input type="checkbox" checked={preventScreenshot} onChange={(e) => setPreventScreenshot(e.target.checked)} />
                                📵 Screenshot protection
                            </label>
                            <label className="checkbox-label" style={{ background: secureStream ? 'rgba(124,58,237,0.05)' : 'transparent', border: secureStream ? '1px solid rgba(124,58,237,0.15)' : '1px solid transparent' }}>
                                <input type="checkbox" checked={secureStream} onChange={(e) => setSecureStream(e.target.checked)} />
                                📡 Secure streaming (no direct file access)
                                <span style={{ fontSize: '10px', color: '#7C3AED', fontWeight: 600, marginLeft: 'auto' }}>NEW</span>
                            </label>
                        </div>
                    </div>

                    <div style={{ fontSize: '11px', color: '#64748B', padding: '8px 12px', background: '#F8FAFC', borderRadius: '8px', marginBottom: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                        <span>🔐 Email Verified</span>
                        <span>🔑 OTP Code</span>
                        <span>💻 Device Locked</span>
                        <span>🌍 Geo-Fenced: {geoRestriction === 'anywhere' ? 'Off' : geoRestriction}</span>
                    </div>

                    {!generatedLink ? (
                        <button className="btn-generate" onClick={handleGenerate} disabled={loading}>
                            {loading ? (
                                <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }}></div> Generating...</>
                            ) : (
                                <>🔗 Generate Secure Link</>
                            )}
                        </button>
                    ) : (
                        <div>
                            <div className="share-success">
                                <h4>✅ Secure Link Generated!</h4>
                                <p style={{ fontSize: '13px', color: '#16A34A', marginBottom: '8px' }}>
                                    Protected by: Email + OTP + Device Lock + Geo-Fence + DRM
                                </p>
                                <div className="share-link-box">
                                    <input type="text" value={generatedLink} readOnly />
                                    <button className="btn-copy" onClick={handleCopy}>
                                        {copied ? '✓ Copied!' : '📋 Copy'}
                                    </button>
                                </div>
                            </div>

                            <div className="access-code-box">
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                    <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                        🔑 Access Code
                                    </span>
                                    <button onClick={handleCopyCode} style={{ background: 'rgba(34,197,94,0.2)', color: '#22C55E', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}>
                                        {copiedCode ? '✓ Copied!' : '📋 Copy'}
                                    </button>
                                </div>
                                <div className="access-code-value">{accessCode}</div>
                                <div className="access-code-label">
                                    Share via separate channel (SMS, call) • Device will be locked on first access
                                </div>
                            </div>

                            <div style={{ marginTop: '16px', padding: '12px 16px', background: '#FEF3C7', borderRadius: '8px', fontSize: '12px', color: '#92400E', border: '1px solid #F59E0B' }}>
                                ⚠️ <strong>Security layers active:</strong> Email verification → OTP code → Geo-fence check → Device fingerprint lock → Secure stream
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
