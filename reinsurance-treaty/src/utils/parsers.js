// ..\reinsurance_treaty_assessment_frontend\src\utils\parsers.js

/**
 * Parse multi-value strings into structured objects
 * @param {string|null} valueStr - Pipe-separated values
 * @param {string|null} citationStr - Pipe-separated citations
 * @param {string|null} contextStr - Pipe-separated contexts
 * @returns {Array<{ value: string, citation: string, context: string }>}
 */
export const parseMultiValue = (valueStr, citationStr, contextStr) => {
  // Convert to strings and handle null/undefined
  const safeValueStr = valueStr != null ? String(valueStr) : '';
  const safeCitationStr = citationStr != null ? String(citationStr) : '';
  const safeContextStr = contextStr != null ? String(contextStr) : '';

  // If no multi-value, return single object
  if (!safeValueStr || !safeValueStr.includes('|')) {
    return [
      {
        value: safeValueStr || 'N/A',
        citation: safeCitationStr || '',
        context: safeContextStr || ''
      }
    ];
  }

  // Split values, citations, and contexts
  const values = safeValueStr.split('|').map((v) => v.trim());
  const citations = safeCitationStr ? safeCitationStr.split('|').map((c) => c.trim()) : [];
  const contexts = safeContextStr ? safeContextStr.split('|').map((ctx) => ctx.trim()) : [];

  // Map into structured array
  return values.map((val, idx) => ({
    value: val || 'N/A',
    citation: citations[idx] || '',
    context: contexts[idx] || ''
  }));
};