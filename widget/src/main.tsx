import React from 'react';
import ReactDOM from 'react-dom/client';
import Widget from './Widget';
import './styles.css';

/**
 * THI Widget - Embeddable Specialist Dashboard
 * 
 * As specified in Section 5.2:
 * - Runs in sandboxed iframe
 * - Communicates via postMessage
 * - Receives auth token from parent
 * - Displays THI score, cases, achievements
 */

// Widget initialization from parent window
declare global {
  interface Window {
    THIWidget?: {
      init: (config: { token: string; containerId?: string }) => void;
    };
  }
}

// Listen for token from parent window
window.addEventListener('message', (event) => {
  // Security: Verify origin in production
  if (event.data.type === 'THI_INIT') {
    const { token } = event.data;
    
    // Store token for API calls
    sessionStorage.setItem('thi_token', token);
    
    // Render widget
    const root = document.getElementById('root');
    if (root) {
      ReactDOM.createRoot(root).render(
        <React.StrictMode>
          <Widget token={token} />
        </React.StrictMode>
      );
    }
  }
});

// Export widget API for direct embedding
export const THIWidget = {
  init: (config: { token: string; containerId?: string }) => {
    const container = config.containerId 
      ? document.getElementById(config.containerId)
      : document.getElementById('thi-widget');
    
    if (container) {
      const iframe = document.createElement('iframe');
      iframe.src = window.location.origin + '/widget';
      iframe.style.width = '100%';
      iframe.style.height = '600px';
      iframe.style.border = 'none';
      iframe.sandbox.add('allow-scripts', 'allow-same-origin');
      
      container.appendChild(iframe);
      
      // Send token to iframe
      iframe.addEventListener('load', () => {
        iframe.contentWindow?.postMessage({
          type: 'THI_INIT',
          token: config.token
        }, '*');
      });
    }
  }
};

// Expose on window for script tag usage
if (typeof window !== 'undefined') {
  window.THIWidget = THIWidget;
}

