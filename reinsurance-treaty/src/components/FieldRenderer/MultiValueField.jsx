// src/components/FieldRenderer/MultiValueField.jsx
// Enhanced confidence display with hover tooltips and modal for multi-value fields

import React, { useState } from 'react';
import { FileText, X, Info } from 'lucide-react';
import styles from './FieldRenderer.module.css';

const MultiValueField = ({
  label,
  items = [],
  formatter,
  confidence,
  filename,
  onOpenCitation,
}) => {
  const [activeConfidenceModal, setActiveConfidenceModal] = useState(null);

  // Format confidence as percentage
  const formatConfidence = (conf) => {
    if (!conf && conf !== 0) return 'N/A';
    return `${(conf * 100).toFixed(1)}%`;
  };

  // Get color based on confidence level
  const getConfidenceColor = (conf) => {
    if (!conf && conf !== 0) return '#6B7280';
    if (conf >= 0.9) return '#10B981'; // Green
    if (conf >= 0.75) return '#F59E0B'; // Amber
    return '#EF4444'; // Red
  };

  // Parse confidence from pipe-separated string
  const parseConfidence = (conf, index) => {
    if (!conf) return null;

    if (typeof conf === 'string' && conf.includes('|')) {
      const values = conf.split('|');
      const itemConf = values[index];

      if (!itemConf) return null;

      // Parse "openai:0.95,di:0.95,combined:0.95"
      const confObj = {};
      itemConf.split(',').forEach(part => {
        const [key, value] = part.split(':');
        if (key && value) {
          const normalizedKey = key === 'di' ? 'document_intelligence' : key;
          confObj[normalizedKey] = parseFloat(value);
        }
      });

      return Object.keys(confObj).length > 0 ? confObj : null;
    }

    if (typeof conf === 'number') {
      return { combined: conf };
    }

    return null;
  };

  // Get combined confidence for badge
  const getCombinedConfidence = (confidenceData) => {
    if (!confidenceData) return null;
    return confidenceData.combined || confidenceData.openai || null;
  };

  // Render compact confidence badge
  const renderCompactConfidenceBadge = (confidenceData, itemIndex) => {
    if (!confidenceData) return null;

    const combinedConf = getCombinedConfidence(confidenceData);
    if (!combinedConf && combinedConf !== 0) return null;

    const isObject = typeof confidenceData === 'object' && Object.keys(confidenceData).length > 1;

    return (
      <button
        onClick={() => setActiveConfidenceModal(itemIndex)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '3px',
          fontSize: '10px',
          padding: '3px 6px',
          borderRadius: '10px',
          backgroundColor: getConfidenceColor(combinedConf) + '15',
          border: `1.5px solid ${getConfidenceColor(combinedConf)}`,
          fontWeight: '600',
          color: getConfidenceColor(combinedConf),
          cursor: isObject ? 'pointer' : 'default',
          transition: 'all 0.2s',
          marginLeft: '8px',
        }}
        onMouseEnter={(e) => {
          if (isObject) {
            e.currentTarget.style.transform = 'scale(1.05)';
            e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = 'none';
        }}
        title={isObject ? "Click to view detailed confidence scores" : `Confidence: ${formatConfidence(combinedConf)}`}
      >
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        {formatConfidence(combinedConf)}
        {isObject && <Info size={10} />}
      </button>
    );
  };

  // Render confidence modal
  const renderConfidenceModal = (confidenceData, itemIndex) => {
    if (activeConfidenceModal !== itemIndex || !confidenceData) return null;

    const isObject = typeof confidenceData === 'object' && Object.keys(confidenceData).length > 1;

    if (!isObject) {
      const conf = getCombinedConfidence(confidenceData);
      return (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => setActiveConfidenceModal(null)}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '400px',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700' }}>Confidence Score</h3>
              <button
                onClick={() => setActiveConfidenceModal(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ fontSize: '32px', fontWeight: '700', color: getConfidenceColor(conf), textAlign: 'center' }}>
              {formatConfidence(conf)}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}
        onClick={() => setActiveConfidenceModal(null)}
      >
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '32px',
            maxWidth: '500px',
            width: '90%',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '700' }}>AI Confidence Breakdown</h3>
            <button
              onClick={() => setActiveConfidenceModal(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
            >
              <X size={24} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* OpenAI Score */}
            {confidenceData.openai !== undefined && (
              <div style={{ padding: '16px', backgroundColor: '#EFF6FF', borderRadius: '8px', border: '2px solid #DBEAFE' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: '#1E40AF' }}>OpenAI GPT-4</span>
                  <span style={{ fontSize: '24px', fontWeight: '700', color: getConfidenceColor(confidenceData.openai) }}>
                    {formatConfidence(confidenceData.openai)}
                  </span>
                </div>
                <div style={{ width: '100%', height: '8px', backgroundColor: '#E0E7FF', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${confidenceData.openai * 100}%`,
                    height: '100%',
                    backgroundColor: getConfidenceColor(confidenceData.openai),
                    transition: 'width 0.3s'
                  }} />
                </div>
              </div>
            )}

            {/* Document Intelligence Score */}
            {confidenceData.document_intelligence !== undefined && (
              <div style={{ padding: '16px', backgroundColor: '#F0FDF4', borderRadius: '8px', border: '2px solid #DCFCE7' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: '#15803D' }}>Document Intelligence</span>
                  <span style={{ fontSize: '24px', fontWeight: '700', color: getConfidenceColor(confidenceData.document_intelligence) }}>
                    {formatConfidence(confidenceData.document_intelligence)}
                  </span>
                </div>
                <div style={{ width: '100%', height: '8px', backgroundColor: '#D1FAE5', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${confidenceData.document_intelligence * 100}%`,
                    height: '100%',
                    backgroundColor: getConfidenceColor(confidenceData.document_intelligence),
                    transition: 'width 0.3s'
                  }} />
                </div>
              </div>
            )}

            {/* Combined Score */}
            {confidenceData.combined !== undefined && (
              <div style={{ padding: '16px', backgroundColor: '#FFFBEB', borderRadius: '8px', border: '2px solid #FDE68A' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: '#92400E' }}>Combined Score</span>
                  <span style={{ fontSize: '24px', fontWeight: '700', color: getConfidenceColor(confidenceData.combined) }}>
                    {formatConfidence(confidenceData.combined)}
                  </span>
                </div>
                <div style={{ width: '100%', height: '8px', backgroundColor: '#FEF3C7', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${confidenceData.combined * 100}%`,
                    height: '100%',
                    backgroundColor: getConfidenceColor(confidenceData.combined),
                    transition: 'width 0.3s'
                  }} />
                </div>
              </div>
            )}
          </div>

          <div style={{ marginTop: '20px', padding: '12px', backgroundColor: '#F9FAFB', borderRadius: '6px', fontSize: '12px', color: '#6B7280' }}>
            <strong>How it works:</strong> The combined score represents the average confidence from both AI models, giving you a reliable indicator of data accuracy.
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={styles.field}>
      {/* Header Section */}
      <div className={styles.fieldHeader}>
        <div className={styles.fieldLabel}>{label}</div>
      </div>

      {/* Items Section */}
      <div className={styles.multiValueContainer}>
        {items.map((item, idx) => {
          const itemConfidence = parseConfidence(confidence, idx);

          return (
            <div key={idx} className={styles.multiValueItem}>
              <div className={styles.multiValueContent}>
                <div className={styles.multiValueMain}>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className={styles.multiValue}>
                      {formatter ? formatter(item?.value) : item?.value || 'N/A'}
                    </span>
                    {itemConfidence && renderCompactConfidenceBadge(itemConfidence, idx)}
                  </div>
                  {item?.context && (
                    <div className={styles.multiContext}>{item.context}</div>
                  )}
                </div>

                {/* Citation Button */}
                {item?.citation && (
                  <button
                    onClick={() => onOpenCitation(`Page ${item.citation}`, filename)}
                    className={styles.citationButton}
                  >
                    <FileText className="w-4 h-4" />
                    Pg {item.citation}
                  </button>
                )}
              </div>

              {/* Confidence Modal for this item */}
              {renderConfidenceModal(itemConfidence, idx)}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MultiValueField;