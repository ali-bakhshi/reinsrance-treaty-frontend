// src/utils/exporters.js
// Fixed: Added proper authentication headers to all API calls

import * as XLSX from 'xlsx-js-style';
import { API_CONFIG } from '../config/config';

// Define all field columns (50 columns total)
const FIELD_COLUMNS = [
  'filename',
  'treaty_version',
  'treaty_number_value',
  'treaty_number_citation',
  'base_addendum_value',
  'base_addendum_citation',
  'reinsurer_value',
  'reinsurer_citation',
  'effective_date_value',
  'effective_date_citation',
  'scope_of_business_covered_value',
  'scope_of_business_covered_citation',
  'retention_percentage_value',
  'retention_percentage_citation',
  'retention_percentage_context',
  'retention_amount_value',
  'retention_amount_citation',
  'retention_amount_context',
  'payment_frequency_value',
  'payment_frequency_citation',
  'payment_frequency_context',
  'initial_commission_value',
  'initial_commission_citation',
  'initial_commission_context',
  'renewal_commission_value',
  'renewal_commission_citation',
  'renewal_commission_context',
  'waiver_of_premium_value',
  'waiver_of_premium_citation',
  'waiver_of_premium_context',
  'waiver_of_premium_confidence',
  'uw_authority_extra_mortality_band_value',
  'uw_authority_extra_mortality_band_citation',
  'uw_authority_extra_mortality_band_context',
  'uw_authority_limit_amount_value',
  'uw_authority_limit_amount_citation',
  'uw_authority_limit_amount_context',
  'uw_authority_limit_other_value',
  'uw_authority_limit_other_citation',
  'uw_authority_limit_other_context',
  'claims_authority_limit_amount_value',
  'claims_authority_limit_amount_citation',
  'claims_authority_limit_amount_context',
  'claims_authority_limit_percentage_value',
  'claims_authority_limit_percentage_citation',
  'claims_authority_limit_percentage_context',
  'claims_authority_limit_other_value',
  'claims_authority_limit_other_citation',
  'claims_authority_limit_other_context',
  'treaty_limits_amount_value',
  'treaty_limits_amount_citation',
  'treaty_limits_amount_context',
  'treaty_limits_other_value',
  'treaty_limits_other_citation',
  'treaty_limits_other_context'
];

/**
 * Get authentication headers
 */
const getAuthHeaders = () => {
  const token = localStorage.getItem('access_token');
  const headers = {
    'Content-Type': 'application/json'
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

/**
 * Main export function
 */
export const exportData = async (format, treatyData, activeTab, selectedTreaty) => {
  try {
    const allCategoriesData = await fetchAllCategoriesData(selectedTreaty);

    // Also fetch latest values data for all categories
    const latestValuesData = await fetchAllLatestValues(selectedTreaty);

    if (format === 'json') {
      exportJSON(allCategoriesData, selectedTreaty, latestValuesData);
    } else if (format === 'csv') {
      exportCSV(allCategoriesData, selectedTreaty, latestValuesData);
    } else if (format === 'xlsx') {
      exportXLSX(allCategoriesData, selectedTreaty, latestValuesData);
    }
  } catch (error) {
    console.error('Export failed:', error);
    alert(`Export failed: ${error.message}`);
  }
};

/**
 * Fetch data for all categories (Death, TPD, Trauma, IP, BEX)
 * FIXED: Added authentication headers
 */
const fetchAllCategoriesData = async (treatyNumber) => {
  const categories = ['Death', 'TPD', 'Trauma', 'IP', 'BEX'];

  const allData = {
    treaty_number: treatyNumber,
    exported_at: new Date().toISOString(),
    categories: {}
  };

  for (const category of categories) {
    try {
      const treatyNum = treatyNumber.replace('TTY-', '').replace('tty-', '');
      const url = `${API_CONFIG.baseUrl}/treaties/${treatyNum}?category=${category}`;

      console.log(`Fetching ${category} data from:`, url);

      // FIXED: Add authentication headers
      const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders()
      });

      if (response.ok) {
        const data = await response.json();
        allData.categories[category] = data;
        console.log(`Successfully fetched ${category} data`);
      } else {
        console.warn(`Failed to fetch ${category}: ${response.status} ${response.statusText}`);
        allData.categories[category] = null;
      }
    } catch (error) {
      console.error(`Error fetching ${category}:`, error);
      allData.categories[category] = null;
    }
  }

  return allData;
};

