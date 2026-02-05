// src/components/TreatySection/TreatySection.jsx
// Updated to handle missing base treaties

import React from 'react';
import { Download, Plus, AlertCircle } from 'lucide-react';
import FieldRenderer from '../FieldRenderer/FieldRenderer';
import { formatCurrency, formatPercentage } from '../../utils/formatters';
import { exportData } from '../../utils/exporters';
import styles from './TreatySection.module.css';

const TreatySection = ({ treatyData, activeTab, onOpenCitation, onUpdateField, selectedTreaty }) => {

  /** Helper to render a field with edit tracking */
  const renderField = (label, fieldKey, data) => {
    return (
      <FieldRenderer
        label={label}
        fieldKey={fieldKey}
        valueStr={data[`${fieldKey}_value`]}
        citationStr={data[`${fieldKey}_citation`]}
        contextStr={data[`${fieldKey}_context`]}
        filename={data.filename}
        confidence={data[`${fieldKey}_confidence`]}
        isEdited={data[`${fieldKey}_is_edited`] || false}
        originalValue={data[`${fieldKey}_original_value`]}
        originalConfidence={data[`${fieldKey}_original_confidence`]}
        editCount={data[`${fieldKey}_edit_count`] || 0}
        lastEditedBy={data[`${fieldKey}_last_edited_by`]}
        lastEditedAt={data[`${fieldKey}_last_edited_at`]}
        onOpenCitation={onOpenCitation}
        onUpdate={onUpdateField}
      />
    );
  };

  /** Handle export with loading state */
  const handleExport = async (format) => {
    try {
      await exportData(format, treatyData, activeTab, selectedTreaty);
    } catch (error) {
      console.error('Export error:', error);
      alert(`Export failed: ${error.message}`);
    }
  };

  // Check if base treaty is missing
  const hasBaseTreaty = treatyData?._has_base_treaty !== false;

  const renderBaseInfoSection = () => {
    if (!treatyData?.base_treaty) return null;

    const data = treatyData.base_treaty;

    return (
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Base Treaty Information</h2>
          <div className={styles.exportButtons}>
            <button
              onClick={() => handleExport('json')}
              className={`${styles.exportButton} ${styles.json}`}
              title="Export entire treaty as JSON (all tabs in one file)"
            >
              <Download className="w-4 h-4" />
              JSON
            </button>
            <button
              onClick={() => handleExport('csv')}
              className={`${styles.exportButton} ${styles.csv}`}
              title="Export entire treaty as Excel (CSV redirects to XLSX)"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
            <button
              onClick={() => handleExport('xlsx')}
              className={`${styles.exportButton} ${styles.xlsx}`}
              title="Export entire treaty as Excel with color-coded columns (one sheet per tab)"
            >
              <Download className="w-4 h-4" />
              XLSX
            </button>
          </div>
        </div>

        {/* Show warning if base treaty is missing */}
        {!hasBaseTreaty && (
          <div style={{
            background: '#FEF3C7',
            border: '1px solid #FDE68A',
            borderRadius: '6px',
            padding: '12px 16px',
            margin: '16px 24px 0 24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <AlertCircle className="w-5 h-5" style={{ color: '#92400E', flexShrink: 0 }} />
            <div style={{ fontSize: '14px', color: '#92400E' }}>
              <strong>Note:</strong> No base treaty document found. Showing information from addendums only.
            </div>
          </div>
        )}

        <div className={styles.sectionContent}>
          <div className={styles.grid}>
            {/* Treaty Version and Number */}
            <div>
              {data.treaty_version && data.treaty_version !== 'N/A' && (
                <div className={styles.versionInfo}>
                  <div className={styles.versionLabel}>Treaty Version</div>
                  <div className={styles.versionValue}>{data.treaty_version}</div>
                </div>
              )}
              {data.treaty_number_value && renderField("Treaty Number", "treaty_number", data)}
            </div>

            {/* Reinsurer */}
            <div>
              {data.reinsurer_value && data.reinsurer_value !== 'N/A' &&
                renderField("Reinsurer", "reinsurer", data)
              }
            </div>

            {/* Effective Date */}
            <div>
              {data.effective_date_value && data.effective_date_value !== 'N/A' &&
                renderField("Effective Date", "effective_date", data)
              }
            </div>
          </div>

          {/* Only show these sections if data exists and is not N/A */}
          {data.scope_of_business_covered_value && (
            <div style={{ marginTop: '24px' }}>
              <div className={styles.subsection}>
                <h3 className={styles.subsectionTitle}>Scope of Business</h3>
                {renderField("Scope of Business Covered", "scope_of_business_covered", data)}
              </div>
            </div>
          )}

          {data.payment_frequency_value && (
            <div style={{ marginTop: '16px' }}>
              <div className={styles.subsection}>
                <h3 className={styles.subsectionTitle}>Payment Terms</h3>
                {renderField("Payment Frequency", "payment_frequency", data)}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderPolicySection = (data, title, isAddendum = false) => {
    if (!data) return null;

    // Check if this section has any real data
    const hasData = Object.keys(data).some(key => {
      const value = data[key];
      return value && value !== 'N/A' && !key.startsWith('_');
    });

    if (!hasData && !isAddendum) {
      return null; // Don't render empty base policy section
    }

    return (
      <div className={`${styles.section} ${isAddendum ? styles.addendum : ''}`}>
        <div className={`${styles.sectionHeader} ${isAddendum ? styles.addendumHeader : ''}`}>
          <h2 className={styles.sectionTitle}>{title}</h2>
        </div>

        <div className={styles.sectionContent}>
          {isAddendum && (
            <div className={styles.subsection}>
              <h3 className={styles.subsectionTitle}>Addendum Information</h3>
              <div className={styles.grid}>
                {data.treaty_version && (
                  <div>
                    <div className={styles.versionInfo}>
                      <div className={styles.versionLabel}>Treaty Version</div>
                      <div className={styles.versionValue}>{data.treaty_version}</div>
                    </div>
                  </div>
                )}
                {data.effective_date_value && (
                  <div>
                    {renderField("Effective Date", "effective_date", data)}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Retention Section */}
          {(data.retention_percentage_value || data.retention_amount_value) && (
            <div className={styles.subsection}>
              <h3 className={styles.subsectionTitle}>Retention</h3>
              {data.retention_percentage_value && (
                <FieldRenderer
                  label="Retention Percentage"
                  fieldKey="retention_percentage"
                  valueStr={data.retention_percentage_value}
                  citationStr={data.retention_percentage_citation}
                  contextStr={data.retention_percentage_context}
                  filename={data.filename}
                  formatter={formatPercentage}
                  confidence={data.retention_percentage_confidence}
                  isEdited={data.retention_percentage_is_edited}
                  originalValue={data.retention_percentage_original_value}
                  originalConfidence={data.retention_percentage_original_confidence}
                  editCount={data.retention_percentage_edit_count}
                  lastEditedBy={data.retention_percentage_last_edited_by}
                  lastEditedAt={data.retention_percentage_last_edited_at}
                  onOpenCitation={onOpenCitation}
                  onUpdate={onUpdateField}
                />
              )}
              {data.retention_amount_value && (
                <FieldRenderer
                  label="Retention Amount"
                  fieldKey="retention_amount"
                  valueStr={data.retention_amount_value}
                  citationStr={data.retention_amount_citation}
                  contextStr={data.retention_amount_context}
                  filename={data.filename}
                  formatter={formatCurrency}
                  confidence={data.retention_amount_confidence}
                  isEdited={data.retention_amount_is_edited}
                  originalValue={data.retention_amount_original_value}
                  originalConfidence={data.retention_amount_original_confidence}
                  editCount={data.retention_amount_edit_count}
                  lastEditedBy={data.retention_amount_last_edited_by}
                  lastEditedAt={data.retention_amount_last_edited_at}
                  onOpenCitation={onOpenCitation}
                  onUpdate={onUpdateField}
                />
              )}
            </div>
          )}

          {/* Commission Section */}
          {(data.initial_commission_value || data.renewal_commission_value) && (
            <div className={styles.subsection}>
              <h3 className={styles.subsectionTitle}>Commission</h3>
              {data.initial_commission_value && (
                <FieldRenderer
                  label="Initial Commission"
                  fieldKey="initial_commission"
                  valueStr={data.initial_commission_value}
                  citationStr={data.initial_commission_citation}
                  contextStr={data.initial_commission_context}
                  filename={data.filename}
                  formatter={formatPercentage}
                  confidence={data.initial_commission_confidence}
                  isEdited={data.initial_commission_is_edited}
                  originalValue={data.initial_commission_original_value}
                  originalConfidence={data.initial_commission_original_confidence}
                  editCount={data.initial_commission_edit_count}
                  lastEditedBy={data.initial_commission_last_edited_by}
                  lastEditedAt={data.initial_commission_last_edited_at}
                  onOpenCitation={onOpenCitation}
                  onUpdate={onUpdateField}
                />
              )}
              {data.renewal_commission_value && (
                <FieldRenderer
                  label="Renewal Commission"
                  fieldKey="renewal_commission"
                  valueStr={data.renewal_commission_value}
                  citationStr={data.renewal_commission_citation}
                  contextStr={data.renewal_commission_context}
                  filename={data.filename}
                  formatter={formatPercentage}
                  confidence={data.renewal_commission_confidence}
                  isEdited={data.renewal_commission_is_edited}
                  originalValue={data.renewal_commission_original_value}
                  originalConfidence={data.renewal_commission_original_confidence}
                  editCount={data.renewal_commission_edit_count}
                  lastEditedBy={data.renewal_commission_last_edited_by}
                  lastEditedAt={data.renewal_commission_last_edited_at}
                  onOpenCitation={onOpenCitation}
                  onUpdate={onUpdateField}
                />
              )}
            </div>
          )}

        {/* Waiver of Premium Section */}
        {data.waiver_of_premium_value && (
          <div className={styles.subsection}>
            <h3 className={styles.subsectionTitle}>Waiver of Premium</h3>
            <FieldRenderer
              label="Waiver of Premium"
              fieldKey="waiver_of_premium"
              valueStr={data.waiver_of_premium_value}
              citationStr={data.waiver_of_premium_citation}
              contextStr={data.waiver_of_premium_context}
              filename={data.filename}
              confidence={data.waiver_of_premium_confidence}
              isEdited={data.waiver_of_premium_is_edited}
              originalValue={data.waiver_of_premium_original_value}
              originalConfidence={data.waiver_of_premium_original_confidence}
              editCount={data.waiver_of_premium_edit_count}
              lastEditedBy={data.waiver_of_premium_last_edited_by}
              lastEditedAt={data.waiver_of_premium_last_edited_at}
              onOpenCitation={onOpenCitation}
              onUpdate={onUpdateField}
            />
          </div>
        )}

          {(data.uw_authority_extra_mortality_band_value || data.uw_authority_limit_amount_value) && (
            <div className={styles.subsection}>
              <h3 className={styles.subsectionTitle}>Underwriting Authority</h3>
              {data.uw_authority_extra_mortality_band_value && (
                <FieldRenderer
                  label="Extra Mortality Band"
                  fieldKey="uw_authority_extra_mortality_band"
                  valueStr={data.uw_authority_extra_mortality_band_value}
                  citationStr={data.uw_authority_extra_mortality_band_citation}
                  contextStr={data.uw_authority_extra_mortality_band_context}
                  filename={data.filename}
                  formatter={(val) => `${val}%`}
                  confidence={data.uw_authority_extra_mortality_band_confidence}
                  onOpenCitation={onOpenCitation}
                  onUpdate={onUpdateField}
                />
              )}
              {data.uw_authority_limit_amount_value && (
                <FieldRenderer
                  label="UW Limit Amount"
                  fieldKey="uw_authority_limit_amount"
                  valueStr={data.uw_authority_limit_amount_value}
                  citationStr={data.uw_authority_limit_amount_citation}
                  contextStr={data.uw_authority_limit_amount_context}
                  filename={data.filename}
                  formatter={formatCurrency}
                  confidence={data.uw_authority_limit_amount_confidence}
                  onOpenCitation={onOpenCitation}
                  onUpdate={onUpdateField}
                />
              )}
            </div>
          )}

          {data.claims_authority_limit_amount_value && (
            <div className={styles.subsection}>
              <h3 className={styles.subsectionTitle}>Claims Authority</h3>
              <FieldRenderer
                label="Claims Limit Amount"
                fieldKey="claims_authority_limit_amount"
                valueStr={data.claims_authority_limit_amount_value}
                citationStr={data.claims_authority_limit_amount_citation}
                contextStr={data.claims_authority_limit_amount_context}
                filename={data.filename}
                formatter={formatCurrency}
                confidence={data.claims_authority_limit_amount_confidence}
                onOpenCitation={onOpenCitation}
                onUpdate={onUpdateField}
              />
            </div>
          )}

          {data.treaty_limits_amount_value && (
            <div className={styles.subsection}>
              <h3 className={styles.subsectionTitle}>Treaty Limits</h3>
              <FieldRenderer
                label="Treaty Limit Amount"
                fieldKey="treaty_limits_amount"
                valueStr={data.treaty_limits_amount_value}
                citationStr={data.treaty_limits_amount_citation}
                contextStr={data.treaty_limits_amount_context}
                filename={data.filename}
                formatter={formatCurrency}
                confidence={data.treaty_limits_amount_confidence}
                onOpenCitation={onOpenCitation}
                onUpdate={onUpdateField}
              />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={styles.container}>
      {renderBaseInfoSection()}
      {renderPolicySection(treatyData.base_treaty, `${activeTab} Policy`, false)}
      {treatyData.addendums && treatyData.addendums.length > 0 && (
        <div className={styles.addendumsSection}>
          <div className={styles.addendumsHeader}>
            <Plus className="w-5 h-5" style={{ color: '#3B82F6' }} />
            <h2 className={styles.addendumsTitle}>Addendums</h2>
          </div>
          {treatyData.addendums.map((addendum, idx) => (
            <div key={idx}>
              {renderPolicySection(addendum, addendum.addendum_name || `Addendum ${idx + 1}`, true)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TreatySection;