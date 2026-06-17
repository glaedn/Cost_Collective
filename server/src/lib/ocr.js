import vision from '@google-cloud/vision';
import dotenv from 'dotenv';

dotenv.config();

// Google Vision client
const client = new vision.ImageAnnotatorClient({
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
});

/**
 * Real OCR Service using Google Vision API
 * Extracts text from an image URL and attempts to structure it into line items.
 */
export const analyzeReceipt = async (imageUrl) => {
  try {
    const [result] = await client.textDetection(imageUrl);
    const annotations = result.textAnnotations;

    if (!annotations || annotations.length === 0) {
      return [];
    }

    const fullText = annotations[0].description;
    const lines = fullText.split('\n');

    // Heuristic: look for lines that contain prices
    const lineItems = [];
    const priceRegex = /(\d+\.\d{2})/;

    for (const line of lines) {
      const match = line.match(priceRegex);
      if (match) {
        const price = parseFloat(match[1]);
        // Extract itemName by removing the price and trimming
        const itemName = line.replace(priceRegex, '').trim() || 'Unidentified Item';

        lineItems.push({
          itemName,
          price,
          quantity: 1, // Defaulting to 1 as quantity is hard to parse reliably without custom models
          confidence: 0.9 // Default confidence for found items
        });
      }
    }

    return lineItems;
  } catch (error) {
    console.error('Google Vision OCR Error:', error);
    // Fallback to empty if API fails or credentials missing
    return [];
  }
};
