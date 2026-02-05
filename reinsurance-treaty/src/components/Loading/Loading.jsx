
import React from 'react';
import styles from './Loading.module.css';

const Loading = ({ message = 'Loading...' }) => {
  return (
    <div className={styles.container} role="status" aria-live="polite">
      <div className={styles.content}>
        <div className={styles.spinner} aria-hidden="true" />
        <p className={styles.message}>{message}</p>
      </div>
    </div>
  );
};

export default Loading;
