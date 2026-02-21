// Content script for detecting Steam trade offers

(function() {
  'use strict';
  
  // Pattern to match trade offer URLs
  // Examples: 
  // https://steamcommunity.com/tradeoffer/123456789/
  // https://steamcommunity.com/tradeoffer/123456789/?l=en&key=abc123
  // https://steamcommunity.com/tradeoffer/new/?partner=325412381&token=Ictamh5K
  const TRADE_OFFER_PATTERN = /\/tradeoffer\/(?:new|(\d+))/;
  
  // Check if we're on a trade offer page
  function checkForTradeOffer() {
    const url = window.location.href;
    const match = url.match(TRADE_OFFER_PATTERN);
    
    if (match) {
      // Check if it's a new trade offer (/tradeoffer/new/)
      if (match[0].includes('/tradeoffer/new')) {
        // Extract partner and token from query params
        const urlObj = new URL(url);
        const partner = urlObj.searchParams.get('partner');
        const token = urlObj.searchParams.get('token');
        
        if (partner && token) {
          console.log('CS2Trading: Detected new trade offer - partner:', partner, 'token:', token);
          
          chrome.runtime.sendMessage({
            type: 'NEW_TRADE_OFFER_DETECTED',
            data: {
              partner: partner,
              token: token,
              pageUrl: url
            }
          });
          
          showNewTradeIndicator(partner, token);
        }
        return;
      }
      
      // Existing trade offer (/tradeoffer/{id}/)
      if (match && match[1]) {
        const tradeOfferId = match[1];
        const tradeUrl = url.split('?')[0]; // Remove query params
        
        // Only send if we haven't already sent this one
        chrome.storage.local.get(['lastTradeOffer'], (result) => {
          const lastTrade = result.lastTradeOffer;
          
          // If it's a new trade offer or different from last one
          if (!lastTrade || lastTrade.id !== tradeOfferId) {
            console.log('CS2Trading: Detected trade offer:', tradeOfferId);
            
            // Send to background script
            chrome.runtime.sendMessage({
              type: 'TRADE_OFFER_DETECTED',
              data: {
                tradeOfferId: tradeOfferId,
                tradeUrl: tradeUrl,
                pageUrl: window.location.href
              }
            });
            
            // Show visual indicator on the page
            showTradeOfferIndicator(tradeOfferId);
          }
        });
      }
    }
  }
  
  // Create and show a floating indicator on the page
  function showTradeOfferIndicator(tradeOfferId) {
    // Remove existing indicator if any
    const existing = document.getElementById('cs2trading-indicator');
    if (existing) {
      existing.remove();
    }
    
    // Create indicator element
    const indicator = document.createElement('div');
    indicator.id = 'cs2trading-indicator';
    indicator.innerHTML = `
      <div style="
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        z-index: 999999;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
        border: 1px solid rgba(255, 255, 255, 0.1);
        display: flex;
        align-items: center;
        gap: 10px;
      ">
        <div style="
          width: 24px;
          height: 24px;
          background: linear-gradient(135deg, #00d4ff 0%, #0099cc 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
        </div>
        <div>
          <div style="font-weight: 600; margin-bottom: 2px;">Trade Detected</div>
          <div style="font-size: 12px; opacity: 0.8;">Offer #${tradeOfferId}</div>
        </div>
      </div>
    `;
    
    document.body.appendChild(indicator);
    
    // Auto-hide after 10 seconds
    setTimeout(() => {
      indicator.style.transition = 'opacity 0.5s ease';
      indicator.style.opacity = '0';
      setTimeout(() => indicator.remove(), 500);
    }, 10000);
  }
  
  // Show indicator for new trade offer
  function showNewTradeIndicator(partner, token) {
    // Remove existing indicator if any
    const existing = document.getElementById('cs2trading-indicator');
    if (existing) {
      existing.remove();
    }
    
    // Create indicator element
    const indicator = document.createElement('div');
    indicator.id = 'cs2trading-indicator';
    indicator.innerHTML = `
      <div style="
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        z-index: 999999;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
        border: 1px solid rgba(255, 255, 255, 0.1);
        display: flex;
        align-items: center;
        gap: 10px;
      ">
        <div style="
          width: 24px;
          height: 24px;
          background: linear-gradient(135deg, #00d4ff 0%, #0099cc 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
        </div>
        <div>
          <div style="font-weight: 600; margin-bottom: 2px;">New Trade Offer</div>
          <div style="font-size: 12px; opacity: 0.8;">Partner: ${partner}</div>
        </div>
      </div>
    `;
    
    document.body.appendChild(indicator);
    
    // Auto-hide after 10 seconds
    setTimeout(() => {
      indicator.style.transition = 'opacity 0.5s ease';
      indicator.style.opacity = '0';
      setTimeout(() => indicator.remove(), 500);
    }, 10000);
  }
  
  // Check immediately on page load
  checkForTradeOffer();
  
  // Also check when URL changes (for SPA navigation)
  let lastUrl = window.location.href;
  const observer = new MutationObserver(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      checkForTradeOffer();
    }
  });
  
  observer.observe(document.body, { childList: true, subtree: true });
  
  // Listen for popstate events (back/forward navigation)
  window.addEventListener('popstate', () => {
    setTimeout(checkForTradeOffer, 500);
  });
})();
