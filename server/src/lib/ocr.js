import { createWorker } from 'tesseract.js';
import path from 'path';

/**
 * Local OCR Service using Tesseract.js
 * Extracts text from an image URL and attempts to structure it into line items.
 */
export const analyzeReceipt = async (imageUrl) => {
  try {
    console.log(`Starting local OCR analysis using Tesseract.js for URL: ${imageUrl}`);

    // Create the worker with local training data configuration
    const worker = await createWorker('eng', 1, {
      langPath: path.resolve('..'), // Directory where 'eng.traineddata' is located at /app
      cachePath: path.resolve('.'), // Cache directory
      gzip: false // Disable gzip lookup as we have a direct eng.traineddata file
    });

    const { data: { text } } = await worker.recognize(imageUrl);
    await worker.terminate();

    if (!text) {
      console.log('No text detected by local Tesseract OCR.');
      return [];
    }

    const lines = text.split('\n');
    const lineItems = [];
    const priceRegex = /(\d+\.\d{2})/;

    for (const line of lines) {
      const match = line.match(priceRegex);
      if (match) {
        const price = parseFloat(match[1]);
        // Extract itemName by removing the price, removing common stray symbols, and trimming
        const itemName = line.replace(priceRegex, '').replace(/[$,]/g, '').trim() || 'Unidentified Item';

        lineItems.push({
          itemName,
          price,
          quantity: 1,
          confidence: 0.8 // Standard confidence for Tesseract extraction
        });
      }
    }

    console.log(`OCR parsing completed. Extracted ${lineItems.length} line items.`);
    return lineItems;
  } catch (error) {
    console.error('Tesseract OCR Error:', error);
    return [];
  }
};
