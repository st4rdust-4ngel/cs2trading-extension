// Background service worker for CS2Trading Trade Verifier Extension

// Store the API endpoint (configurable)
const DEFAULT_API_BASE_URL = 'https://dislounge.com/api';

// Get API base URL from storage or use default
async function getApiBaseUrl() {
  const { apiUrl } = await chrome.storage.local.get('apiUrl');
  return apiUrl || DEFAULT_API_BASE_URL;
}

// Listen for messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'TRADE_OFFER_DETECTED') {
    handleTradeOffer(message.data);
  } else if (message.type === 'NEW_TRADE_OFFER_DETECTED') {
    handleNewTradeOffer(message.data);
  }
  return true;
});

async function handleTradeOffer(data) {
  const { tradeOfferId, tradeUrl } = data;
  
  console.log('Trade offer detected:', tradeOfferId);
  
  // Store the trade offer ID in local storage for the popup to display
  await chrome.storage.local.set({
    lastTradeOffer: {
      id: tradeOfferId,
      url: tradeUrl,
      timestamp: Date.now(),
      status: 'detected'
    }
  });
  
  // Optionally send to API
  try {
    await sendToAPI(tradeOfferId, tradeUrl);
  } catch (error) {
    console.error('Failed to send to API:', error);
  }
}

async function handleNewTradeOffer(data) {
  const { partner, token, pageUrl } = data;
  
  console.log('New trade offer detected - partner:', partner, 'token:', token);
  
  // Store the new trade offer info in local storage for the popup to display
  await chrome.storage.local.set({
    lastTradeOffer: {
      type: 'new',
      partner: partner,
      token: token,
      pageUrl: pageUrl,
      timestamp: Date.now(),
      status: 'detected'
    }
  });
  
  // Send to API
  try {
    await sendNewTradeToAPI(partner, token, pageUrl);
  } catch (error) {
    console.error('Failed to send to API:', error);
  }
}

async function sendToAPI(tradeOfferId, tradeUrl) {
  try {
    // Get the API key and URL from storage (if user configured it)
    const { apiKey } = await chrome.storage.local.get('apiKey');
    const apiBaseUrl = await getApiBaseUrl();
    
    const response = await fetch(`${apiBaseUrl}/extension/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
      },
      body: JSON.stringify({
        tradeOfferId,
        tradeUrl,
        status: 'created',
        detectedAt: new Date().toISOString()
      })
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('API response:', result);
      
      // Update storage with verification status
      await chrome.storage.local.set({
        lastTradeOffer: {
          id: tradeOfferId,
          url: tradeUrl,
          timestamp: Date.now(),
          status: 'sent_to_api',
          apiResponse: result
        }
      });
    }
  } catch (error) {
    console.error('API error:', error);
  }
}

async function sendNewTradeToAPI(partner, token, pageUrl) {
  try {
    // Get the API key and URL from storage (if user configured it)
    const { apiKey } = await chrome.storage.local.get('apiKey');
    const apiBaseUrl = await getApiBaseUrl();
    
    const response = await fetch(`${apiBaseUrl}/extension/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
      },
      body: JSON.stringify({
        type: 'new_trade',
        partner: partner,
        token: token,
        pageUrl: pageUrl,
        status: 'created',
        detectedAt: new Date().toISOString()
      })
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('API response:', result);
      
      // Update storage with verification status
      await chrome.storage.local.set({
        lastTradeOffer: {
          type: 'new',
          partner: partner,
          token: token,
          pageUrl: pageUrl,
          timestamp: Date.now(),
          status: 'sent_to_api',
          apiResponse: result
        }
      });
    }
  } catch (error) {
    console.error('API error:', error);
  }
}

// Listen for installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Extension installed');
    
    // Set default values
    chrome.storage.local.set({
      extensionEnabled: true,
      autoDetect: true,
      notificationsEnabled: true
    });
  }
});

// Handle extension icon click (open popup)
chrome.action.onClicked.addListener((tab) => {
  // This won't fire because we have a popup
  // But just in case
});
