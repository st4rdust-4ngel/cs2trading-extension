// Popup script for CS2Trading Trade Verifier Extension

document.addEventListener('DOMContentLoaded', async () => {
  const content = document.getElementById('content');
  const apiUrlInput = document.getElementById('apiUrl');
  const saveApiUrlBtn = document.getElementById('saveApiUrl');
  
  // Load API URL from storage
  const { apiUrl } = await chrome.storage.local.get('apiUrl');
  if (apiUrl) {
    apiUrlInput.value = apiUrl;
  }
  
  // Save API URL handler
  saveApiUrlBtn.addEventListener('click', async () => {
    const newApiUrl = apiUrlInput.value.trim();
    await chrome.storage.local.set({ apiUrl: newApiUrl });
    saveApiUrlBtn.textContent = 'Saved!';
    setTimeout(() => {
      saveApiUrlBtn.textContent = 'Save API URL';
    }, 1500);
  });
  
  // Get stored data
  const { lastTradeOffer, extensionEnabled, apiKey } = await chrome.storage.local.get([
    'lastTradeOffer',
    'extensionEnabled',
    'apiKey'
  ]);
  
  if (!lastTradeOffer) {
    content.innerHTML = getEmptyState();
    return;
  }
  
  // Format timestamp
  const timestamp = new Date(lastTradeOffer.timestamp);
  const formattedTime = timestamp.toLocaleString();
  
  // Get status badge class
  const statusClass = getStatusClass(lastTradeOffer.status);
  const statusText = getStatusText(lastTradeOffer.status);
  
  // Check if it's a new trade offer or existing trade offer
  if (lastTradeOffer.type === 'new') {
    // New trade offer (partner/token based)
    content.innerHTML = `
      <div class="trade-info">
        <div class="status-label">New Trade Offer</div>
        <div class="offer-id" style="font-size: 14px;">Partner: ${lastTradeOffer.partner}</div>
        <div class="timestamp">${formattedTime}</div>
        <div style="margin-top: 8px;">
          <span class="status-badge ${statusClass}">${statusText}</span>
        </div>
      </div>
      
      <div class="status-card">
        <div class="status-label">Trade Token</div>
        <div class="status-value" style="word-break: break-all; font-size: 12px;">
          ${lastTradeOffer.token}
        </div>
      </div>
      
      ${lastTradeOffer.apiResponse ? `
        <div class="status-card">
          <div class="status-label">API Response</div>
          <div class="status-value">
            ${lastTradeOffer.apiResponse.message || 'Trade sent to server'}
          </div>
        </div>
      ` : ''}
      
      <button class="btn btn-primary" id="verifyBtn">
        Check Verification Status
      </button>
      
      <button class="btn btn-secondary" id="clearBtn">
        Clear & Start Over
      </button>
    `;
    
    // Add event listeners
    document.getElementById('verifyBtn').addEventListener('click', () => {
      verifyNewTrade(lastTradeOffer.partner, lastTradeOffer.token);
    });
    
    document.getElementById('clearBtn').addEventListener('click', async () => {
      await chrome.storage.local.remove('lastTradeOffer');
      content.innerHTML = getEmptyState();
    });
    return;
  }
  
  // Existing trade offer (id based)
  content.innerHTML = `
    <div class="trade-info">
      <div class="status-label">Trade Offer ID</div>
      <div class="offer-id">#${lastTradeOffer.id}</div>
      <div class="timestamp">${formattedTime}</div>
      <div style="margin-top: 8px;">
        <span class="status-badge ${statusClass}">${statusText}</span>
      </div>
    </div>
    
    <div class="status-card">
      <div class="status-label">Trade URL</div>
      <div class="status-value" style="word-break: break-all; font-size: 12px;">
        ${lastTradeOffer.url}
      </div>
    </div>
    
    ${lastTradeOffer.apiResponse ? `
      <div class="status-card">
        <div class="status-label">API Response</div>
        <div class="status-value">
          ${lastTradeOffer.apiResponse.message || 'Trade sent to server'}
        </div>
      </div>
    ` : ''}
    
    <button class="btn btn-primary" id="verifyBtn">
      Check Verification Status
    </button>
    
    <button class="btn btn-secondary" id="clearBtn">
      Clear & Start Over
    </button>
  `;
  
  // Add event listeners
  document.getElementById('verifyBtn').addEventListener('click', () => {
    verifyTrade(lastTradeOffer.id);
  });
  
  document.getElementById('clearBtn').addEventListener('click', async () => {
    await chrome.storage.local.remove('lastTradeOffer');
    content.innerHTML = getEmptyState();
  });
});

async function getApiBaseUrl() {
  const { apiUrl } = await chrome.storage.local.get('apiUrl');
  return apiUrl || 'https://dislounge.com/api';
}

