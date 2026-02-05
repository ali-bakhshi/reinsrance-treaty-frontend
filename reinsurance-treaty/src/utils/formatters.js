// ..\reinsurance_treaty_assessment_frontend\src\utils\formatters.js

/** Format currency with thousands separator */
export const formatCurrency = (value) => {
  if (value == null || value === '') return 'N/A';
  
  // Convert to string if needed
  const strValue = String(value);
  const num = parseFloat(strValue);
  
  return isNaN(num) ? strValue : `$${num.toLocaleString()}`;
};

/** Format percentage */
export const formatPercentage = (value) => {
  if (value == null || value === '') return 'N/A';
  
  // Convert to string if needed
  const strValue = String(value);
  return `${strValue}%`;
};

/** Format confidence as percentage */
export const formatConfidence = (confidence) => {
  if (confidence == null) return 'N/A';
  
  const num = parseFloat(confidence);
  return isNaN(num) ? 'N/A' : `${(num * 100).toFixed(0)}%`;
};

/** Get color based on confidence level */
export const getConfidenceColor = (confidence) => {
  if (confidence == null) return '#6B7280'; // Default gray
  
  const num = parseFloat(confidence);
  if (isNaN(num)) return '#6B7280';
  
  if (num >= 0.9) return '#10B981'; // Green
  if (num >= 0.75) return '#F59E0B'; // Amber
  return '#EF4444'; // Red
};