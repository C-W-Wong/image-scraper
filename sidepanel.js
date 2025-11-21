// Side panel script for Chrome Image Scraper Extension
// Handles UI logic, image display, selection, and downloads

(function() {
  'use strict';

  // State management
  let extractedImages = [];
  let selectedImages = new Set();

  // DOM elements
  const extractBtn = document.getElementById('extractBtn');
  const selectAllBtn = document.getElementById('selectAllBtn');
  const deselectAllBtn = document.getElementById('deselectAllBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const imageGrid = document.getElementById('imageGrid');
  const status = document.getElementById('status');
  const loadingOverlay = document.getElementById('loadingOverlay');
  const imageCounter = document.getElementById('imageCounter');
  const selectedCount = document.getElementById('selectedCount');
  const totalCount = document.getElementById('totalCount');

  // Event listeners
  extractBtn.addEventListener('click', extractImages);
  selectAllBtn.addEventListener('click', selectAllImages);
  deselectAllBtn.addEventListener('click', deselectAllImages);
  downloadBtn.addEventListener('click', downloadSelectedImages);

  // Extract images from the active tab
  async function extractImages() {
    try {
      showLoading(true);
      updateStatus('Extracting images from page...', 'info');

      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab) {
        throw new Error('No active tab found');
      }

      // Check if we can access the tab (some pages like chrome:// are restricted)
      if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
        throw new Error('Cannot access Chrome internal pages');
      }

      // Inject content script
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content-script.js']
      });

      // Send message to content script to extract images
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractImages' });

      if (response.success) {
        extractedImages = response.images;
        displayImages(extractedImages);

        if (extractedImages.length === 0) {
          updateStatus('No images found on this page', 'warning');
        } else {
          updateStatus(`Found ${extractedImages.length} image${extractedImages.length !== 1 ? 's' : ''}`, 'success');
          enableControls(true);
        }
      } else {
        throw new Error(response.error || 'Failed to extract images');
      }

    } catch (error) {
      console.error('Error extracting images:', error);
      updateStatus(`Error: ${error.message}`, 'error');
    } finally {
      showLoading(false);
    }
  }

  // Display images in the grid
  function displayImages(images) {
    imageGrid.innerHTML = '';
    selectedImages.clear();

    if (images.length === 0) {
      imageGrid.innerHTML = '<p class="empty-message">No images to display</p>';
      return;
    }

    images.forEach((imageData, index) => {
      const imageCard = createImageCard(imageData, index);
      imageGrid.appendChild(imageCard);
    });

    updateCounter();
  }

  // Create an image card element
  function createImageCard(imageData, index) {
    const card = document.createElement('div');
    card.className = 'image-card';
    card.dataset.index = index;

    // Create checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'image-checkbox';
    checkbox.id = `img-${index}`;
    checkbox.addEventListener('change', (e) => {
      if (e.target.checked) {
        selectedImages.add(index);
        card.classList.add('selected');
      } else {
        selectedImages.delete(index);
        card.classList.remove('selected');
      }
      updateCounter();
      updateDownloadButton();
    });

    // Create image preview
    const imgWrapper = document.createElement('div');
    imgWrapper.className = 'image-wrapper';

    const img = document.createElement('img');
    img.className = 'image-preview';
    img.src = imageData.url;
    img.alt = `Image ${index + 1}`;
    img.loading = 'lazy';

    // Handle image load errors
    img.addEventListener('error', () => {
      img.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect width="100" height="100" fill="%23ddd"/%3E%3Ctext x="50" y="50" text-anchor="middle" dy=".3em" fill="%23999"%3EError%3C/text%3E%3C/svg%3E';
      img.title = 'Failed to load image';
    });

    imgWrapper.appendChild(img);

    // Create label for checkbox (clicking anywhere on card selects it)
    const label = document.createElement('label');
    label.className = 'image-label';
    label.htmlFor = `img-${index}`;
    label.appendChild(checkbox);
    label.appendChild(imgWrapper);

    // Create info section
    const info = document.createElement('div');
    info.className = 'image-info';

    const source = document.createElement('span');
    source.className = 'image-source';
    source.textContent = imageData.source || 'unknown';
    source.title = imageData.url;

    info.appendChild(source);

    card.appendChild(label);
    card.appendChild(info);

    // Add click handler to the entire card for better UX
    card.addEventListener('click', (e) => {
      // Don't toggle if clicking directly on the checkbox (it will handle itself)
      if (e.target === checkbox) return;

      // Toggle checkbox
      checkbox.checked = !checkbox.checked;

      // Manually trigger the change event
      if (checkbox.checked) {
        selectedImages.add(index);
        card.classList.add('selected');
      } else {
        selectedImages.delete(index);
        card.classList.remove('selected');
      }

      updateCounter();
      updateDownloadButton();
    });

    return card;
  }

  // Select all images
  function selectAllImages() {
    const checkboxes = document.querySelectorAll('.image-checkbox');
    checkboxes.forEach((checkbox, index) => {
      checkbox.checked = true;
      selectedImages.add(index);
      checkbox.closest('.image-card').classList.add('selected');
    });
    updateCounter();
    updateDownloadButton();
  }

  // Deselect all images
  function deselectAllImages() {
    const checkboxes = document.querySelectorAll('.image-checkbox');
    checkboxes.forEach((checkbox, index) => {
      checkbox.checked = false;
      selectedImages.delete(index);
      checkbox.closest('.image-card').classList.remove('selected');
    });
    updateCounter();
    updateDownloadButton();
  }

  // MIME type to file extension mapping
  const MIME_TO_EXT = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/svg+xml': 'svg',
    'image/bmp': 'bmp',
    'image/tiff': 'tiff',
    'image/x-icon': 'ico',
    'image/vnd.microsoft.icon': 'ico',
    'image/avif': 'avif',
    'image/apng': 'apng'
  };

  // Helper function to get file extension from MIME type
  function getExtensionFromMime(mimeType) {
    if (!mimeType) return 'jpg';
    const cleanMime = mimeType.split(';')[0].trim().toLowerCase();
    return MIME_TO_EXT[cleanMime] || 'jpg';
  }

  // Helper function to extract extension from URL
  function getExtensionFromUrl(url) {
    try {
      const pathname = new URL(url).pathname;
      const match = pathname.match(/\.([a-zA-Z0-9]+)(\?|$)/);
      if (match && match[1]) {
        const ext = match[1].toLowerCase();
        // Validate it's a known image extension
        const validExts = Object.values(MIME_TO_EXT).concat(['jpeg']);
        if (validExts.includes(ext)) {
          return ext === 'jpeg' ? 'jpg' : ext;
        }
      }
    } catch (e) {
      // Invalid URL
    }
    return null;
  }

  // Download selected images as a single ZIP file
  async function downloadSelectedImages() {
    if (selectedImages.size === 0) {
      updateStatus('No images selected', 'warning');
      return;
    }

    downloadBtn.disabled = true;
    showLoading(true);

    try {
      const zip = new JSZip();
      const selectedIndexes = Array.from(selectedImages);
      let successCount = 0;
      let failCount = 0;

      updateStatus(`Preparing ${selectedIndexes.length} image${selectedIndexes.length !== 1 ? 's' : ''} for download...`, 'info');

      // Fetch and add each image to the ZIP
      for (let i = 0; i < selectedIndexes.length; i++) {
        const index = selectedIndexes[i];
        const imageData = extractedImages[index];

        // Update progress
        document.querySelector('.loading-overlay p').textContent =
          `Processing image ${i + 1} of ${selectedIndexes.length}...`;

        try {
          let filename;
          let blob;
          let extension;

          // Handle SVG data (from serialized SVG elements)
          if (imageData.svgData) {
            blob = new Blob([imageData.svgData], { type: 'image/svg+xml' });
            extension = 'svg';
            filename = `image-${index + 1}.${extension}`;

          // Handle data URLs
          } else if (imageData.url && imageData.url.startsWith('data:')) {
            const response = await fetch(imageData.url);
            blob = await response.blob();

            // Extract MIME type from data URL (e.g., data:image/png;base64,...)
            const mimeMatch = imageData.url.match(/data:(image\/[^;,]+)/);
            const mimeType = mimeMatch ? mimeMatch[1] : blob.type;
            extension = getExtensionFromMime(mimeType);
            filename = `image-${index + 1}.${extension}`;

          // Handle blob URLs (e.g., from createObjectURL)
          } else if (imageData.url && imageData.url.startsWith('blob:')) {
            const response = await fetch(imageData.url);
            blob = await response.blob();
            extension = getExtensionFromMime(blob.type);
            filename = `image-${index + 1}.${extension}`;

          // Handle regular HTTP(S) URLs
          } else {
            const response = await fetch(imageData.url);
            if (!response.ok) throw new Error('Failed to fetch');
            blob = await response.blob();

            // Try to get extension from URL first (most reliable)
            extension = getExtensionFromUrl(imageData.url);

            // If no extension in URL, get it from Content-Type header
            if (!extension) {
              const contentType = response.headers.get('Content-Type');
              extension = getExtensionFromMime(contentType || blob.type);
            }

            // Try to preserve original filename from URL
            const url = new URL(imageData.url);
            let originalFilename = url.pathname.split('/').pop() || '';

            // Clean and validate filename
            if (originalFilename && originalFilename.length > 0 && originalFilename.length < 200) {
              // Remove query parameters and clean the filename
              originalFilename = originalFilename.split('?')[0];
              originalFilename = originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_');

              // If filename has no extension or wrong extension, fix it
              const hasValidExt = /\.(jpg|jpeg|png|gif|webp|svg|bmp|tiff|ico|avif|apng)$/i.test(originalFilename);
              if (hasValidExt) {
                filename = originalFilename;
              } else {
                // Remove any existing extension and add the correct one
                const nameWithoutExt = originalFilename.replace(/\.[^.]*$/, '');
                filename = `${nameWithoutExt}.${extension}`;
              }
            } else {
              // Generate new filename
              filename = `image-${index + 1}.${extension}`;
            }
          }

          // Clean filename (remove any remaining invalid characters)
          filename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');

          // Ensure filename is unique in ZIP (handle duplicates)
          let finalFilename = filename;
          let counter = 1;
          while (zip.file(finalFilename)) {
            const nameParts = filename.split('.');
            const ext = nameParts.pop();
            const name = nameParts.join('.');
            finalFilename = `${name}_${counter}.${ext}`;
            counter++;
          }

          // Add to ZIP
          zip.file(finalFilename, blob);
          successCount++;

        } catch (error) {
          console.error(`Failed to add image ${index} to ZIP:`, error);
          failCount++;
        }
      }

      if (successCount === 0) {
        throw new Error('No images could be processed');
      }

      // Generate ZIP file
      updateStatus('Creating ZIP file...', 'info');
      document.querySelector('.loading-overlay p').textContent = 'Creating ZIP file...';

      const zipBlob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      });

      // Create download link
      const zipUrl = URL.createObjectURL(zipBlob);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
      const zipFilename = `scraped-images-${timestamp}.zip`;

      // Trigger download
      await chrome.downloads.download({
        url: zipUrl,
        filename: zipFilename,
        saveAs: true // Show file picker
      });

      // Clean up
      setTimeout(() => URL.revokeObjectURL(zipUrl), 10000);

      // Show final status
      if (failCount === 0) {
        updateStatus(`Successfully created ZIP with ${successCount} image${successCount !== 1 ? 's' : ''}!`, 'success');
      } else {
        updateStatus(
          `Created ZIP with ${successCount} image${successCount !== 1 ? 's' : ''}, ${failCount} failed`,
          'warning'
        );
      }

    } catch (error) {
      console.error('Error creating ZIP:', error);
      updateStatus(`Error: ${error.message}`, 'error');
    } finally {
      showLoading(false);
      downloadBtn.disabled = false;
      document.querySelector('.loading-overlay p').textContent = 'Extracting images...';
    }
  }

  // Update status message
  function updateStatus(message, type = 'info') {
    status.innerHTML = `<p class="status-text status-${type}">${message}</p>`;
  }

  // Show/hide loading overlay
  function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
  }

  // Enable/disable controls
  function enableControls(enable) {
    selectAllBtn.disabled = !enable;
    deselectAllBtn.disabled = !enable;
    updateDownloadButton();
  }

  // Update download button state
  function updateDownloadButton() {
    downloadBtn.disabled = selectedImages.size === 0;
  }

  // Update image counter
  function updateCounter() {
    selectedCount.textContent = selectedImages.size;
    totalCount.textContent = extractedImages.length;

    if (extractedImages.length > 0) {
      imageCounter.style.display = 'block';
    } else {
      imageCounter.style.display = 'none';
    }
  }

  // Initialize
  updateStatus('Click "Extract Images" to scan the current page', 'info');
})();