/**
 * Fetch latest values for all categories
 */
const fetchAllLatestValues = async (treatyNumber) => {
  const categories = ['Death', 'TPD', 'Trauma', 'IP', 'BEX'];
  const latestValues = {};

  for (const category of categories) {
    try {
      const treatyNum = treatyNumber.replace('TTY-', '').replace('tty-', '');
      const url = `${API_CONFIG.baseUrl}/treaties/${treatyNum}/latest-values?category=${category}`;

      console.log(`Fetching latest values for ${category} from:`, url);

      const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders()
      });

      if (response.ok) {
        const data = await response.json();
        latestValues[category] = data.latest_values;

        // Debug: Log the structure to see what we're getting
        console.log(`Latest values structure for ${category}:`, data.latest_values);

        // Check if context exists in any field
        const sampleField = Object.keys(data.latest_values)[0];
        if (sampleField) {
          console.log(`Sample field data for ${category}.${sampleField}:`, data.latest_values[sampleField]);
        }

        console.log(`Successfully fetched latest values for ${category}`);
      } else {
        console.warn(`Failed to fetch latest values for ${category}: ${response.status}`);
        latestValues[category] = null;
      }
    } catch (error) {
      console.error(`Error fetching latest values for ${category}:`, error);
      latestValues[category] = null;
    }
  }

  return latestValues;
};

/**
 * Export as JSON - All categories in one file
 */
const exportJSON = (allData, treatyNumber, latestValuesData) => {
  const exportData = {
    ...allData,
    latest_values: latestValuesData
  };

  const blob = new Blob([JSON.stringify(exportData, null, 2)], {
    type: 'application/json'
  });
  const filename = `treaty_${treatyNumber}_all_categories_${getTimestamp()}.json`;
  downloadFile(blob, filename);
};

/**
 * Export as CSV - Single file with category column
 */
const exportCSV = (allData, treatyNumber, latestValuesData) => {
  const csvColumns = ['category', ...FIELD_COLUMNS];
  const rows = [csvColumns];

  // Add data from all categories
  Object.keys(allData.categories).forEach(category => {
    const categoryData = allData.categories[category];
    if (!categoryData) {
      console.warn(`No data for ${category}, skipping...`);
      return;
    }

    // Add base treaty
    if (categoryData.base_treaty) {
      const row = extractDocumentRow(categoryData.base_treaty, FIELD_COLUMNS);
      rows.push([category, ...row]);
    }

    // Add addendums
    if (categoryData.addendums && categoryData.addendums.length > 0) {
      categoryData.addendums.forEach(addendum => {
        const row = extractDocumentRow(addendum, FIELD_COLUMNS);
        rows.push([category, ...row]);
      });
    }
  });

  // Check if we have any data rows
  if (rows.length <= 1) {
    alert('No data available to export. Please ensure the treaty has data.');
    return;
  }

  // Convert to CSV string
  const csv = rows.map(row =>
    row.map(cell => {
      const cellStr = String(cell || '');
      if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
        return `"${cellStr.replace(/"/g, '""')}"`;
      }
      return cellStr;
    }).join(',')
  ).join('\n');

  // Add separator and latest values section
  let fullCsv = csv;

  if (latestValuesData && Object.keys(latestValuesData).length > 0) {
    fullCsv += '\n\n\n';
    fullCsv += 'LATEST VALUES ACROSS ALL DOCUMENTS\n';
    fullCsv += 'Category,Field,Value,Citation,Confidence,Source\n';

    Object.keys(latestValuesData).forEach(category => {
      const categoryLatest = latestValuesData[category];
      if (!categoryLatest) return;

      const fields = [
        'treaty_number', 'base_addendum', 'reinsurer', 'effective_date',
        'scope_of_business_covered', 'retention_percentage', 'retention_amount',
        'payment_frequency', 'initial_commission', 'renewal_commission',
        'uw_authority_extra_mortality_band', 'uw_authority_limit_amount',
        'claims_authority_limit_amount', 'treaty_limits_amount'
      ];

      fields.forEach(fieldKey => {
        const fieldData = categoryLatest[fieldKey];
        if (fieldData && fieldData.value) {
          const value = fieldData.value || '';
          const citation = fieldData.citation || '';
          const confidence = fieldData.confidence_combined || '';
          const source = fieldData.source || '';

          fullCsv += `"${category}","${fieldKey}","${value}","${citation}","${confidence}","${source}"\n`;
        }
      });
    });
  }

  const blob = new Blob([fullCsv], { type: 'text/csv;charset=utf-8;' });
  const filename = `treaty_${treatyNumber}_all_categories_${getTimestamp()}.csv`;
  downloadFile(blob, filename);
};

