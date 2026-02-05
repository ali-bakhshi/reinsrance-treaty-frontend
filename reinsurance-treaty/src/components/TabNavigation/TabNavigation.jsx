// src/components/TabNavigation/TabNavigation.jsx
import React from 'react';
import { Sparkles } from 'lucide-react';
import styles from './TabNavigation.module.css';

const TabNavigation = ({ tabs, activeTab, onTabChange, loading, showLatestValues }) => {
  return (
    <div className={styles.container}>
      <div className={styles.tabList}>
        {/* Regular benefit tabs */}
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => onTabChange(tab)}
            disabled={loading}
            className={`${styles.tab} ${activeTab === tab && !showLatestValues ? styles.active : ''}`}
          >
            {tab}
          </button>
        ))}
        
        {/* Latest Values tab */}
        <button
          onClick={() => onTabChange('LatestValues')}
          disabled={loading}
          className={`${styles.tab} ${styles.latestValuesTab} ${showLatestValues ? styles.active : ''}`}
        >
          <Sparkles className="w-4 h-4" />
          Latest Values
        </button>
      </div>
    </div>
  );
};

export default TabNavigation;