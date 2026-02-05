// src/hooks/useTreatyList.js
// Fixed to maintain sorted order on the frontend

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { treatyService } from '../services/treaty.service';

/**
 * Extract numeric value from treaty number for sorting
 * Examples: "TTY-431" -> 431, "TTY-121" -> 121
 */
const extractTreatyNumber = (treatyNumber) => {
  if (!treatyNumber) return 999999;

  // Remove TTY- prefix and extract number
  const numStr = String(treatyNumber).toUpperCase().replace('TTY-', '').trim();
  const num = parseInt(numStr, 10);

  return isNaN(num) ? 999999 : num;
};

/**
 * Sort treaties by numeric treaty number in ascending order
 */
const sortTreaties = (treaties) => {
  return [...treaties].sort((a, b) => {
    const numA = extractTreatyNumber(a.treaty_number);
    const numB = extractTreatyNumber(b.treaty_number);
    return numA - numB;
  });
};

/**
 * Custom hook to fetch and manage treaty list
 * @returns {object} { treatyList, selectedTreaty, setSelectedTreaty, loading, error, refreshList }
 */
export const useTreatyList = () => {
  const { user } = useAuth();
  const [treatyList, setTreatyList] = useState([]);
  const [selectedTreaty, setSelectedTreaty] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /** Fetch treaty list */
  const fetchTreatyList = useCallback(async (searchTerm = '') => {
    // Don't fetch if user is not logged in
    if (!user) {
      console.log('User not authenticated, skipping treaty list fetch');
      setTreatyList([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const list = await treatyService.getTreatyList(searchTerm);

      console.log('Raw treaty list from API:', list);

      // Validate and normalize the list
      const normalizedList = (list || []).map((treaty, index) => {
  const treatyNumber = treaty.treaty_number || treaty.tty_number;

  if (!treatyNumber) {
    console.error(`❌ Treaty at index ${index} missing treaty_number:`, treaty);
    // Skip this treaty instead of creating UNKNOWN
    return null;
  }

  return {
    treaty_number: treatyNumber,
    tty_number: treatyNumber,
    treaty_name: treaty.treaty_name || `Treaty ${treatyNumber}`,
    reinsurer: treaty.reinsurer || null,
    effective_date: treaty.effective_date || null,
    versions_count: treaty.versions_count || 0,
    filename: treaty.filename || ''
  };
}).filter(Boolean); // Remove null entries

      // SORT the list by numeric treaty number (ascending)
      const sortedList = sortTreaties(normalizedList);

      console.log('Sorted treaty list:', sortedList);
      console.log('First 5 treaties:', sortedList.slice(0, 5).map(t => t.treaty_number));

      setTreatyList(sortedList);

      // Auto-select first treaty if none selected and list is not empty
      if (sortedList.length > 0 && !selectedTreaty) {
        const firstTreaty = sortedList[0].treaty_number;
        console.log('Auto-selecting first treaty:', firstTreaty);
        setSelectedTreaty(firstTreaty);
      }
    } catch (err) {
      console.error('Error fetching treaty list:', err);
      setError(err.message || 'Failed to fetch treaty list');
      setTreatyList([]);
    } finally {
      setLoading(false);
    }
  }, [user, selectedTreaty]);

  /** Fetch list only when user is authenticated */
  useEffect(() => {
    if (user) {
      fetchTreatyList();
    } else {
      // Clear data when user logs out
      setTreatyList([]);
      setSelectedTreaty('');
    }
  }, [user, fetchTreatyList]);

  return { 
    treatyList, 
    selectedTreaty, 
    setSelectedTreaty, 
    loading, 
    error,
    refreshList: fetchTreatyList 
  };
};