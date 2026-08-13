/**
 * Utility to compress image base64 data URLs to stay safely within Firestore's 1MB document size limit.
 */

export async function compressDataUrl(
  dataUrl: string,
  maxDimension = 1400,
  initialQuality = 0.75
): Promise<string> {
  if (!dataUrl || typeof dataUrl !== 'string') {
    return dataUrl;
  }

  // If it's a PDF or non-image data URL, check size and return
  if (!dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }

  // If image data URL is already small (< 300KB), return as is
  if (dataUrl.length < 300000) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      // Fill white background for PNG transparency conversion
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      let compressed = canvas.toDataURL('image/jpeg', initialQuality);

      // If still larger than 700KB, drop quality further
      if (compressed.length > 700000) {
        compressed = canvas.toDataURL('image/jpeg', 0.55);
      }
      if (compressed.length > 700000) {
        // Drastic dimension reduction if image is still huge
        const smallCanvas = document.createElement('canvas');
        smallCanvas.width = Math.round(width * 0.7);
        smallCanvas.height = Math.round(height * 0.7);
        const smallCtx = smallCanvas.getContext('2d');
        if (smallCtx) {
          smallCtx.fillStyle = '#FFFFFF';
          smallCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
          smallCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
          compressed = smallCanvas.toDataURL('image/jpeg', 0.5);
        }
      }

      resolve(compressed);
    };

    img.onerror = () => {
      resolve(dataUrl);
    };

    img.src = dataUrl;
  });
}

/**
 * Check if a file or data URL exceeds Firestore's 1MB payload threshold.
 * Returns true if size is safe (< 850KB), false otherwise.
 */
export function isPayloadSizeSafe(dataUrl: string, maxBytes = 850000): boolean {
  if (!dataUrl) return true;
  return dataUrl.length <= maxBytes;
}

/**
 * Stitch multiple image data URLs vertically into a single consolidated image document.
 * Includes page headers/dividers between pages.
 */
export async function stitchImagesToSingleDataUrl(imageUrls: string[], maxWidth = 1200): Promise<string> {
  if (!imageUrls || imageUrls.length === 0) return '';
  if (imageUrls.length === 1) return compressDataUrl(imageUrls[0]);

  // Load all images asynchronously
  const loadedImages: HTMLImageElement[] = await Promise.all(
    imageUrls.map((url) => {
      return new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load image for stitching'));
        img.src = url;
      });
    })
  );

  // Calculate dimensions
  const targetWidth = maxWidth;
  let totalHeight = 0;
  const scaledHeights: number[] = [];
  const headerHeight = 30; // Height for page number label bar

  loadedImages.forEach((img) => {
    const scale = targetWidth / img.width;
    const h = Math.round(img.height * scale);
    scaledHeights.push(h);
    totalHeight += h + headerHeight + 10; // Image + page header + gap
  });

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');

  if (!ctx) return imageUrls[0];

  // Fill dark/slate background for clean page separation
  ctx.fillStyle = '#0f172a'; // slate-900
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  let currentY = 10;

  loadedImages.forEach((img, idx) => {
    const pageH = scaledHeights[idx];

    // Page Header Bar
    ctx.fillStyle = '#1e293b'; // slate-800
    ctx.fillRect(10, currentY, targetWidth - 20, headerHeight);
    
    ctx.fillStyle = '#38bdf8'; // sky-400
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`PAGE ${idx + 1} OF ${loadedImages.length}`, 20, currentY + 20);

    currentY += headerHeight;

    // Draw Image Page
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(10, currentY, targetWidth - 20, pageH);
    ctx.drawImage(img, 10, currentY, targetWidth - 20, pageH);

    currentY += pageH + 10;
  });

  const stitchedJpeg = canvas.toDataURL('image/jpeg', 0.82);
  return compressDataUrl(stitchedJpeg, 1400, 0.75);
}

