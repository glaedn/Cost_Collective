import vision from '@google-cloud/vision';
import dotenv from 'dotenv';
import { createWorker } from 'tesseract.js';
import path from 'path';

dotenv.config();

let client = null;
try {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    client = new vision.ImageAnnotatorClient({
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    });
  } else {
    client = new vision.ImageAnnotatorClient();
  }
} catch (err) {
  console.error('Google Vision client initialization error:', err);
}

export const analyzeReceipt = async (imageUrl) => {
  try {
    let text = null;

    // Try Google Vision first
    if (client) {
      try {
        const [result] = await client.textDetection(imageUrl);
        const annotations = result?.textAnnotations;

        if (annotations && annotations.length > 0) {
          text = annotations[0].description;
        }
      } catch (err) {
        console.error('Google Vision OCR Error:', err);
      }
    }

    // Fallback to Tesseract if Vision failed
    if (!text) {
      console.log(`Falling back to Tesseract OCR for ${imageUrl}`);

      const worker = await createWorker('eng', 1, {
        langPath: path.resolve('..'), // Directory where 'eng.traineddata' is located at /app
        cachePath: path.resolve('.'), // Cache directory
        gzip: false // Disable gzip lookup as we have a direct eng.traineddata file
      });

      const result = await worker.recognize(imageUrl);
      text = result?.data?.text || null;

      await worker.terminate();

      if (!text) {
        console.log('No text detected by Tesseract OCR.');
        return [];
      }
    }

    // Parse text into line items
    const lines = text.split('\n');
    const priceRegex = /(\d+\.\d{2})/;
    const lineItems = [];

    for (const line of lines) {
      const match = line.match(priceRegex);
      if (!match) continue;

      const price = parseFloat(match[1]);
      const itemName = line.replace(priceRegex, '').replace(/[$,]/g, '').trim() || 'Unidentified Item';

      lineItems.push({
        itemName,
        price,
        quantity: 1,
        confidence: 0.85,
      });
    }

    console.log(`OCR parsing completed. Extracted ${lineItems.length} line items.`);
    return lineItems;
  } catch (error) {
    console.error('OCR Service Error:', error);
    return [];
  }
};
