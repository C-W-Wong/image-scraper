# Chrome Image Scraper Extension

A Chrome extension that allows you to extract, preview, and download all images from any webpage with ease.

## Features

- **Extract All Images**: Scrapes images from multiple sources:
  - Standard `<img>` tags
  - CSS background images
  - SVG elements
  - Data URLs
  - Picture elements and srcset
  - Video posters
  - Favicons

- **Smart Deduplication**: Automatically removes duplicate images
- **Side Panel UI**: Clean, intuitive interface that slides in from the side
- **Image Preview**: View thumbnails of all detected images before downloading
- **Bulk Selection**: Quick "Select All" and "Deselect All" buttons
- **Flexible Downloads**: Choose where to save your images with the file picker dialog

## Installation

### Load as Unpacked Extension (Developer Mode)

1. Open Google Chrome
2. Navigate to `chrome://extensions/`
3. Enable **Developer mode** (toggle in the top-right corner)
4. Click **Load unpacked**
5. Select the `chrome-image-scraper` folder

The extension icon should now appear in your Chrome toolbar!

## Usage

1. **Navigate** to any webpage with images
2. **Click** the Image Scraper extension icon in the toolbar
3. The side panel will open on the right side
4. **Click** the "Extract Images" button
5. **Wait** for the extension to scan and display all images
6. **Select** images you want to download by clicking on them (or use Select All)
7. **Click** "Download Selected" button
8. **Choose** the save location when prompted (first image only)
9. All selected images will be downloaded to your chosen location

## File Structure

```
chrome-image-scraper/
├── manifest.json          # Extension configuration
├── service-worker.js      # Background script
├── content-script.js      # Image extraction logic
├── sidepanel.html         # Side panel UI structure
├── sidepanel.js           # Side panel logic
├── sidepanel.css          # Styling
├── generate-icons.py      # Icon generator script
├── icons/                 # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md              # This file
```

## Permissions Explained

This extension requires the following permissions:

- **activeTab**: Access to the current tab's content for image extraction
- **scripting**: Inject scripts to extract images from web pages
- **downloads**: Download selected images to your device
- **sidePanel**: Display the side panel interface
- **host_permissions** (`<all_urls>`): Work on any website

## Download Behavior

- Images are downloaded to a subfolder named `scraped-images` within your Downloads directory
- The first download will prompt you to choose the save location
- Subsequent downloads (in the same batch) will save to the same location automatically
- Each image retains its original filename (or gets a generated name)

## Limitations

- Cannot access Chrome internal pages (`chrome://`, `chrome-extension://`)
- Some websites may block image extraction due to CORS policies
- Very large pages with thousands of images may take longer to process
- Downloads are restricted to the Downloads folder (Chrome security limitation)

## Troubleshooting

### Extension doesn't work on certain pages
Some pages (like `chrome://` URLs, Chrome Web Store, and certain secure sites) restrict extension access for security reasons.

### Images not loading in preview
This can happen with cross-origin images. The extension will still attempt to download them using their original URLs.

### Downloads fail
- Check that you have write permissions to the Downloads folder
- Some images may be blocked by CORS policies
- Ensure the website allows image downloads

## Development

### Regenerating Icons

If you need to regenerate the icons:

```bash
cd chrome-image-scraper
pip install Pillow  # If not already installed
python generate-icons.py
```

### Modifying the Extension

1. Make your changes to the source files
2. Go to `chrome://extensions/`
3. Click the **Reload** button under the extension card
4. Test your changes

## Technical Details

- **Manifest Version**: V3 (latest standard)
- **Content Security Policy**: Default
- **Minimum Chrome Version**: 114+ (for sidePanel API)

## License

Free to use and modify for personal and commercial purposes.

## Support

For issues, questions, or feature requests, please create an issue in the repository.

---

Built with ❤️ using Chrome Extension Manifest V3