/**
 * Export as XLSX - Multiple sheets with color formatting
 */
const exportXLSX = (allData, treatyNumber, latestValuesData) => {
  const workbook = XLSX.utils.book_new();
  let hasData = false;

  // Add a sheet for each category
  Object.keys(allData.categories).forEach(category => {
    const categoryData = allData.categories[category];
    if (!categoryData) {
      console.warn(`No data for ${category}, skipping sheet...`);
      return;
    }

    const worksheet = createWorksheet(categoryData, FIELD_COLUMNS);

    // Check if worksheet has data (more than just headers)
    const range = XLSX.utils.decode_range(worksheet['!ref']);
    if (range.e.r > 0) { // More than just header row
      applyColorFormatting(worksheet, FIELD_COLUMNS);
      const sheetName = category.substring(0, 31);
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      hasData = true;
      console.log(`Added sheet for ${category}`);
    } else {
      console.warn(`No data rows for ${category}, skipping sheet...`);
    }
  });

  // Add Combined Latest Values sheet (all policies in one sheet)
  if (latestValuesData && Object.keys(latestValuesData).length > 0) {
    const combinedLatestWorksheet = createCombinedLatestValuesWorksheet(latestValuesData);
    if (combinedLatestWorksheet) {
      XLSX.utils.book_append_sheet(workbook, combinedLatestWorksheet, 'Latest Values');
      hasData = true;
      console.log('Added combined latest values sheet');
    }
  }

  if (!hasData) {
    alert('No data available to export. Please ensure the treaty has data.');
    return;
  }

  const filename = `treaty_${treatyNumber}_all_categories_${getTimestamp()}.xlsx`;
  XLSX.writeFile(workbook, filename);
};

/**
 * Create worksheet from category data
 */
const createWorksheet = (categoryData, fieldColumns) => {
  const data = [fieldColumns];

  // Add base treaty
  if (categoryData.base_treaty) {
    const baseRow = extractDocumentRow(categoryData.base_treaty, fieldColumns);
    data.push(baseRow);
  }

  // Add addendums
  if (categoryData.addendums && categoryData.addendums.length > 0) {
    categoryData.addendums.forEach(addendum => {
      const addendumRow = extractDocumentRow(addendum, fieldColumns);
      data.push(addendumRow);
    });
  }

  return XLSX.utils.aoa_to_sheet(data);
};

/**
 * Create Latest Values worksheet for a category
 */
const createLatestValuesWorksheet = (latestValuesData, category) => {
  // Include 'Context' in headers
  const headers = ['Field', 'Value', 'Citation', 'Context', 'Source'];
  const data = [headers];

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
    { key: 'treaty_limits_amount', label: 'Treaty Limits' }
  ];

  fields.forEach(field => {
    const fieldData = latestValuesData[field.key];
    if (fieldData && fieldData.value) {
      // ✅ Get context from backend
      const contextValue = fieldData.context || '';

      // Handle multi-value fields (pipe-separated)
      const values = String(fieldData.value || '').split('|');
      const citations = String(fieldData.citation || '').split('|');
      const contexts = contextValue ? String(contextValue).split('|') : [];
      const sources = String(fieldData.source || '').split('|');

      if (values.length > 1) {
        // Multi-value field - add each as separate row
        values.forEach((val, idx) => {
          data.push([
            idx === 0 ? field.label : '', // Only show field label for first value
            val.trim() || '',
            citations[idx] ? citations[idx].trim() : '',
            contexts[idx] ? contexts[idx].trim() : '', // ✅ CONTEXT
            sources[idx] ? sources[idx].trim() : fieldData.source || ''
          ]);
        });
      } else {
        // Single value field
        data.push([
          field.label,
          fieldData.value || '',
          fieldData.citation || '',
          contextValue, // ✅ CONTEXT
          fieldData.source || ''
        ]);
      }
    }
  });

  if (data.length <= 1) {
    return null; // No data rows
  }

  const worksheet = XLSX.utils.aoa_to_sheet(data);

  // Apply styling for Latest Values sheet
  applyLatestValuesFormatting(worksheet);

  return worksheet;
};

