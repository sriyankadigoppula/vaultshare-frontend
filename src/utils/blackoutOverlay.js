// Pre-create the overlay instance for zero-latency toggling
let globalOverlay = null;

const getOrCreateOverlay = () => {
  if (globalOverlay) return globalOverlay;

  globalOverlay = document.createElement('div');
  globalOverlay.id = 'securevault-black-screen';
  globalOverlay.style.cssText = `
        position: fixed !important;
        top: 0 !important; left: 0 !important;
        width: 100vw !important; height: 100vh !important;
        background: #000000 !important;
        z-index: 2147483647 !important;
        display: none;
        align-items: center !important;
        justify-content: center !important;
        color: #333 !important;
        font-family: sans-serif !important;
        font-weight: bold !important;
        cursor: none !important;
        pointer-events: all !important;
    `;
  globalOverlay.innerText = 'SECURITY POLICY: SCREENSHOTS BLOCKED';
  document.body.appendChild(globalOverlay);
  return globalOverlay;
};

/**
 * showBlackOverlay - Instant blackout
 */
export const showBlackOverlay = () => {
  const overlay = getOrCreateOverlay();
  overlay.style.display = 'flex';

  setTimeout(() => {
    overlay.style.display = 'none';
  }, 10000);
};
