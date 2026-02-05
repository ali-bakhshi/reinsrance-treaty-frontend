// src/services/treaty.service.js
// Fixed to properly pass all parameters

import { apiService } from './api.service';

export const treatyService = {
  /** Get list of treaties */
  async getTreatyList(searchTerm = '') {
    try {
      return await apiService.fetchTreatyList(searchTerm);
    } catch (error) {
      console.error('Error fetching treaty list:', error);
      throw new Error('Failed to fetch treaty list. Please try again later.');
    }
  },

  /** Get treaty data by treaty number and category */
  async getTreatyData(ttyNumber, category) {
    try {
      return await apiService.fetchTreatyData(ttyNumber, category);
    } catch (error) {
      console.error('Error fetching treaty data:', error);
      throw new Error('Failed to fetch treaty data. Please try again later.');
    }
  },

  /** Update a field in the treaty */
  async updateField(
    ttyNumber,
    fieldName,
    value,
    category,
    documentType = 'base',
    userEmail = null
  ) {
    try {
      console.log('treatyService.updateField called with:', {
        ttyNumber,
        fieldName,
        value,
        category,
        documentType,
        userEmail
      });

      const result = await apiService.updateTreatyField(
        ttyNumber,
        fieldName,
        value,
        category,
        documentType,
        userEmail || 'unknown@company.com'
      );

      console.log('treatyService.updateField result:', result);
      return result;
    } catch (error) {
      console.error('Error updating treaty field:', error);
      throw new Error('Failed to update treaty field. Please try again later.');
    }
  },

  /** Get available categories for a treaty */
  async getAvailableCategories(ttyNumber) {
    try {
      return await apiService.fetchAvailableCategories(ttyNumber);
    } catch (error) {
      console.error('Error fetching available categories:', error);
      return ['Death', 'TPD', 'Trauma', 'IP', 'BEX']; // Return default categories
    }
  },

  /** Get secure URL for a PDF document */
  async getDocumentUrl(ttyNumber, filename) {
    try {
      return await apiService.fetchDocumentUrl(ttyNumber, filename);
    } catch (error) {
      console.error('Error fetching document URL:', error);
      throw new Error('Failed to fetch document URL. Please try again later.');
    }
  }
};