/**
 * Create Combined Latest Values worksheet (all policies in one sheet)
 */
const createCombinedLatestValuesWorksheet = (latestValuesData) => {
  // Include 'Context' in headers now!
  const headers = ['Policy', 'Field', 'Value', 'Citation', 'Context', 'Source'];
  const data = [headers];

  // Define policy colors for differentiation
  const policyColors = {
    'Death': 'FFE5E5',      // Light Red
    'TPD': 'E5F5FF',        // Light Blue
    'Trauma': 'FFF5E5',     // Light Orange
    'IP': 'E5FFE5',         // Light Green
    'BEX': 'F5E5FF'         // Light Purple
  };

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
    { key: 'treaty_limits_amount', label: 'Treaty Limits' }
  ];

  // Store row-to-policy mapping for coloring
  const rowPolicyMap = [];

  // Process each policy (Death, TPD, Trauma, IP, BEX)
  const policies = ['Death', 'TPD', 'Trauma', 'IP', 'BEX'];
  policies.forEach(policy => {
    const policyData = latestValuesData[policy];
    if (!policyData) return;

    fields.forEach(field => {
      const fieldData = policyData[field.key];
      if (fieldData && fieldData.value) {
        console.log(`Processing ${policy}.${field.key}:`, fieldData);

        // ✅ Extract context from the fieldData object
        let contextValue = fieldData.context || '';

        // Handle multi-value fields (pipe-separated)
        const values = String(fieldData.value || '').split('|');
        const citations = String(fieldData.citation || '').split('|');
        const contexts = contextValue ? String(contextValue).split('|') : [];
        const sources = String(fieldData.source || '').split('|');

        if (values.length > 1) {
          // Multi-value field - add each as separate row
          values.forEach((val, idx) => {
            const rowContext = contexts[idx] ? contexts[idx].trim() : '';
            console.log(`  Multi-value row ${idx}: context = "${rowContext}"`);

            data.push([
              idx === 0 ? policy : '', // Only show policy name for first value
              idx === 0 ? field.label : '', // Only show field label for first value
              val.trim() || '',
              citations[idx] ? citations[idx].trim() : '',
              rowContext, // ✅ CONTEXT INCLUDED
              sources[idx] ? sources[idx].trim() : fieldData.source || ''
            ]);
            rowPolicyMap.push(policy);
          });
        } else {
          // Single value field
          console.log(`  Single value: context = "${contextValue}"`);

          data.push([
            policy,
            field.label,
            fieldData.value || '',
            fieldData.citation || '',
            contextValue, // ✅ CONTEXT INCLUDED
            fieldData.source || ''
          ]);
          rowPolicyMap.push(policy);
        }
      }
    });
  });

  if (data.length <= 1) {
    return null; // No data rows
  }

  const worksheet = XLSX.utils.aoa_to_sheet(data);

  // Apply styling with policy-specific colors
  applyCombinedLatestValuesFormatting(worksheet, rowPolicyMap, policyColors);

  return worksheet;
};

/**
 * Apply color formatting using xlsx-js-style
 */
const applyColorFormatting = (worksheet, fieldColumns) => {
  const range = XLSX.utils.decode_range(worksheet['!ref']);

  for (let R = range.s.r; R <= range.e.r; R++) {
    for (let C = range.s.c; C <= range.e.c; C++) {
      const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = worksheet[cellAddress];

      if (!cell) continue;

      if (R === 0) {
        // Header row - Dark Blue with White Text
        cell.s = {
          fill: { fgColor: { rgb: "366092" } },
          font: { bold: true, color: { rgb: "FFFFFF" } },
          alignment: { horizontal: "center", vertical: "center" }
        };
      } else {
        // Data rows - Color by column type
        const columnName = fieldColumns[C];
        let fillColor;

        if (columnName.endsWith('_citation')) {
          fillColor = "C9BBCF"; // Light Purple
        } else if (columnName.endsWith('_context')) {
          fillColor = "FEC8D8"; // Light Pink
        } else {
          fillColor = "B7D3DF"; // Light Blue
        }

        cell.s = { fill: { fgColor: { rgb: fillColor } } };
      }
    }
  }

  // Set column widths
  worksheet['!cols'] = fieldColumns.map(col => {
    if (col === 'filename') return { wch: 80 };
    if (col.includes('scope_of_business')) return { wch: 100 };
    if (col.endsWith('_context')) return { wch: 60 };
    if (col.endsWith('_value')) return { wch: 40 };
    if (col.endsWith('_citation')) return { wch: 15 };
    return { wch: 20 };
  });
};

