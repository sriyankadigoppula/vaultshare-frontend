import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { getAuditLogs } from '../api';

export default function AuditLogsPage() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('ALL');

    useEffect(() => {
        loadLogs();
    }, []);

    const loadLogs = async () => {
        try {
            const res = await getAuditLogs();
            setLogs(res.data.logs);
        } catch (err) {
            console.error('Failed to load audit logs:', err);
        } finally {
            setLoading(false);
        }
    };

    const getActionBadge = (action) => {
        const map = {
            FILE_UPLOADED: { label: '⬆ Upload', cls: 'upload' },
            FILE_VIEWED: { label: '👁️ View', cls: 'view' },
            LINK_CREATED: { label: '🔗 Share', cls: 'share' },
            ACCESS_REVOKED: { label: '⛔ Revoke', cls: 'revoke' },
            ALL_ACCESS_REVOKED: { label: '🛡️ Revoke All', cls: 'revoke' },
            USER_LOGIN: { label: '🔑 Login', cls: 'login' },
            FILE_DELETED: { label: '🗑️ Delete', cls: 'delete' },
            SCREENSHOT_ATTEMPT: { label: '📵 Screenshot', cls: 'revoke' },
            AUTO_REVOKED_SCREENSHOT: { label: '🛡️ Auto-Revoke', cls: 'revoke' },
            UNAUTHORIZED_ACCESS_ATTEMPT: { label: '🚨 Unauthorized', cls: 'revoke' },
            INVALID_ACCESS_CODE: { label: '🔐 Bad Code', cls: 'revoke' },
            EMAIL_VERIFIED: { label: '✅ Verified', cls: 'view' },
            EMERGENCY_REVOKE_ALL: { label: '🚨 Emergency', cls: 'revoke' },
            GEO_BLOCK_TRIGGERED: { label: '🌍 Geo-Block', cls: 'revoke' },
            DEVICE_BLOCKED: { label: '💻 Device Block', cls: 'revoke' },
            SECURE_STREAM: { label: '📡 Stream', cls: 'view' },
        };
        const info = map[action] || { label: action, cls: 'upload' };
        return <span className={`action-badge ${info.cls}`}>{info.label}</span>;
    };

    const filteredLogs = filter === 'ALL'
        ? logs
        : logs.filter((log) => log.action === filter);

    const actionTypes = [...new Set(logs.map((l) => l.action))];

    return (
        <>
            <Navbar />
            <div className="audit-page container">
                <div className="audit-header">
                    <h1>📋 File Access Audit Trail</h1>
                    <div>
                        <select
                            className="form-select"
                            style={{ width: 'auto', padding: '8px 16px', fontSize: '13px' }}
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                        >
                            <option value="ALL">All Actions</option>
                            {actionTypes.map((a) => (
                                <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="audit-table-container">
                    {loading ? (
                        <div className="page-loading" style={{ minHeight: '200px' }}>
                            <div className="spinner"></div>
                        </div>
                    ) : filteredLogs.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-icon">📋</div>
                            <h3>No audit logs yet</h3>
                            <p>Activity will appear here as files are shared and accessed.</p>
                        </div>
                    ) : (
                        <table className="audit-table">
                            <thead>
                                <tr>
                                    <th>Action</th>
                                    <th>Details</th>
                                    <th>Performed By</th>
                                    <th>IP Address</th>
                                    <th>Location</th>
                                    <th>Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredLogs.map((log) => (
                                    <tr key={log.id}>
                                        <td>{getActionBadge(log.action)}</td>
                                        <td style={{ maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {log.details || '—'}
                                        </td>
                                        <td style={{ fontWeight: 500 }}>{log.performedBy}</td>
                                        <td><code style={{ fontSize: '12px', background: '#F1F5F9', padding: '2px 6px', borderRadius: '4px' }}>{log.ip}</code></td>
                                        <td>{log.location}</td>
                                        <td style={{ whiteSpace: 'nowrap' }}>
                                            {new Date(log.timestamp).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </>
    );
}
