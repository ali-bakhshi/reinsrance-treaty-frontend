// src/components/FieldRenderer/FieldRenderer.jsx
/**
 * FieldRenderer Component
 *
 * Main orchestrator component that:
 * - Determines if field is single-value or multi-value
 * - Manages edit state
 * - Passes props to appropriate child components (SingleValueField or MultiValueField)
 * - Displays confidence scores from AI extraction
 * - Tracks edit history and original values
 */

import React, { useState } from 'react';
import SingleValueField from './SingleValueField';
import MultiValueField from './MultiValueField';
import { parseMultiValue } from '../../utils/parsers';

/**
 * Confidence Badge Component
 * Displays AI confidence score with color-coded visual indicator
 * - Green (>= 90%): High confidence
 * - Amber (75-89%): Medium confidence
 * - Red (< 75%): Low confidence
 */
const ConfidenceBadge = ({ confidence }) => {
  if (!confidence) return null;

  const getColor = (conf) => {
    if (conf >= 0.9) return '#10B981'; // Green
    if (conf >= 0.75) return '#F59E0B'; // Amber
    return '#EF4444'; // Red
  };

  const formatConfidence = (conf) => {
    return `${(conf * 100).toFixed(0)}%`;
  };

  return (
    <span
      style={{
        fontSize: '11px',
        padding: '4px 6px',
        borderRadius: '4px',
        backgroundColor: '#F3F4F6',
        fontWeight: '600',
        color: getColor(confidence)
      }}
      title={`AI Confidence: ${formatConfidence(confidence)}`}
    >
      AI: {formatConfidence(confidence)}
    </span>
  );
};

/**
 * Main FieldRenderer Component
 */
const FieldRenderer = ({
  // Basic field properties
  label,
  fieldKey,
  valueStr,
  citationStr = null,
  contextStr = null,
  filename = null,
  formatter = null,

  // AI confidence score
  confidence = null,

  // Edit tracking properties
  isEdited = false,
  originalValue = null,
  originalConfidence = null,
  editCount = 0,
  lastEditedBy = null,
  lastEditedAt = null,

  // Callback functions
  onOpenCitation,
  onUpdate,
}) => {
  // Local state for editing
  const [editingField, setEditingField] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [showOriginal, setShowOriginal] = useState(false);

  /**
   * Safely convert values to strings and handle null/undefined
   * This prevents errors when trying to check for pipe separators
   */
  const safeValueStr = valueStr != null ? String(valueStr) : null;
  const safeCitationStr = citationStr != null ? String(citationStr) : null;
  const safeContextStr = contextStr != null ? String(contextStr) : null;

  /**
   * Determine if this is a multi-value field
   * Multi-value fields use pipe (|) separator
   * Example: "100.0|50.0|50.0" for multiple commission values
   */
  const hasMultipleValues =
    (safeValueStr && safeValueStr.includes('|')) ||
    (safeCitationStr && safeCitationStr.includes('|'));

  // ============================================================================
  // Edit handlers
  // ============================================================================

  /**
   * Start editing a field
   * @param {string} key - The field key being edited
   * @param {string} currentValue - Current value to populate edit input
   */
  const startEditing = (key, currentValue) => {
    setEditingField(key);
    setEditValues({ [key]: currentValue || '' });
  };

  /**
   * Save edited value
   * Calls parent's onUpdate callback to persist changes
   * @param {string} key - The field key being saved
   */
  const saveEdit = (key) => {
    console.log('Saving edit:', key, editValues[key]);
    if (onUpdate) {
      onUpdate(key, editValues[key]);
    }
    setEditingField(null);
    setEditValues({});
  };

  /**
   * Cancel editing and discard changes
   */
  const cancelEdit = () => {
    setEditingField(null);
    setEditValues({});
  };

  /**
   * Handle input value change during editing
   * @param {string} key - The field key being edited
   * @param {string} value - New value from input
   */
  const handleEditChange = (key, value) => {
    setEditValues((prev) => ({ ...prev, [key]: value }));
  };

  /**
   * Toggle display of original AI-extracted value
   */
  const toggleOriginal = () => {
    setShowOriginal(!showOriginal);
  };

  // ============================================================================
  // Render logic
  // ============================================================================

  /**
   * Render MultiValueField for fields with multiple values
   * Example: Multiple commission rates with different contexts
   */
  if (hasMultipleValues) {
    const items = parseMultiValue(safeValueStr, safeCitationStr, safeContextStr);

    return (
      <MultiValueField
        label={label}
        items={items}
        formatter={formatter}
        confidence={confidence}
        filename={filename}
        onOpenCitation={onOpenCitation}
        ConfidenceBadge={ConfidenceBadge}
      />
    );
  }

  /**
   * Render SingleValueField for standard single-value fields
   * Includes edit tracking, confidence scores, and citation links
   */
  return (
    <SingleValueField
      // Basic properties
      label={label}
      fieldKey={fieldKey}
      valueStr={safeValueStr}
      citationStr={safeCitationStr}
      contextStr={safeContextStr}
      filename={filename}
      formatter={formatter}

      // Confidence score
      confidence={confidence}

      // Edit state
      isEditing={editingField === fieldKey}
      editValue={editValues[fieldKey]}

      // Edit handlers
      onStartEdit={startEditing}
      onSaveEdit={saveEdit}
      onCancelEdit={cancelEdit}
      onEditValueChange={handleEditChange}
      onOpenCitation={onOpenCitation}

      // Edit tracking metadata
      isEdited={isEdited}
      originalValue={originalValue}
      originalConfidence={originalConfidence}
      editCount={editCount}
      lastEditedBy={lastEditedBy}
      lastEditedAt={lastEditedAt}

      // Original value display
      showOriginal={showOriginal}
      onToggleOriginal={toggleOriginal}

      // Pass ConfidenceBadge component
      ConfidenceBadge={ConfidenceBadge}
    />
  );
};

export default FieldRenderer;