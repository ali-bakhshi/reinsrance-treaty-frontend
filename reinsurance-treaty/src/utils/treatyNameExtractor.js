// src/utils/treatyNameExtractor.js

/**
 * Extract treaty name from filename
 * Example: "20-7-9-296.2017_00_Tty01_Accelerated Protection Treaty, 20170101.pdf"
 * Returns: "Accelerated Protection Treaty, 20170101"
 */
export const extractTreatyName = (filename) => {
  console.log('extractTreatyName called with:', filename);

  if (!filename) {
    console.log('extractTreatyName: No filename provided');
    return 'Unnamed Treaty';
  }

  try {
    // Pattern: Extract everything after "Tty01_" or "Tty_" or "TtyXX_" until ".pdf"
    // More flexible regex to handle Tty, Tty01, Tty1, etc.
    const match = filename.match(/Tty\d*_(.+?)\.pdf$/i);

    console.log('extractTreatyName regex match:', match);

    if (match && match[1]) {
      const extractedName = match[1].trim();
      console.log('extractTreatyName extracted:', extractedName);
      return extractedName;
    }

    console.log('extractTreatyName: No match found, trying fallback');

    // Fallback: Try to extract from filename after last underscore
    const parts = filename.replace('.pdf', '').split('_');
    if (parts.length > 1) {
      const fallbackName = parts[parts.length - 1].trim();
      console.log('extractTreatyName fallback:', fallbackName);
      return fallbackName;
    }

    // Last resort: Return filename without extension
    const lastResort = filename.replace('.pdf', '').trim();
    console.log('extractTreatyName last resort:', lastResort);
    return lastResort;

  } catch (error) {
    console.error('Error extracting treaty name:', error);
    return 'Unnamed Treaty';
  }
};

/**
 * Format treaty number for display (ensure TTY- prefix)
 */
export const formatTreatyNumber = (treatyNumber) => {
  if (!treatyNumber) return '';

  const num = String(treatyNumber);
  if (num.startsWith('TTY-') || num.startsWith('tty-')) {
    return num.toUpperCase();
  }
  return `TTY-${num}`;
};