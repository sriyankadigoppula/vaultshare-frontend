import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('vaultshare_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Auth
export const login = (email, password) =>
    api.post('/auth/login', { email, password });

export const register = (email, password, org) =>
    api.post('/auth/register', { email, password, org });

// Files
export const uploadFile = (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
};

export const getFiles = () => api.get('/files');
export const deleteFile = (id) => api.delete(`/files/${id}`);

// Sharing
export const createShareLink = (data) => api.post('/share', data);
export const getShareLinks = () => api.get('/share');

export const accessShareLink = (token, session, location) =>
    api.get(`/share/${token}`, { params: { session, location } });

export const verifyShareAccess = (token, email, accessCode, location, deviceFingerprint) =>
    api.post(`/share/verify/${token}`, { email, accessCode, location, deviceFingerprint });

export const getSecureStream = (token, session) =>
    api.get(`/share/stream/${token}`, { params: { session }, responseType: 'json' });

export const logScreenshotAttempt = (token, email, location) =>
    api.post(`/share/screenshot/${token}`, { email, location });

export const logViolationAudit = (userId, documentId, violationType, ip) =>
    api.post('/audit/screenshot', {
        userId,
        documentId,
        violationType,
        ip,
        timestamp: new Date().toISOString()
    });

export const revokeAccessOnViolation = (token) =>
    api.post(`/secure/${token}/revoke`);

export const revokeShareLink = (id) => api.post(`/share/revoke/${id}`);
export const revokeAllFileLinks = (fileId) => api.post(`/share/revoke-file/${fileId}`);
export const emergencyRevokeAll = () => api.post('/share/emergency-revoke');

// Audit
export const getAuditLogs = () => api.get('/audit');
export const getFileAuditLogs = (fileId) => api.get(`/audit/${fileId}`);

// Risk Score
export const getRiskScore = () => api.get('/risk-score');

// Device Fingerprint helper
export function getDeviceFingerprint() {
    return {
        browser: navigator.userAgent,
        os: navigator.platform,
        screenResolution: `${screen.width}x${screen.height}`,
        language: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        platform: navigator.platform,
    };
}

export default api;
