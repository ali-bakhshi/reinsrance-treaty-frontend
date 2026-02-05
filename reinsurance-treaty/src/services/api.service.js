// Fixed api.service.js - properly sends auth token
import { API_CONFIG } from '../config/config';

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

const handleAuthError = (response) => {
  if (response.status === 401) {
    // Token expired or invalid - clear storage and reload
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_name');
    window.location.reload();
    throw new Error('Session expired. Please log in again.');
  }
  // Don't auto-reload on 403 - just throw error
  if (response.status === 403) {
    throw new Error('Access forbidden. Please log in.');
  }
};

export const apiService = {
  /** Update a field in the treaty */
  async updateTreatyField(
    ttyNumber,
    fieldName,
    value,
    category = 'Death',
    documentType = 'base',
    userEmail = null
  ) {
    try {
      const treatyNum = ttyNumber.replace('TTY-', '').replace('tty-', '');

      const url = new URL(`${API_CONFIG.baseUrl}/treaties/${treatyNum}/fields/${fieldName}`);
      url.searchParams.append('category', category);
      url.searchParams.append('document_type', documentType);

      if (userEmail) {
        url.searchParams.append('user_email', userEmail);
      }

      console.log('API Service - Update request:', {
        url: url.toString(),
        fieldName,
        value,
        category,
        documentType,
        userEmail
      });

      const response = await fetch(url.toString(), {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ value: value }),
        signal: AbortSignal.timeout(API_CONFIG.timeout)
      });

      handleAuthError(response);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Update failed:', errorText);
        throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`);
      }

      const data = await response.json();
      console.log('API Service - Update response:', data);
      return data;
    } catch (error) {
      console.error('Error updating treaty field:', error);
      throw error;
    }
  },

  /** Fetch list of treaties from backend */
  async fetchTreatyList(searchTerm = '') {
    try {
      const url = new URL(`${API_CONFIG.baseUrl}/treaties`);
      if (searchTerm) {
        url.searchParams.append('search', searchTerm);
      }

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: getAuthHeaders(),
        signal: AbortSignal.timeout(API_CONFIG.timeout)
      });

      handleAuthError(response);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching treaty list:', error);
      throw error;
    }
  },

  /** Fetch treaty details by treaty number and category */
  async fetchTreatyData(ttyNumber, category = 'Death') {
    try {
      const treatyNum = ttyNumber.replace('TTY-', '').replace('tty-', '');
      const url = new URL(`${API_CONFIG.baseUrl}/treaties/${treatyNum}`);
      url.searchParams.append('category', category);

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: getAuthHeaders(),
        signal: AbortSignal.timeout(API_CONFIG.timeout)
      });

      handleAuthError(response);

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`Treaty ${ttyNumber} not found`);
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching treaty data:', error);
      throw error;
    }
  },

  /** Get available categories for a treaty */
  async fetchAvailableCategories(ttyNumber) {
    try {
      const treatyNum = ttyNumber.replace('TTY-', '').replace('tty-', '');
      const url = `${API_CONFIG.baseUrl}/treaties/${treatyNum}/categories`;

      const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(),
        signal: AbortSignal.timeout(API_CONFIG.timeout)
      });

      handleAuthError(response);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.available_categories || [];
    } catch (error) {
      console.error('Error fetching available categories:', error);
      return ['Death', 'TPD', 'Trauma', 'IP', 'BEX'];
    }
  },

  /** Get secure URL for a PDF document */
  async fetchDocumentUrl(ttyNumber, filename) {
    try {
      const treatyNum = ttyNumber.replace('TTY-', '').replace('tty-', '');
      const encodedFilename = encodeURIComponent(filename);
      const url = `${API_CONFIG.baseUrl}/treaties/${treatyNum}/documents/${encodedFilename}/url`;

      const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(),
        signal: AbortSignal.timeout(API_CONFIG.timeout)
      });

      handleAuthError(response);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching document URL:', error);
      throw error;
    }
  }
};