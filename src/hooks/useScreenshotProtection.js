import { useEffect } from 'react';
import { showBlackOverlay } from '../utils/blackoutOverlay';

/**
 * useScreenshotProtection - Custom hook for Zero-Tolerance screen capture prevention
 * @param {boolean} isEnabled - Whether protection is active for this session
 * @param {function} onViolation - Callback when a capture attempt is detected (revokes access)
 */
export const useScreenshotProtection = (isEnabled, onViolation) => {
    useEffect(() => {
        if (!isEnabled) return;

        const triggerViolation = (method) => {
            // Instant imperative blackout - now toggles visibility of pre-created div
            showBlackOverlay();

            // Execute revocation logic
            onViolation(method);
        };

        const handleCapture = (e) => {
            const isPrtSc = e.key === 'PrintScreen' || e.keyCode === 44;
            const isSnipping = (e.ctrlKey || e.metaKey || e.key === 'Meta') && e.shiftKey && (e.key === 'S' || e.key === 's' || e.keyCode === 83);
            const isPrint = (e.ctrlKey || e.metaKey) && (e.key === 'p' || e.keyCode === 80);
            const isSave = (e.ctrlKey || e.metaKey) && (e.key === 's' || e.keyCode === 83) && !e.shiftKey;

            // Check for Cmd/Ctrl + Shift + 4/3 (Mac)
            const isMacCapture = e.metaKey && e.shiftKey && (e.key === '3' || e.key === '4' || e.keyCode === 51 || e.keyCode === 52);

            // Win key standalone (often precursors Snipping)
            const isWinKey = e.key === 'Meta' || e.key === 'OS' || e.keyCode === 91;

            if (isPrtSc || isSnipping || isPrint || isSave || isMacCapture || isWinKey) {
                // DON'T WAIT - Trigger blackout IMMEDIATELY
                showBlackOverlay();

                e.preventDefault();
                e.stopPropagation();

                triggerViolation(isPrtSc ? 'PrintScreen' : isSnipping ? 'Snipping tool' : isWinKey ? 'System Key' : 'Shortcut');
                return false;
            }
        };

        const handleBlur = () => {
            // Almost all screenshot tools (Snipping, Win+Shift+S) cause a window blur
            // We blackout immediately on blur to catch the capture frame
            if (isEnabled) {
                showBlackOverlay();
                triggerViolation('Focus Loss');
            }
        };

        // Listen for keys on BOTH keydown and keyup for maximum coverage
        document.addEventListener('keydown', handleCapture, true);
        document.addEventListener('keyup', handleCapture, true);
        window.addEventListener('blur', handleBlur, true);
        window.addEventListener('fullscreenchange', () => {
            showBlackOverlay();
            triggerViolation('Display Mode Change');
        }, true);
        document.addEventListener('contextmenu', (e) => { e.preventDefault(); triggerViolation('Right-click'); }, true);
        document.addEventListener('copy', (e) => { e.preventDefault(); triggerViolation('Copy'); }, true);
        document.addEventListener('visibilitychange', () => { if (document.hidden) triggerViolation('Tab switch'); }, true);

        // Pre-emptively disable select/drag
        const prevent = (e) => e.preventDefault();
        document.addEventListener('selectstart', prevent, true);
        document.addEventListener('dragstart', prevent, true);

        return () => {
            document.removeEventListener('keydown', handleCapture, true);
            document.removeEventListener('keyup', handleCapture, true);
            window.removeEventListener('blur', handleBlur, true);
        };
    }, [isEnabled, onViolation]);

    return { showBlackOverlay };
};
