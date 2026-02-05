// src/hooks/useTreatyData.js
// Fixed to properly pass user email and only fetch when authenticated

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { treatyService } from '../services/treaty.service';

/**
 * Custom hook to fetch and manage treaty data
 * @param {string} selectedTreaty - Selected treaty number
 * @param {string} activeTab - Current category/tab
 * @returns {object} { treatyData, loading, error, updateField }
 */
export const useTreatyData = (selectedTreaty, activeTab) => {
  const { user } = useAuth(); // Get user from auth context
  const [treatyData, setTreatyData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /** Fetch treaty data */
  const fetchTreatyData = useCallback(async (ttyNumber, category) => {
    // Don't fetch if user is not logged in or no treaty selected
    if (!user || !ttyNumber) {
      console.log('User not authenticated or no treaty selected, skipping fetch');
      setTreatyData(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await treatyService.getTreatyData(ttyNumber, category);
      console.log('Fetched treaty data:', data);
      setTreatyData(data);
    } catch (err) {
      console.error('Error fetching treaty data:', err);
      setError(err.message || 'Failed to fetch treaty data');
      setTreatyData(null);
    } finally {
      setLoading(false);
    }
  }, [user]); // Add user to dependencies

  /** Update a specific field and refresh data */
  const updateField = useCallback(async (fieldKey, newValue) => {
    if (!selectedTreaty || !activeTab || !user) {
      console.error('Cannot update: missing selectedTreaty, activeTab, or user');
      return;
    }

    try {
      // Get user email from auth context
      const userEmail = user.email || "unknown@company.com";

      console.log('Updating field:', {
        treaty: selectedTreaty,
        field: fieldKey,
        value: newValue,
        category: activeTab,
        user: userEmail
      });

      // Call backend API to update the field
      const result = await treatyService.updateField(
        selectedTreaty,
        fieldKey,
        newValue,
        activeTab,
        'base', // Default to base document
        userEmail
      );

      console.log('Update result:', result);

      // Refetch the data to ensure UI is in sync with backend
      await fetchTreatyData(selectedTreaty, activeTab);

      console.log('Data refreshed after update');

    } catch (err) {
      console.error('Error updating field:', err);
      setError(err.message || 'Failed to update field');
      // Revert by refetching original data
      await fetchTreatyData(selectedTreaty, activeTab);
    }
  }, [selectedTreaty, activeTab, user, fetchTreatyData]);

  /** Fetch data when selectedTreaty, activeTab, or user changes */
  useEffect(() => {
    if (selectedTreaty && user) {
      fetchTreatyData(selectedTreaty, activeTab);
    } else {
      setTreatyData(null);
    }
  }, [selectedTreaty, activeTab, user, fetchTreatyData]); // Include fetchTreatyData

  return { treatyData, loading, error, updateField };
};