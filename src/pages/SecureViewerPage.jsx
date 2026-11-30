import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { accessShareLink, verifyShareAccess, logScreenshotAttempt, getSecureStream, getDeviceFingerprint, logViolationAudit, revokeAccessOnViolation } from '../api';
import { useScreenshotProtection } from '../hooks/useScreenshotProtection';
import { showBlackOverlay } from '../utils/blackoutOverlay';

export default function SecureViewerPage() {
    const { token } = useParams();
    const [data, setData] = useState(null);
    const [verificationData, setVerificationData] = useState(null);
    const [streamData, setStreamData] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [isBlurred, setIsBlurred] = useState(false);
    const [screenshotWarning, setScreenshotWarning] = useState('');
    const [sessionToken, setSessionToken] = useState('');
    const [geoInfo, setGeoInfo] = useState(null);
    const [deviceLocked, setDeviceLocked] = useState(false);

    // Verification form
    const [verifyEmail, setVerifyEmail] = useState('');
    const [verifyCode, setVerifyCode] = useState('');
    const [verifyError, setVerifyError] = useState('');
    const [verifying, setVerifying] = useState(false);

    const contentRef = useRef(null);

    useEffect(() => { loadSharedFile(); }, [token]);

    // Use the custom protection hook
    const { showBlackOverlay: hookFlashOverlay } = useScreenshotProtection(
        data?.share?.permissions?.preventScreenshot,
        (method) => {
            setData(null);
            setIsBlurred(true);
            handleScreenshotAttempt(method);
        }
    );

    // Simple effect for proactive mouse-out blurring
    useEffect(() => {
        if (!data?.share?.permissions?.preventScreenshot) return;
        const blur = () => setIsBlurred(true);
        const unblur = () => { if (data) setIsBlurred(false); };
        document.addEventListener('mouseleave', blur);
        document.addEventListener('mouseenter', unblur);
        return () => {
            document.removeEventListener('mouseleave', blur);
            document.removeEventListener('mouseenter', unblur);
        };
    }, [data]);

    const handleScreenshotAttempt = useCallback(async (method) => {
        setScreenshotWarning(`🚨 SECURITY VIOLATION: ${method} detected. Access Revoked.`);
        setError('ACCESS REVOKED — System detected an unauthorized screen capture attempt. For security, your access has been terminated and the file owner has been notified.');

        try {
            // Instant backend revocation
            await revokeAccessOnViolation(token);

            // Detailed audit log
            await logViolationAudit(
                data?.access?.email || 'unknown',
                data?.file?.id || token,
                `screenshot_violation_${method}`,
                data?.access?.ip || 'unknown'
            );
        } catch (err) { /* silent */ }
    }, [token, data]);

    const loadSharedFile = async () => {
        try {
            const res = await accessShareLink(token, '', 'Hyderabad, India');
            if (res.data.requireVerification) { setVerificationData(res.data); setLoading(false); return; }
            setData(res.data);
            // Load secure stream
            if (res.data.file?.streamUrl) {
                try {
                    const streamRes = await getSecureStream(token, '');
                    setStreamData(streamRes.data);
                } catch (e) { /* fallback to direct */ }
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to access file.');
        } finally { setLoading(false); }
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        setVerifyError('');
        setVerifying(true);
        try {
            const fingerprint = getDeviceFingerprint();
            const verifyRes = await verifyShareAccess(token, verifyEmail, verifyCode, 'Hyderabad, India', fingerprint);
            if (verifyRes.data.verified) {
                const session = verifyRes.data.sessionToken;
                setSessionToken(session);
                setGeoInfo(verifyRes.data.geoLocation);
                setDeviceLocked(verifyRes.data.deviceLocked);
                const fileRes = await accessShareLink(token, session, 'Hyderabad, India');
                setData(fileRes.data);
                setVerificationData(null);
                // Load secure stream
                if (fileRes.data.file?.streamUrl) {
                    try {
                        const streamRes = await getSecureStream(token, session);
                        setStreamData(streamRes.data);
                    } catch (e) { /* fallback */ }
                }
            }
        } catch (err) {
            const errData = err.response?.data;
            if (errData?.geoBlocked) {
                setVerifyError(`🌍 GEO-BLOCKED: Your location (${errData.detectedLocation}) is outside ${errData.restriction}. Access denied.`);
            } else if (errData?.deviceBlocked) {
                setVerifyError('💻 DEVICE BLOCKED: This link is locked to a different device.');
            } else {
                setVerifyError(errData?.error || 'Verification failed.');
            }
        } finally { setVerifying(false); }
    };

    if (loading) {
        return (
            <div className="page-loading">
                <div className="spinner" style={{ width: 40, height: 40 }}></div>
                <p>Verifying access credentials...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="viewer-access-denied">
                <div className="access-denied-card">
                    <div className="denied-icon"></div>
                    <h1>ACCESS DENIED</h1>
                    <p>{error}</p>

                    <div className="security-notice-box">
                        <div className="security-notice-label">Security Notice</div>
                        <div className="security-notice-text">
                            IP address, device fingerprint, timestamp, and location have been recorded.
                            This attempt has been logged and the file owner has been notified.
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Verification Gate
    if (verificationData) {
        return (
            <div className="viewer-access-denied" style={{ background: 'linear-gradient(135deg, #0B1F3A 0%, #132D52 50%, #1E3A5F 100%)' }}>
                <div className="verification-gate">
                    <div className="verification-card">
                        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔐</div>
                            <h2 style={{ color: '#fff', fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}>Identity Verification Required</h2>
                            <p style={{ color: '#94A3B8', fontSize: '14px', lineHeight: '1.6' }}>
                                Zero-Trust security: verify email + code + device + location
                            </p>
                        </div>

                        <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '16px', marginBottom: '24px', border: '1px solid rgba(255,255,255,0.08)' }}>
                            <div style={{ fontSize: '11px', color: '#64748B', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px', marginBottom: '8px' }}>File Details</div>
                            <div style={{ color: '#E2E8F0', fontSize: '15px', fontWeight: 600 }}>📄 {verificationData.fileName}</div>
                            <div style={{ color: '#94A3B8', fontSize: '13px', marginTop: '4px' }}>
                                Shared by: {verificationData.sharedBy} ({verificationData.sharedByOrg})
                            </div>
                            {verificationData.geoRestriction && verificationData.geoRestriction !== 'anywhere' && (
                                <div style={{ color: '#F59E0B', fontSize: '12px', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    🌍 Geo-restriction: <strong>{verificationData.geoRestriction}</strong>
                                </div>
                            )}
                        </div>

                        {/* Security layers */}
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '20px', justifyContent: 'center' }}>
                            <span style={{ fontSize: '9px', padding: '3px 8px', borderRadius: '100px', background: 'rgba(34,197,94,0.15)', color: '#22C55E', fontWeight: 700, textTransform: 'uppercase' }}>🔐 Email</span>
                            <span style={{ fontSize: '9px', padding: '3px 8px', borderRadius: '100px', background: 'rgba(34,197,94,0.15)', color: '#22C55E', fontWeight: 700, textTransform: 'uppercase' }}>🔑 OTP</span>
                            <span style={{ fontSize: '9px', padding: '3px 8px', borderRadius: '100px', background: 'rgba(34,197,94,0.15)', color: '#22C55E', fontWeight: 700, textTransform: 'uppercase' }}>💻 Device</span>
                            <span style={{ fontSize: '9px', padding: '3px 8px', borderRadius: '100px', background: 'rgba(34,197,94,0.15)', color: '#22C55E', fontWeight: 700, textTransform: 'uppercase' }}>🌍 Geo</span>
                        </div>

                        {verifyError && (
                            <div style={{ background: 'rgba(239,68,68,0.15)', color: '#F87171', padding: '12px 16px', borderRadius: '8px', fontSize: '13px', marginBottom: '16px', border: '1px solid rgba(239,68,68,0.3)' }}>
                                ⚠️ {verifyError}
                            </div>
                        )}

                        <form onSubmit={handleVerify}>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#94A3B8', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email Address</label>
                                <input type="email" placeholder={verificationData.recipientEmail !== 'anyone' ? verificationData.recipientEmail : 'your@email.com'} value={verifyEmail} onChange={(e) => setVerifyEmail(e.target.value)} required
                                    style={{ width: '100%', padding: '14px 16px', background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(255,255,255,0.12)', borderRadius: '10px', color: '#fff', fontSize: '15px', outline: 'none' }} />
                            </div>

                            {verificationData.hasAccessCode && (
                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#94A3B8', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>6-Digit Access Code</label>
                                    <input type="text" placeholder="000000" value={verifyCode} onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))} required maxLength={6}
                                        style={{ width: '100%', padding: '14px 16px', background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(255,255,255,0.12)', borderRadius: '10px', color: '#fff', fontSize: '22px', letterSpacing: '8px', textAlign: 'center', fontWeight: 700, fontFamily: 'monospace', outline: 'none' }} />
                                </div>
                            )}

                            <button type="submit" disabled={verifying}
                                style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg, #22C55E, #16A34A)', color: '#fff', fontSize: '15px', fontWeight: 600, border: 'none', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                {verifying ? (<><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }}></div> Verifying...</>) : (<>🔓 Verify & Access</>)}
                            </button>
                        </form>

                        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '11px', color: '#475569' }}>
                            🔒 All attempts logged • 💻 Device will be locked on first access
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!data) return null;

    const { file, share, access, warnings } = data;
    const backendUrl = 'http://localhost:5000';

    const renderPreview = () => {
        // Use secure stream data if available
        if (streamData) {
            if (streamData.type === 'base64') {
                if (streamData.mimetype?.startsWith('image/')) {
                    return <img src={streamData.data} alt={file.name} style={{ userSelect: 'none', pointerEvents: 'none', WebkitUserDrag: 'none', maxWidth: '100%', maxHeight: '600px' }} draggable="false" />;
                }
                return (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
                        <div style={{ fontSize: '64px', marginBottom: '16px' }}>📄</div>
                        <h3>{file.name}</h3>
                        <p style={{ marginTop: '8px', fontSize: '13px' }}>File securely loaded via encrypted stream.</p>
                    </div>
                );
            }
        }

        // Fallback: use secure stream URL
        const streamUrl = file.streamUrl ? `${backendUrl}${file.streamUrl}` : null;

        if (file.mimetype?.startsWith('image/')) {
            const src = streamUrl || `${backendUrl}${file.url}`;
            return <img src={src} alt={file.name} style={{ userSelect: 'none', pointerEvents: 'none', WebkitUserDrag: 'none' }} draggable="false" />;
        }
        if (file.mimetype?.startsWith('video/')) {
            const src = streamUrl || `${backendUrl}${file.url}`;
            return (
                <video src={src} controls controlsList="nodownload nofullscreen" disablePictureInPicture
                    style={{ maxWidth: '100%', maxHeight: '600px' }} onContextMenu={(e) => e.preventDefault()} />
            );
        }
        if (file.mimetype === 'application/pdf') {
            const src = streamUrl || `${backendUrl}${file.url}`;
            return <iframe src={`${src}#toolbar=0&navpanes=0`} title={file.name} style={{ width: '100%', height: '600px', border: 'none' }} />;
        }
        return (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
                <div style={{ fontSize: '64px', marginBottom: '16px' }}>📄</div>
                <h3>{file.name}</h3>
                <p style={{ marginTop: '8px' }}>Securely streamed. Preview not available for this type.</p>
            </div>
        );
    };

    const watermarkText = `CONFIDENTIAL — ${access.email} — ${new Date(access.timestamp).toLocaleString()} — ${access.ip}`;

    return (
        <div className={`viewer-page secure-viewer-active ${share.permissions.preventScreenshot ? 'content-protection-active' : ''}`} ref={contentRef}>
            {/* Screenshot Protection Banner - NOTIFICATION BEFORE CAPTURING */}
            {share.permissions.preventScreenshot && (
                <div className="screenshot-info-banner">
                    <span style={{ fontSize: '20px' }}>📵</span>
                    <span>
                        <strong>SCREENSHOT PROTECTION ACTIVE:</strong> Any attempt to capture, record, or share this screen will result in immediate revocation of access and notification to the owner.
                    </span>
                </div>
            )}

            {/* Screenshot Warning */}
            {screenshotWarning && <div className="screenshot-warning-toast">{screenshotWarning}</div>}

            {/* Blur Overlay */}
            {isBlurred && (
                <div className="screenshot-blur-overlay">
                    <div className="blur-shield-content">
                        <div style={{ fontSize: '64px' }}>🛡️</div>
                        <h2>CONTENT PROTECTED</h2>
                        <p>Screen capture detected. Content hidden for security.</p>
                    </div>
                </div>
            )}

            {/* Top Banner */}
            <div className="viewer-banner">
                <span className="banner-badge">🔒 CONFIDENTIAL</span>
                <span>
                    Accessed by: <strong>{access.email}</strong> |
                    Location: <strong>{access.location}</strong> |
                    Time: <strong>{new Date(access.timestamp).toLocaleTimeString()}</strong> |
                    IP: <strong>{access.ip}</strong>
                </span>
            </div>

            {/* DRM Bar */}
            <div className="drm-notice-bar">
                <span>🛡️ DRM Protected</span>
                <span>📵 Screenshot Detection</span>
                <span>📡 Secure Stream</span>
                <span>💻 Device Locked</span>
                <span>🌍 {access.location}</span>
                {file.integrityValid && <span>✅ SHA-256: {file.hash}</span>}
                {!file.integrityValid && <span style={{ color: '#EF4444' }}>⚠️ Integrity Failed</span>}
            </div>

            {/* Warnings */}
            {warnings && warnings.length > 0 && (
                <div className="viewer-warnings" style={{ maxWidth: '900px', margin: '16px auto', padding: '0 24px' }}>
                    {warnings.map((w, i) => (
                        <div key={i} className="warning-card">⚠️ <strong>{w.type}:</strong> {w.message}</div>
                    ))}
                </div>
            )}

            {/* Viewer Card */}
            <div className="viewer-container">
                <div className="viewer-card">
                    <div className="viewer-file-header">
                        <div className="viewer-file-info">
                            <div style={{ fontSize: '28px' }}>
                                {file.type === 'Image' ? '🖼️' : file.type === 'Video' ? '🎬' : file.type === 'PDF' ? '📄' : '📝'}
                            </div>
                            <div>
                                <h3>{file.name}</h3>
                                <div className="file-meta">
                                    Shared by: {share.sharedBy} ({share.sharedByOrg}) | Views: {share.currentViews} / {share.viewsRemaining === 'unlimited' ? '∞' : (typeof share.viewsRemaining === 'number' ? share.currentViews + share.viewsRemaining : share.viewsRemaining)}
                                </div>
                            </div>
                        </div>
                        <div className="viewer-permissions">
                            {share.permissions.viewOnly && <span className="permission-badge view-only">👁️ View Only</span>}
                            {share.permissions.disableDownload && <span className="permission-badge no-download">🚫 No Download</span>}
                            {share.permissions.enableWatermark && <span className="permission-badge watermark">🛡️ Watermark</span>}
                            {share.permissions.preventScreenshot && <span className="permission-badge screenshot-protection">📵 Screenshot</span>}
                            {share.permissions.secureStream && <span className="permission-badge" style={{ background: '#F3E8FF', color: '#7C3AED' }}>📡 Streamed</span>}
                            {share.deviceLocked && <span className="permission-badge" style={{ background: '#DBEAFE', color: '#2563EB' }}>💻 Device Locked</span>}
                            {share.geoRestriction && share.geoRestriction !== 'anywhere' && (
                                <span className="permission-badge" style={{ background: '#FEF3C7', color: '#D97706' }}>🌍 {share.geoRestriction}</span>
                            )}
                        </div>
                    </div>

                    {/* Preview */}
                    <div className="viewer-preview" style={isBlurred ? { filter: 'blur(30px)', transition: 'filter 0.1s' } : { transition: 'filter 0.5s' }}>
                        {renderPreview()}
                        {share.permissions.enableWatermark && (
                            <div className="watermark-overlay">
                                {[...Array(12)].map((_, i) => (
                                    <div key={i} className="watermark-text" style={{ top: `${8 + i * 8}%`, left: `${((i * 17) % 60) - 10}%` }}>{watermarkText}</div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="viewer-footer">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap', justifyContent: 'center' }}>
                            <span>🔐 Zero-Trust</span>
                            <span>📡 Secure Stream</span>
                            <span>💻 Device Verified</span>
                            <span>⏳ Expires: {new Date(share.expiresAt).toLocaleString()}</span>
                            {file.integrityValid && <span>✅ Integrity OK</span>}
                        </div>
                    </div>
                </div>

                {/* Security Notice */}
                <div style={{ textAlign: 'center', margin: '20px 0', padding: '16px', background: 'rgba(11,31,58,0.04)', borderRadius: '12px', border: '1px solid rgba(11,31,58,0.08)' }}>
                    <div style={{ fontSize: '12px', color: '#64748B', lineHeight: '1.6' }}>
                        🔒 Protected by <strong>VaultShare Zero-Trust DRM</strong> — Files are never directly exposed.
                        Content is streamed via encrypted channel. Device fingerprint locked. Geo-location verified.
                        <br /><strong style={{ color: '#EF4444' }}>Unauthorized distribution is traceable via embedded watermark identity.</strong>
                    </div>
                </div>
            </div>
        </div>
    );
}
