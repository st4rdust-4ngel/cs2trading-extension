# CS2Trading Trade Verifier Extension

Chrome extension for automatically detecting Steam trade offers and verifying them on CS2Trading (Dislounge).

## Features

- **Auto-Detection**: Automatically detects when you visit a Steam trade offer page
- **One-Click Verification**: Send trade offers to the API for verification
- **Real-Time Status**: Check verification status directly from the extension popup
- **Visual Indicators**: Shows floating notification when trade is detected

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `cs2trading-extension` folder

## How It Works

1. User installs the Chrome extension
2. When user visits `steamcommunity.com/tradeoffer/*`, the extension detects the trade offer ID
3. Extension sends the trade offer ID to the Dislounge API
4. Background job polls Steam API to check trade status
5. Trade is marked complete when status = 3 (Accepted)

## URL Pattern

The extension monitors:
```
https://steamcommunity.com/tradeoffer/{trade_offer_id}/
```

## API Endpoints

- `POST /api/extension/webhook` - Receive trade offer from extension
- `GET /api/trades/:id/verification` - Get verification status
- `POST /api/trades/:id/verify` - Manual verification

## File Structure

```
cs2trading-extension/
├── manifest.json       # Extension manifest (MV3)
├── background.js       # Service worker
├── content.js          # Content script (trade detection)
├── popup.html          # Extension popup
├── popup.js            # Popup logic
├── icons/              # Extension icons
└── README.md           # This file
```

## Trade Status States

| State | Name | Meaning |
|-------|------|---------|
| 1 | Invalid | Trade is invalid |
| 2 | Open | Waiting for acceptance |
| 3 | Accepted | Trade completed ✅ |
| 4 | Countered | User made counter-offer |
| 5 | Expired | Trade expired |
| 6 | Canceled | Trade canceled |
| 7 | Declined | User declined ❌ |
| 8 | InvalidItems | Items no longer available |

## Configuration

The extension can be configured with:
- `apiKey`: Your Dislounge API key for authentication
- `extensionEnabled`: Enable/disable detection
- `notificationsEnabled`: Show desktop notifications

## Development

To test locally:
1. Load extension in Chrome (see Installation)
2. Visit a Steam trade offer page
3. Check console for logs: `CS2Trading: Detected trade offer: {id}`
4. Click extension icon to see popup with detected trade
