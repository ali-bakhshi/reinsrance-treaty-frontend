// src/components/FieldRenderer/SingleValueField.jsx
// Enhanced confidence display with hover tooltips and modal

import React, { useState } from 'react';
import { Edit2, X, FileText, Check, AlertCircle, History, Info } from 'lucide-react';
import styles from './FieldRenderer.module.css';

const SingleValueField = ({
  label,
  fieldKey,
  valueStr,
  citationStr,
  contextStr,
  filename,
  formatter,
  confidence,
  isEditing,
  editValue,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onEditValueChange,
  onOpenCitation,
  isEdited = false,
  originalValue = null,
  originalConfidence = null,
  editCount = 0,
  lastEditedBy = null,
  lastEditedAt = null,
  showOriginal = false,
  onToggleOriginal,
}) => {
  const [showConfidenceModal, setShowConfidenceModal] = useState(false);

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

  // Get the combined/average confidence for the badge
  const getCombinedConfidence = (confidenceData) => {
    if (!confidenceData) return null;

    if (typeof confidenceData === 'number') {
      return confidenceData;
    }

    if (typeof confidenceData === 'object') {
      return confidenceData.combined || confidenceData.openai || null;
    }

    return null;
  };

  // Render compact confidence badge with click to expand
  const renderCompactConfidenceBadge = (confidenceData) => {
    if (!confidenceData) return null;

    const combinedConf = getCombinedConfidence(confidenceData);
    if (!combinedConf && combinedConf !== 0) return null;

    const isObject = typeof confidenceData === 'object' && !Array.isArray(confidenceData);

    return (
      <button
        onClick={() => setShowConfidenceModal(true)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          fontSize: '11px',
          padding: '4px 8px',
          borderRadius: '12px',
          backgroundColor: getConfidenceColor(combinedConf) + '15',
          border: `1.5px solid ${getConfidenceColor(combinedConf)}`,
          fontWeight: '600',
          color: getConfidenceColor(combinedConf),
          cursor: isObject ? 'pointer' : 'default',
          transition: 'all 0.2s',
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
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        {formatConfidence(combinedConf)}
        {isObject && <Info size={12} />}
      </button>
    );
  };

  // Render detailed confidence modal
  const renderConfidenceModal = (confidenceData) => {
    if (!showConfidenceModal || !confidenceData) return null;

    const isObject = typeof confidenceData === 'object' && !Array.isArray(confidenceData);

    if (!isObject) {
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
          onClick={() => setShowConfidenceModal(false)}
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
                onClick={() => setShowConfidenceModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ fontSize: '32px', fontWeight: '700', color: getConfidenceColor(confidenceData), textAlign: 'center' }}>
              {formatConfidence(confidenceData)}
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
        onClick={() => setShowConfidenceModal(false)}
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
              onClick={() => setShowConfidenceModal(false)}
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

  const formatEditDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleString('en-AU', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    } catch {
      return dateStr;
    }
  };

  const formatUserEmail = (email) => {
    if (!email || email === 'unknown@company.com') return 'Unknown User';
    return email.split('@')[0];
  };

  return (
    <div className={styles.field}>
      {/* Header Section */}
      <div className={styles.fieldHeader}>
        <div className={styles.fieldLabel}>
          {label}
          {isEdited && (
            <span
              className={styles.editedBadge}
              title={`Edited ${editCount} time(s) by ${formatUserEmail(lastEditedBy)}`}
            >
              <Edit2 className="w-3 h-3" />
              Edited
            </span>
          )}
        </div>
        <div className={styles.fieldActions}>
          {/* Toggle to show original value */}
          {isEdited && !isEditing && originalValue && (
            <button
              onClick={onToggleOriginal}
              className={styles.historyButton}
              title="View original AI-extracted value"
            >
              <History className="w-4 h-4" />
            </button>
          )}

          {/* Edit button */}
          {!isEditing && (
            <button
              onClick={() => onStartEdit(fieldKey, valueStr)}
              className={styles.editButton}
              aria-label="Edit field"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Content Section */}
      <div className={styles.fieldContent}>
        <div className={styles.fieldValue}>
          {isEditing ? (
            // Edit mode
            <div className={styles.editContainer}>
              <input
                type="text"
                value={editValue || ''}
                onChange={(e) => onEditValueChange(fieldKey, e.target.value)}
                className={styles.editInput}
                placeholder="Enter new value..."
              />
              <button
                onClick={() => onSaveEdit(fieldKey)}
                className={styles.saveButton}
                aria-label="Save changes"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                onClick={onCancelEdit}
                className={styles.cancelButton}
                aria-label="Cancel edit"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {/* Current value with inline confidence badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div className={styles.value}>
                  {formatter ? formatter(valueStr) : valueStr || 'N/A'}
                </div>
                {confidence && renderCompactConfidenceBadge(confidence)}
              </div>

              {/* Show original value if toggled */}
              {showOriginal && isEdited && originalValue && (
                <div className={styles.originalValueBox}>
                  <div className={styles.originalLabel}>
                    <AlertCircle className="w-4 h-4" />
                    Original AI-extracted value:
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                    <div className={styles.originalValue}>
                      {formatter ? formatter(originalValue) : originalValue}
                    </div>
                    {originalConfidence && renderCompactConfidenceBadge(originalConfidence)}
                  </div>
                </div>
              )}

              {/* Context */}
              {contextStr && !isEdited && (
                <div className={styles.context}>{contextStr}</div>
              )}

              {/* Edit metadata */}
              {isEdited && (
                <div className={styles.editMetadata}>
                  <span className={styles.editBadgeInline}>
                    Manually edited {editCount > 1 ? `${editCount}x` : ''}
                  </span>
                  {lastEditedBy && lastEditedBy !== 'unknown@company.com' && (
                    <span className={styles.editUser}>
                      by {formatUserEmail(lastEditedBy)}
                    </span>
                  )}
                  {lastEditedAt && (
                    <span className={styles.editDate}>
                      on {formatEditDate(lastEditedAt)}
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Citation Button */}
        {citationStr && !isEditing && (
          <button
            onClick={() => onOpenCitation(`Page ${citationStr}`, filename)}
            className={styles.citationButton}
            aria-label={`Open citation for page ${citationStr}`}
          >
            <FileText className="w-4 h-4" />
            Pg {citationStr}
          </button>
        )}
      </div>

      {/* Confidence Modal */}
      {renderConfidenceModal(confidence)}
    </div>
  );
};

export default SingleValueField;