/**
 * Apply formatting for Latest Values worksheet
 */
const applyLatestValuesFormatting = (worksheet) => {
  const range = XLSX.utils.decode_range(worksheet['!ref']);

  for (let R = range.s.r; R <= range.e.r; R++) {
    for (let C = range.s.c; C <= range.e.c; C++) {
      const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = worksheet[cellAddress];

      if (!cell) continue;

      if (R === 0) {
        // Header row - Amber/Gold theme (matches Latest Values UI)
        cell.s = {
          fill: { fgColor: { rgb: "F59E0B" } },
          font: { bold: true, color: { rgb: "FFFFFF" } },
          alignment: { horizontal: "center", vertical: "center" }
        };
      } else {
        // Data rows - Light amber background
        let fillColor = "FFFBEB"; // Very light amber (matches UI background)

        // Alternate row colors for better readability
        if (R % 2 === 0) {
          fillColor = "FEF3C7"; // Slightly darker amber
        }

        cell.s = {
          fill: { fgColor: { rgb: fillColor } },
          alignment: { vertical: "top", wrapText: true }
        };
      }
    }
  }

  // Set column widths for Latest Values (5 columns now)
  worksheet['!cols'] = [
    { wch: 30 },  // Field
    { wch: 50 },  // Value
    { wch: 15 },  // Citation
    { wch: 40 },  // Context ✅ ADDED BACK
    { wch: 60 }   // Source
  ];
};

// Export the functions so they can be used in your exporters.js
export {
  createCombinedLatestValuesWorksheet,
  applyCombinedLatestValuesFormatting,
  createLatestValuesWorksheet,
  applyLatestValuesFormatting
};

/**
 * Apply formatting for Combined Latest Values worksheet with policy-specific colors
 */
const applyCombinedLatestValuesFormatting = (worksheet, rowPolicyMap, policyColors) => {
  const range = XLSX.utils.decode_range(worksheet['!ref']);

  for (let R = range.s.r; R <= range.e.r; R++) {
    for (let C = range.s.c; C <= range.e.c; C++) {
      const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = worksheet[cellAddress];

      if (!cell) continue;

      if (R === 0) {
        // Header row - Dark Blue/Gold theme
        cell.s = {
          fill: { fgColor: { rgb: "366092" } },
          font: { bold: true, color: { rgb: "FFFFFF" }, size: 11 },
          alignment: { horizontal: "center", vertical: "center" },
          border: {
            top: { style: "thin", color: { rgb: "000000" } },
            bottom: { style: "thin", color: { rgb: "000000" } },
            left: { style: "thin", color: { rgb: "000000" } },
            right: { style: "thin", color: { rgb: "000000" } }
          }
        };
      } else {
        // Data rows - Color by policy
        const policy = rowPolicyMap[R - 1]; // -1 because header is row 0
        const fillColor = policyColors[policy] || "FFFFFF";

        cell.s = {
          fill: { fgColor: { rgb: fillColor } },
          alignment: { vertical: "top", wrapText: true },
          border: {
            top: { style: "thin", color: { rgb: "E0E0E0" } },
            bottom: { style: "thin", color: { rgb: "E0E0E0" } },
            left: { style: "thin", color: { rgb: "E0E0E0" } },
            right: { style: "thin", color: { rgb: "E0E0E0" } }
          }
        };

        // Make policy and field columns bold
        if (C === 0 || C === 1) {
          cell.s.font = { bold: true };
        }
      }
    }
  }

  // Set column widths for Combined Latest Values (6 columns now)
  worksheet['!cols'] = [
    { wch: 15 },  // Policy
    { wch: 30 },  // Field
    { wch: 50 },  // Value
    { wch: 15 },  // Citation
    { wch: 40 },  // Context ✅ ADDED BACK
    { wch: 60 }   // Source
  ];
};

/**
 * Extract document row values
 */
const extractDocumentRow = (document, fieldColumns) => {
  return fieldColumns.map(columnName => {
    const value = document[columnName];
    return (value === null || value === undefined) ? '' : String(value);
  });
};

/**
 * Get timestamp for filename
 */
const getTimestamp = () => {
  const now = new Date();
  return now.toISOString().split('T')[0];
};

/**
 * Trigger file download
 */
const downloadFile = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};