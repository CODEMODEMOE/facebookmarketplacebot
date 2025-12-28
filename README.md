# Facebook Marketplace Bulk Deleter

A Chrome extension to delete multiple Facebook Marketplace listings with configurable count and time intervals.

## Features

- Delete multiple listings in bulk
- Configurable number of listings to delete
- Adjustable time interval between deletions
- Start/Stop functionality
- Progress tracking
- Dark theme UI matching Facebook's design

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked" and select the folder containing this extension
5. The extension icon will appear in your Chrome toolbar

## Usage

1. Navigate to your Facebook Marketplace dashboard: `https://www.facebook.com/marketplace/you/dashboard/`
2. Click on "Your listings" to view your active listings
3. Click the extension icon in your Chrome toolbar
4. Enter the number of listings you want to delete
5. Set the time interval between deletions (in seconds) - recommended: 3-5 seconds
6. Click "Start Deleting"
7. The extension will automatically:
   - Click the menu button (...) on the first listing
   - Select "Delete listing" from the dropdown
   - Confirm the deletion in the modal
   - Wait for the specified interval
   - Repeat for the next listing

## Important Notes

- **Always use responsibly**: Only delete your own listings
- **Recommended interval**: Use at least 3 seconds between deletions to avoid rate limiting
- **Stay on the page**: Keep the browser tab active during the deletion process
- **Stop anytime**: Click the "Stop" button to halt the process

## Troubleshooting

If the extension is not working:

1. **Make sure you're on the correct page**: Navigate to Facebook Marketplace → Your listings
2. **Refresh the page**: Sometimes Facebook's dynamic content requires a refresh
3. **Check the console**: Open Developer Tools (F12) and check for error messages
4. **Increase the interval**: If deletions are failing, try increasing the time interval

## Technical Details

The extension uses multiple strategies to find UI elements:
- Aria labels and roles
- Text content matching
- Fallback CSS selectors

This approach makes the extension more resilient to Facebook's frequent UI changes.

## Files

- `manifest.json` - Extension configuration
- `popup.html` - Extension popup interface
- `popup.css` - Popup styling
- `popup.js` - Popup logic and communication
- `content.js` - Content script that performs the deletions
- `icons/` - Extension icons

## Disclaimer

This tool is provided for personal use only. Use at your own risk. The author is not responsible for any consequences of using this extension.
