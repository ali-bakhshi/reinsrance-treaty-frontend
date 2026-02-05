// src/components/TreatySelector/TreatySelector.jsx
// Fixed to maintain sorted order when filtering

import React from 'react';
import { X, Search } from 'lucide-react';
import { formatTreatyNumber, extractTreatyName } from '../../utils/treatyNameExtractor';
import styles from './TreatySelector.module.css';

const TreatySelector = ({
  treatyList,
  selectedTreaty,
  searchTerm,
  onSearchChange,
  onSelect,
  onClose
}) => {

  // Extract numeric value from treaty number for sorting
  const extractTreatyNumber = (treatyNumber) => {
    if (!treatyNumber) return 999999;
    const numStr = String(treatyNumber).toUpperCase().replace('TTY-', '').trim();
    const num = parseInt(numStr, 10);
    return isNaN(num) ? 999999 : num;
  };

  // Filter and sort the list
  const filteredList = treatyList
    .filter(treaty => {
      if (!treaty) return false;

      const treatyNumber = treaty.treaty_number || treaty.tty_number || '';
      const treatyName = treaty.treaty_name || '';

      if (!searchTerm) return true;

      const searchLower = searchTerm.toLowerCase();
      const numberMatch = treatyNumber.toLowerCase().includes(searchLower);
      const nameMatch = treatyName.toLowerCase().includes(searchLower);

      return numberMatch || nameMatch;
    })
    .sort((a, b) => {
      // Sort by numeric treaty number (ascending)
      const numA = extractTreatyNumber(a.treaty_number);
      const numB = extractTreatyNumber(b.treaty_number);
      return numA - numB;
    });

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div className={styles.title}>Select Treaty</div>
          <button onClick={onClose} className={styles.closeButton}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className={styles.searchContainer}>
          <div className={styles.searchBox}>
            <Search className="w-4 h-4" style={{ color: '#6B7280' }} />
            <input
              type="text"
              value={searchTerm || ''}
              onChange={e => onSearchChange(e.target.value)}
              placeholder="Filter by treaty number or name..."
              className={styles.searchInput}
              autoFocus
            />
          </div>
          <div style={{
            fontSize: '12px',
            color: '#6B7280',
            marginTop: '8px',
            paddingLeft: '4px'
          }}>
            Showing {filteredList.length} of {treatyList.length} treaties
            {filteredList.length !== treatyList.length && (
              <span style={{ color: '#F59E0B', fontWeight: 600 }}>
                {' '}({treatyList.length - filteredList.length} hidden by filter)
              </span>
            )}
          </div>
        </div>

        <div className={styles.listContainer}>
          {filteredList.length === 0 ? (
            <div className={styles.emptyState}>
              {treatyList.length === 0
                ? 'No treaties available.'
                : 'No treaties match your search.'}
            </div>
          ) : (
            filteredList.map(treaty => {
              const treatyNumber = treaty.treaty_number || treaty.tty_number || 'Unknown';
              const formattedNumber = formatTreatyNumber(treatyNumber);

              // Extract treaty name from filename if available
              const filename = treaty.filename || '';
              const extractedName = filename ? extractTreatyName(filename) : null;
              const displayName = extractedName || treaty.treaty_name || 'Unnamed Treaty';

              return (
                <button
                  key={treatyNumber}
                  onClick={() => onSelect(treatyNumber)}
                  className={`${styles.treatyItem} ${selectedTreaty === treatyNumber ? styles.selected : ''}`}
                >
                  <div className={styles.treatyNumber}>{formattedNumber}</div>
                  <div className={styles.treatyName}>{displayName}</div>
                  {treaty.reinsurer && (
                    <div className={styles.treatyReinsurer}>
                      {treaty.reinsurer}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default TreatySelector;