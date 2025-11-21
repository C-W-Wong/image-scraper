// Content script for extracting images from the current webpage
// This script is injected into the active tab to scrape all images

(function() {
  'use strict';

  // Function to extract all images from the current page
  function extractImages() {
    const images = [];
    const imageSet = new Set(); // For deduplication

    // Helper function to convert relative URLs to absolute
    function toAbsoluteURL(url) {
      try {
        return new URL(url, document.baseURI).href;
      } catch (e) {
        return url;
      }
    }

    // Helper function to add image if valid and unique
    function addImage(url, source) {
      if (!url || url === 'none') return;

      const absoluteURL = toAbsoluteURL(url);

      // Filter valid image URLs
      if (absoluteURL.startsWith('http') || absoluteURL.startsWith('data:image')) {
        if (!imageSet.has(absoluteURL)) {
          imageSet.add(absoluteURL);
          images.push({
            url: absoluteURL,
            source: source
          });
        }
      }
    }

    // 1. Extract images from <img> tags
    const imgElements = document.querySelectorAll('img');
    imgElements.forEach((img) => {
      if (img.src) {
        addImage(img.src, 'img-tag');
      }

      // Check srcset attribute for responsive images
      if (img.srcset) {
        const srcsetUrls = img.srcset.split(',').map(src => {
          return src.trim().split(/\s+/)[0]; // Get URL part, ignore size descriptor
        });
        srcsetUrls.forEach(url => addImage(url, 'srcset'));
      }
    });

    // 2. Extract images from <picture> elements
    const pictureElements = document.querySelectorAll('picture source');
    pictureElements.forEach((source) => {
      if (source.srcset) {
        const srcsetUrls = source.srcset.split(',').map(src => {
          return src.trim().split(/\s+/)[0];
        });
        srcsetUrls.forEach(url => addImage(url, 'picture'));
      }
    });

    // 3. Extract CSS background images
    const allElements = document.querySelectorAll('*');
    allElements.forEach((element) => {
      const style = window.getComputedStyle(element);
      const bgImage = style.backgroundImage;

      if (bgImage && bgImage !== 'none') {
        // Extract URL from css url() notation
        const urlMatches = bgImage.match(/url\(['"]?(.*?)['"]?\)/g);
        if (urlMatches) {
          urlMatches.forEach(match => {
            const url = match.match(/url\(['"]?(.*?)['"]?\)/)[1];
            addImage(url, 'css-background');
          });
        }
      }
    });

    // 4. Extract SVG images
    const svgElements = document.querySelectorAll('svg');
    svgElements.forEach((svg, index) => {
      try {
        // Convert SVG to data URL
        const serializer = new XMLSerializer();
        const svgString = serializer.serializeToString(svg);
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);

        // For SVGs, we'll send the serialized string so it can be converted properly
        if (!imageSet.has(`svg-${index}`)) {
          imageSet.add(`svg-${index}`);
          images.push({
            url: url,
            source: 'svg',
            svgData: svgString // Include the actual SVG data
          });
        }
      } catch (e) {
        console.error('Error processing SVG:', e);
      }
    });

    // 5. Extract images from <svg><image> elements
    const svgImageElements = document.querySelectorAll('svg image');
    svgImageElements.forEach((img) => {
      const href = img.getAttribute('href') || img.getAttribute('xlink:href');
      if (href) {
        addImage(href, 'svg-image');
      }
    });

    // 6. Extract images from <input type="image">
    const inputImages = document.querySelectorAll('input[type="image"]');
    inputImages.forEach((input) => {
      if (input.src) {
        addImage(input.src, 'input-image');
      }
    });

    // 7. Extract images from <video> poster attributes
    const videoElements = document.querySelectorAll('video[poster]');
    videoElements.forEach((video) => {
      if (video.poster) {
        addImage(video.poster, 'video-poster');
      }
    });

    // 8. Extract images from <link rel="icon"> and <link rel="apple-touch-icon">
    const linkIcons = document.querySelectorAll('link[rel*="icon"]');
    linkIcons.forEach((link) => {
      if (link.href) {
        addImage(link.href, 'favicon');
      }
    });

    return images;
  }

  // Listen for messages from the side panel
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'extractImages') {
      try {
        const images = extractImages();
        sendResponse({
          success: true,
          images: images,
          count: images.length
        });
      } catch (error) {
        sendResponse({
          success: false,
          error: error.message
        });
      }
    }
    return true; // Keep message channel open for async response
  });

  // Auto-extract images when script loads (for immediate extraction)
  console.log('Image scraper content script loaded');
})();
