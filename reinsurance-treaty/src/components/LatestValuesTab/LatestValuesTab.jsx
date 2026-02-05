// src/components/LatestValuesTab/LatestValuesTab.jsx
// FINAL VERSION: Shows exact backend error details for debugging

import React, { useState, useEffect } from 'react';
import { Sparkles, FileText, AlertCircle, XCircle } from 'lucide-react';
import styles from './LatestValuesTab.module.css';
import { API_CONFIG } from '../../config/config';

const LatestValuesTab = ({ selectedTreaty, selectedCategory, onOpenCitation }) => {
  const [latestData, setLatestData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorDetails, setErrorDetails] = useState(null);

  const fetchLatestValues = React.useCallback(async () => {
    if (!selectedTreaty) {
      setLatestData(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setErrorDetails(null);

      const token = localStorage.getItem('access_token');
      const treatyNum = selectedTreaty.replace('TTY-', '').replace('tty-', '');

      console.log(`Fetching latest values for treaty ${treatyNum}, category ${selectedCategory}`);

      const response = await fetch(
        `${API_CONFIG.baseUrl}/treaties/${treatyNum}/latest-values?category=${selectedCategory}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('Response status:', response.status);

      if (!response.ok) {
        // Try to get error details from response
        let errorDetail = `HTTP ${response.status}: ${response.statusText}`;
        let errorData = null;

        try {
          errorData = await response.json();
          console.error('Error response data:', errorData);

          // Extract the actual error message
          if (errorData.detail) {
            errorDetail = errorData.detail;
          } else if (errorData.message) {
            errorDetail = errorData.message;
          }

          setErrorDetails(errorData);
        } catch (e) {
          // If response is not JSON, try to get text
          try {
            const errorText = await response.text();
            console.error('Error response text:', errorText);
            if (errorText) {
              errorDetail = errorText.substring(0, 500);
            }
          } catch (textError) {
            console.error('Could not read error response');
          }
        }

        throw new Error(errorDetail);
      }

      const data = await response.json();
      console.log('Latest values data received:', data);

      // Validate the data structure
      if (!data.latest_values) {
        console.warn('No latest_values in response:', data);
        throw new Error('Invalid response format: missing latest_values');
      }

      setLatestData(data.latest_values);
    } catch (err) {
      console.error('Error fetching latest values:', err);
      setError(err.message || 'Failed to fetch latest values');
    } finally {
      setLoading(false);
    }
  }, [selectedTreaty, selectedCategory]);

  useEffect(() => {
    fetchLatestValues();
  }, [fetchLatestValues]);


  const formatConfidence = (conf) => {
    if (!conf && conf !== 0) return 'N/A';
    const numConf = parseFloat(conf);
    return isNaN(numConf) ? 'N/A' : `${(numConf * 100).toFixed(1)}%`;
  };

  const getConfidenceColor = (conf) => {
    if (!conf && conf !== 0) return '#6B7280';
    const numConf = parseFloat(conf);
    if (isNaN(numConf)) return '#6B7280';
    if (numConf >= 0.9) return '#10B981';
    if (numConf >= 0.75) return '#F59E0B';
    return '#EF4444';
  };

  // Extract text from context, handling both string and object formats
  const extractContextText = (context) => {
    if (!context) return '';

    // If it's already a string, return it
    if (typeof context === 'string') {
      return context;
    }

    // If it's an object with a 'note' property, extract the note
    if (typeof context === 'object' && context !== null) {
      if (context.note) {
        return String(context.note);
      }
      // Try to extract any string value from the object
      const values = Object.values(context).filter(v => typeof v === 'string');
      if (values.length > 0) {
        return values[0];
      }
    }

    // Try to stringify if it's some other format
    try {
      return JSON.stringify(context);
    } catch (e) {
      console.warn('Could not extract context text:', context);
      return '';
    }
  };

  // Parse multi-value fields with proper context handling and error recovery
  const parseMultiValue = (fieldData) => {
    if (!fieldData || fieldData.value === null || fieldData.value === undefined) {
      return null;
    }

    try {
      const valueStr = fieldData.value || '';
      const citationStr = fieldData.citation || '';
      const contextStr = fieldData.context || '';
      const confidenceStr = fieldData.confidence_combined || '';
      const sourceStr = fieldData.source || '';

      // Check if this is a multi-value field (contains pipe separator)
      if (typeof valueStr === 'string' && valueStr.includes('|')) {
        const values = valueStr.split('|').map(v => v.trim());
        const citations = citationStr && typeof citationStr === 'string'
          ? citationStr.split('|').map(c => c.trim())
          : [];

        // Split contexts by pipe and extract text from each
        let contexts = [];
        if (contextStr) {
          if (typeof contextStr === 'string' && contextStr.includes('|')) {
            // Pipe-separated string contexts
            contexts = contextStr.split('|').map(c => extractContextText(c.trim()));
          } else if (typeof contextStr === 'string') {
            // Single string context - replicate for all values
            const extractedContext = extractContextText(contextStr);
            contexts = values.map(() => extractedContext);
          } else {
            // Object or other format - try to extract for each value
            contexts = values.map(() => extractContextText(contextStr));
          }
        }

        const confidences = confidenceStr && typeof confidenceStr === 'string'
          ? confidenceStr.split('|').map(c => c.trim())
          : [];

        const sources = sourceStr && typeof sourceStr === 'string'
          ? sourceStr.split('|').map(s => s.trim())
          : [];

        return values.map((value, idx) => ({
          value: value || 'N/A',
          citation: citations[idx] || '',
          context: contexts[idx] || '',
          confidence: confidences[idx] || null,
          source: sources[idx] || fieldData.source || ''
        }));
      }

      // Single value - extract context text
      return [{
        value: valueStr,
        citation: citationStr,
        context: extractContextText(contextStr),
        confidence: confidenceStr,
        source: sourceStr
      }];
    } catch (parseError) {
      console.error('Error parsing field data:', fieldData, parseError);
      // Return a safe fallback
      return [{
        value: 'Error parsing data',
        citation: '',
        context: '',
        confidence: null,
        source: ''
      }];
    }
  };

  // Render multi-value field as separate cards with context
  const renderMultiValueField = (fieldLabel, fieldData) => {
    const items = parseMultiValue(fieldData);

    if (!items) {
      return (
        <tr key={fieldLabel} className={styles.tableRow}>
          <td className={styles.fieldLabel}>{fieldLabel}</td>
          <td className={styles.noData} colSpan="5">No data</td>
        </tr>
      );
    }

    // For multi-value fields, create a multi-row display
    if (items.length > 1) {
      return (
        <React.Fragment key={fieldLabel}>
          <tr className={`${styles.tableRow} ${styles.multiValueHeader}`}>
            <td className={styles.fieldLabel} rowSpan={items.length + 1}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {fieldLabel}
                <span className={styles.multiValueBadge}>
                  {items.length} values
                </span>
              </div>
            </td>
            <td colSpan="5" className={styles.multiValueNotice}>
              Multiple values:
            </td>
          </tr>
          {items.map((item, idx) => (
            <tr key={`${fieldLabel}-${idx}`} className={styles.multiValueRow}>
              <td className={styles.value}>{item.value}</td>
              <td className={styles.citation}>
                {item.citation && (
                  <button
                    onClick={() => onOpenCitation(`Page ${item.citation}`, item.source)}
                    className={styles.citationButton}
                  >
                    <FileText className="w-4 h-4" />
                    Pg {item.citation}
                  </button>
                )}
              </td>
              <td className={styles.context}>
                {item.context && item.context !== '' ? (
                  <span className={styles.contextText}>{item.context}</span>
                ) : (
                  <span className={styles.noContext}>—</span>
                )}
              </td>
              <td className={styles.confidence}>
                {item.confidence && (
                  <span
                    className={styles.confidenceBadge}
                    style={{
                      backgroundColor: `${getConfidenceColor(item.confidence)}15`,
                      color: getConfidenceColor(item.confidence),
                      borderColor: getConfidenceColor(item.confidence)
                    }}
                  >
                    {formatConfidence(item.confidence)}
                  </span>
                )}
              </td>
              <td className={styles.source} title={item.source}>
                {item.source || 'N/A'}
              </td>
            </tr>
          ))}
        </React.Fragment>
      );
    }

    // Single value - render normally with context
    const item = items[0];
    const confidence = item.confidence;
    const confidenceColor = getConfidenceColor(confidence);

    return (
      <tr key={fieldLabel} className={styles.tableRow}>
        <td className={styles.fieldLabel}>{fieldLabel}</td>
        <td className={styles.value}>{item.value || 'N/A'}</td>
        <td className={styles.citation}>
          {item.citation && (
            <button
              onClick={() => onOpenCitation(`Page ${item.citation}`, item.source)}
              className={styles.citationButton}
            >
              <FileText className="w-4 h-4" />
              Pg {item.citation}
            </button>
          )}
        </td>
        <td className={styles.context}>
          {item.context && item.context !== '' ? (
            <span className={styles.contextText}>{item.context}</span>
          ) : (
            <span className={styles.noContext}>—</span>
          )}
        </td>
        <td className={styles.confidence}>
          {confidence && (
            <span
              className={styles.confidenceBadge}
              style={{
                backgroundColor: `${confidenceColor}15`,
                color: confidenceColor,
                borderColor: confidenceColor
              }}
            >
              {formatConfidence(confidence)}
            </span>
          )}
        </td>
        <td className={styles.source} title={item.source}>
          {item.source || 'N/A'}
        </td>
      </tr>
    );
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
        <p className={styles.loadingText}>Loading latest values...</p>
      </div>
    );
  }

  if (error) {
    const isBackendError = error.includes('NoneType') || error.includes('500');

    return (
      <div className={styles.errorContainer}>
        <XCircle className="w-16 h-16" style={{ color: '#EF4444', marginBottom: '16px' }} />
        <h3 className={styles.errorTitle}>Backend Error</h3>
        <p className={styles.errorText}>{error}</p>

        {/* Specific error message for the NoneType error */}
        {error.includes('NoneType') && (
          <div style={{
            marginTop: '20px',
            padding: '20px',
            backgroundColor: '#FEE2E2',
            borderRadius: '8px',
            border: '2px solid #EF4444',
            textAlign: 'left',
            maxWidth: '700px'
          }}>
            <h4 style={{
              margin: '0 0 12px 0',
              fontSize: '16px',
              fontWeight: '700',
              color: '#991B1B',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertCircle className="w-5 h-5" />
              Backend Bug Detected
            </h4>
            <div style={{ fontSize: '14px', color: '#7F1D1D', lineHeight: '1.6' }}>
              <p style={{ margin: '0 0 12px 0' }}>
                <strong>Error:</strong> The backend is trying to call <code style={{
                  backgroundColor: '#FEF2F2',
                  padding: '2px 6px',
                  borderRadius: '3px',
                  fontFamily: 'monospace'
                }}>.get()</code> on a <code style={{
                  backgroundColor: '#FEF2F2',
                  padding: '2px 6px',
                  borderRadius: '3px',
                  fontFamily: 'monospace'
                }}>None</code> value in Python.
              </p>
              <p style={{ margin: '0 0 12px 0' }}>
                <strong>Location:</strong> <code style={{
                  backgroundColor: '#FEF2F2',
                  padding: '2px 6px',
                  borderRadius: '3px',
                  fontFamily: 'monospace',
                  fontSize: '13px'
                }}>/treaties/{selectedTreaty}/latest-values</code> endpoint
              </p>
              <p style={{ margin: '0 0 12px 0' }}>
                <strong>Cause:</strong> Treaty {selectedTreaty} has missing or null field data in the database.
              </p>
              <p style={{ margin: '0', fontWeight: '600' }}>
                ⚠️ This requires a backend code fix. See the developer documentation for the solution.
              </p>
            </div>
          </div>
        )}

        {/* General backend error info */}
        {isBackendError && !error.includes('NoneType') && (
          <div style={{
            marginTop: '16px',
            padding: '16px',
            backgroundColor: '#FEF3C7',
            borderRadius: '8px',
            border: '1px solid #FDE68A',
            textAlign: 'left',
            maxWidth: '600px'
          }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600', color: '#92400E' }}>
              Possible Backend Issues:
            </h4>
            <ul style={{ margin: '0', paddingLeft: '20px', fontSize: '13px', color: '#B45309' }}>
              <li>Treaty {selectedTreaty} has malformed data in the database</li>
              <li>Context fields contain invalid object structures</li>
              <li>Multi-value fields have inconsistent separators</li>
              <li>Missing null checks in backend code</li>
            </ul>
          </div>
        )}

        {/* Technical details for developers */}
        {errorDetails && (
          <details style={{ marginTop: '16px', textAlign: 'left', maxWidth: '700px' }}>
            <summary style={{
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              color: '#374151',
              padding: '8px',
              backgroundColor: '#F3F4F6',
              borderRadius: '4px'
            }}>
              🔧 Technical Details (for developers)
            </summary>
            <pre style={{
              marginTop: '12px',
              padding: '16px',
              backgroundColor: '#1F2937',
              color: '#F9FAFB',
              borderRadius: '6px',
              fontSize: '12px',
              overflow: 'auto',
              maxHeight: '300px',
              fontFamily: 'monospace'
            }}>
              {JSON.stringify(errorDetails, null, 2)}
            </pre>
          </details>
        )}

        <div style={{ marginTop: '24px', display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={fetchLatestValues} className={styles.retryButton}>
            Retry Loading
          </button>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 24px',
              backgroundColor: '#6B7280',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Reload Page
          </button>
        </div>

        {/* Help text */}
        <div style={{
          marginTop: '24px',
          padding: '12px',
          backgroundColor: '#F3F4F6',
          borderRadius: '6px',
          fontSize: '13px',
          color: '#6B7280',
          maxWidth: '600px'
        }}>
          <strong>For developers:</strong> Check the backend logs and refer to BACKEND_FIX_DOCUMENTATION.md
          for the complete solution to this error.
        </div>
      </div>
    );
  }

  if (!latestData) {
    return (
      <div className={styles.emptyContainer}>
        <p className={styles.emptyText}>No data available</p>
      </div>
    );
  }

  const fields = [
    { key: 'treaty_number', label: 'Treaty Number' },
    { key: 'base_addendum', label: 'Type' },
    { key: 'reinsurer', label: 'Reinsurer' },
    { key: 'effective_date', label: 'Effective Date' },
    { key: 'scope_of_business_covered', label: 'Scope of Business' },
    { key: 'retention_percentage', label: 'Retention %' },
    { key: 'retention_amount', label: 'Retention Amount' },
    { key: 'payment_frequency', label: 'Payment Frequency' },
    { key: 'initial_commission', label: 'Initial Commission' },
    { key: 'renewal_commission', label: 'Renewal Commission' },
    { key: 'waiver_of_premium', label: 'Waiver of Premium' },
    { key: 'uw_authority_extra_mortality_band', label: 'UW Authority Band' },
    { key: 'uw_authority_limit_amount', label: 'UW Authority Limit' },
    { key: 'claims_authority_limit_amount', label: 'Claims Authority Limit' },
    { key: 'treaty_limits_amount', label: 'Treaty Limits' },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <Sparkles className="w-6 h-6" style={{ color: '#F59E0B' }} />
            <div>
              <h2 className={styles.title}>Latest Values - {selectedCategory}</h2>
              <p className={styles.subtitle}>
                Most recent value for each field across all treaty documents
              </p>
            </div>
          </div>
        </div>

        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead className={styles.tableHead}>
              <tr>
                <th className={styles.tableHeader}>Field</th>
                <th className={styles.tableHeader}>Value</th>
                <th className={styles.tableHeader}>Citation</th>
                <th className={styles.tableHeader}>Context</th>
                <th className={styles.tableHeader}>Confidence</th>
                <th className={styles.tableHeader}>Source Document</th>
              </tr>
            </thead>
            <tbody className={styles.tableBody}>
              {fields.map(field => renderMultiValueField(field.label, latestData[field.key]))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LatestValuesTab;