async function verifyTrade(tradeOfferId) {
  const content = document.getElementById('content');
  const btn = document.getElementById('verifyBtn');
  
  btn.textContent = 'Checking...';
  btn.disabled = true;
  
  try {
    const { apiKey } = await chrome.storage.local.get('apiKey');
    const apiBaseUrl = await getApiBaseUrl();
    
    const response = await fetch(`${apiBaseUrl}/trades/${tradeOfferId}/verification`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      
      content.innerHTML = `
        <div class="trade-info">
          <div class="status-label">Verification Status</div>
          <div style="margin-top: 8px;">
            <span class="status-badge ${getStatusClass(data.status)}">${data.status}</span>
          </div>
          ${data.message ? `<div class="timestamp" style="margin-top: 8px;">${data.message}</div>` : ''}
        </div>
        
        <div class="status-card">
          <div class="status-label">Last Updated</div>
          <div class="status-value">${new Date(data.updatedAt).toLocaleString()}</div>
        </div>
        
        <button class="btn btn-secondary" id="closeBtn">
          Close
        </button>
      `;
      
      document.getElementById('closeBtn').addEventListener('click', () => {
        window.close();
      });
    } else {
      throw new Error('Failed to fetch verification status');
    }
  } catch (error) {
    content.innerHTML = `
      <div class="status-card" style="border: 1px solid rgba(220, 53, 69, 0.3);">
        <div class="status-label" style="color: #dc3545;">Error</div>
        <div class="status-value">${error.message}</div>
      </div>
      
      <button class="btn btn-secondary" id="retryBtn">
        Try Again
      </button>
    `;
    
    document.getElementById('retryBtn').addEventListener('click', () => {
      verifyTrade(tradeOfferId);
    });
  }
}

async function verifyNewTrade(partner, token) {
  const content = document.getElementById('content');
  const btn = document.getElementById('verifyBtn');
  
  btn.textContent = 'Checking...';
  btn.disabled = true;
  
  try {
    const { apiKey } = await chrome.storage.local.get('apiKey');
    const apiBaseUrl = await getApiBaseUrl();
    
    const response = await fetch(`${apiBaseUrl}/trades/new/verification?partner=${partner}&token=${token}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      
      content.innerHTML = `
        <div class="trade-info">
          <div class="status-label">Verification Status</div>
          <div style="margin-top: 8px;">
            <span class="status-badge ${getStatusClass(data.status)}">${data.status}</span>
          </div>
          ${data.message ? `<div class="timestamp" style="margin-top: 8px;">${data.message}</div>` : ''}
        </div>
        
        <div class="status-card">
          <div class="status-label">Last Updated</div>
          <div class="status-value">${new Date(data.updatedAt).toLocaleString()}</div>
        </div>
        
        <button class="btn btn-secondary" id="closeBtn">
          Close
        </button>
      `;
      
      document.getElementById('closeBtn').addEventListener('click', () => {
        window.close();
      });
    } else {
      throw new Error('Failed to fetch verification status');
    }
  } catch (error) {
    content.innerHTML = `
      <div class="status-card" style="border: 1px solid rgba(220, 53, 69, 0.3);">
        <div class="status-label" style="color: #dc3545;">Error</div>
        <div class="status-value">${error.message}</div>
      </div>
      
      <button class="btn btn-secondary" id="retryBtn">
        Try Again
      </button>
    `;
    
    document.getElementById('retryBtn').addEventListener('click', () => {
      verifyNewTrade(partner, token);
    });
  }
}

function getEmptyState() {
  return `
    <div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
      </svg>
      <p>No trade offer detected yet.</p>
      <p style="margin-top: 8px; font-size: 12px;">
        Visit a Steam trade offer page and the extension will automatically detect it.
      </p>
    </div>
  `;
}

function getStatusClass(status) {
  switch (status) {
    case 'detected':
      return 'detected';
    case 'sent_to_api':
    case 'pending':
      return 'sent';
    case 'verified':
    case 'accepted':
    case 'complete':
      return 'verified';
    case 'error':
    case 'declined':
    case 'expired':
    case 'canceled':
      return 'error';
    default:
      return 'detected';
  }
}

function getStatusText(status) {
  switch (status) {
    case 'detected':
      return 'Detected';
    case 'sent_to_api':
      return 'Sent to Server';
    case 'pending':
      return 'Pending';
    case 'verified':
      return 'Verified';
    case 'accepted':
      return 'Accepted';
    case 'complete':
      return 'Complete';
    case 'declined':
      return 'Declined';
    case 'expired':
      return 'Expired';
    case 'canceled':
      return 'Canceled';
    case 'error':
      return 'Error';
    default:
      return status;
  }
}
