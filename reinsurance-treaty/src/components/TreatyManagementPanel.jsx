import React, { useState } from 'react';
import { Upload, FolderOpen, Play, X, CheckCircle, AlertCircle, Loader, FileText } from 'lucide-react';
import { API_CONFIG } from '../config/config';


const TreatyManagementPanel = ({ onClose }) => {
  const [treatyNumber, setTreatyNumber] = useState('');
  const [files, setFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCheckingDocuments, setIsCheckingDocuments] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [processingStatus, setProcessingStatus] = useState(null);
  const [error, setError] = useState('');
  const [documentCount, setDocumentCount] = useState(null);

  // Check if documents exist in blob storage for the treaty
  const checkExistingDocuments = async (treatyNum) => {
    if (!treatyNum.trim()) return;

    setIsCheckingDocuments(true);
    setDocumentCount(null);
    setError('');

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_CONFIG.baseUrl}/admin/check-treaty-documents/${treatyNum}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setDocumentCount(data.document_count);

        if (data.document_count === 0) {
          setError(`No documents found for Treaty ${treatyNum}. Please upload documents first.`);
        }
      } else {
        setDocumentCount(0);
      }
    } catch (err) {
      console.error('Error checking documents:', err);
      setDocumentCount(null);
    } finally {
      setIsCheckingDocuments(false);
    }
  };

  // Handle treaty number change with debounced document check
  const handleTreatyNumberChange = (value) => {
    setTreatyNumber(value);
    setDocumentCount(null);
    setError('');
    setUploadStatus(null);
    setProcessingStatus(null);

    // Clear any existing timeout
    if (window.treatyCheckTimeout) {
      clearTimeout(window.treatyCheckTimeout);
    }

    // Check for existing documents after 500ms of no typing
    if (value.trim()) {
      window.treatyCheckTimeout = setTimeout(() => {
        checkExistingDocuments(value);
      }, 500);
    }
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);

    if (selectedFiles.length > 10) {
      setError('Maximum 10 files allowed per upload');
      return;
    }

    const invalidFiles = selectedFiles.filter(f => !f.name.toLowerCase().endsWith('.pdf'));
    if (invalidFiles.length > 0) {
      setError(`Invalid file types: ${invalidFiles.map(f => f.name).join(', ')}. Only PDF files allowed.`);
      return;
    }

    setFiles(selectedFiles);
    setError('');
  };

  const handleUpload = async () => {
    if (!treatyNumber.trim()) {
      setError('Please enter a treaty number');
      return;
    }

    if (files.length === 0) {
      setError('Please select at least one PDF file');
      return;
    }

    setIsUploading(true);
    setError('');
    setUploadStatus('Uploading files...');

    try {
      const token = localStorage.getItem('access_token');
      const formData = new FormData();
      formData.append('treaty_number', treatyNumber);
      files.forEach(file => formData.append('files', file));

      const uploadResponse = await fetch(`${API_CONFIG.baseUrl}/admin/upload-treaty`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json();
        throw new Error(errorData.detail || 'Upload failed');
      }

      const uploadResult = await uploadResponse.json();
      setUploadStatus(`✓ Uploaded ${uploadResult.uploaded_files.length} file(s) successfully!`);

      if (uploadResult.failed_files?.length > 0) {
        setError(`Warning: ${uploadResult.failed_files.length} file(s) failed to upload`);
      }

      // Refresh document count
      await checkExistingDocuments(treatyNumber);
    } catch (err) {
      setError(err.message);
      setUploadStatus(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleProcess = async () => {
    if (!treatyNumber.trim()) {
      setError('Please enter a treaty number');
      return;
    }

    // Check if documents exist if we haven't already
    if (documentCount === null) {
      await checkExistingDocuments(treatyNumber);

      // Wait a moment for the state to update
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // After checking, verify we have documents
    if (documentCount === 0) {
      setError(`No documents found for Treaty ${treatyNumber}. Please upload documents first.`);
      return;
    }

    setIsProcessing(true);
    setError('');
    setProcessingStatus('Starting extraction...');

    try {
      const token = localStorage.getItem('access_token');
      const processResponse = await fetch(
        `${API_CONFIG.baseUrl}/admin/process-treaty/${treatyNumber}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!processResponse.ok) {
        const errorData = await processResponse.json();
        throw new Error(errorData.detail || 'Processing failed');
      }

      const processResult = await processResponse.json();

      if (processResult.status === 'already_processing') {
        setProcessingStatus('Already processing this treaty...');
      } else {
        setProcessingStatus('Processing started! This may take several minutes...');
        pollProcessingStatus(treatyNumber, token);
      }
    } catch (err) {
      setError(err.message);
      setIsProcessing(false);
      setProcessingStatus(null);
    }
  };

  const pollProcessingStatus = async (treatyNum, token) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(
          `${API_CONFIG.baseUrl}/admin/process-status/${treatyNum}`,
          { headers: { 'Authorization': `Bearer ${token}` } }
        );

        if (!response.ok) {
          clearInterval(pollInterval);
          setIsProcessing(false);
          return;
        }

        const status = await response.json();

        if (status.status === 'completed') {
          clearInterval(pollInterval);
          setProcessingStatus('✓ Processing completed successfully!');
          setIsProcessing(false);

          setTimeout(() => {
            setTreatyNumber('');
            setFiles([]);
            setUploadStatus(null);
            setProcessingStatus(null);
            setDocumentCount(null);
          }, 3000);
        } else if (['failed', 'error', 'timeout'].includes(status.status)) {
          clearInterval(pollInterval);
          setError(`Processing ${status.status}: ${status.error || 'Unknown error'}`);
          setIsProcessing(false);
        }
      } catch (err) {
        clearInterval(pollInterval);
        setIsProcessing(false);
      }
    }, 5000);

    setTimeout(() => clearInterval(pollInterval), 3600000);
  };

  const removeFile = (index) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleReset = () => {
    setTreatyNumber('');
    setFiles([]);
    setUploadStatus(null);
    setProcessingStatus(null);
    setError('');
    setDocumentCount(null);
  };

  // Determine if processing button should be enabled
  const canProcess = treatyNumber.trim() && !isProcessing && !isUploading &&
                     (uploadStatus || documentCount > 0);

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        width: '90%',
        maxWidth: '700px',
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px',
          borderBottom: '1px solid #E5E7EB',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0 }}>
            Upload & Process Treaty
          </h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '8px'
          }}>
            <X style={{ width: '24px', height: '24px' }} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '24px' }}>
          {/* Error Message */}
          {error && (
            <div style={{
              backgroundColor: '#FEE2E2',
              border: '1px solid #FCA5A5',
              color: '#991B1B',
              padding: '12px',
              borderRadius: '6px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertCircle style={{ width: '20px', height: '20px' }} />
              {error}
            </div>
          )}

          {/* Upload Status */}
          {uploadStatus && (
            <div style={{
              backgroundColor: '#D1FAE5',
              border: '1px solid #6EE7B7',
              color: '#065F46',
              padding: '12px',
              borderRadius: '6px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <CheckCircle style={{ width: '20px', height: '20px' }} />
              {uploadStatus}
            </div>
          )}

          {/* Processing Status */}
          {processingStatus && (
            <div style={{
              backgroundColor: '#DBEAFE',
              border: '1px solid #93C5FD',
              color: '#1E40AF',
              padding: '12px',
              borderRadius: '6px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              {isProcessing ? (
                <Loader style={{ width: '20px', height: '20px', animation: 'spin 1s linear infinite' }} />
              ) : (
                <CheckCircle style={{ width: '20px', height: '20px' }} />
              )}
              {processingStatus}
            </div>
          )}

          {/* Treaty Number Input */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{
              display: 'block',
              fontSize: '14px',
              fontWeight: '600',
              marginBottom: '8px',
              color: '#374151'
            }}>
              Treaty Number *
            </label>
            <input
              type="text"
              value={treatyNumber}
              onChange={(e) => handleTreatyNumberChange(e.target.value)}
              placeholder="e.g., 296"
              disabled={isUploading || isProcessing}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #D1D5DB',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            />

            {/* Document Status Indicator */}
            {isCheckingDocuments && (
              <div style={{ marginTop: '8px', fontSize: '13px', color: '#6B7280' }}>
                <Loader style={{ width: '14px', height: '14px', display: 'inline', marginRight: '6px' }} />
                Checking for existing documents...
              </div>
            )}

            {documentCount !== null && !isCheckingDocuments && (
              <div style={{
                marginTop: '8px',
                padding: '8px 12px',
                borderRadius: '6px',
                fontSize: '13px',
                backgroundColor: documentCount > 0 ? '#D1FAE5' : '#FEF3C7',
                color: documentCount > 0 ? '#065F46' : '#92400E',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <FileText style={{ width: '16px', height: '16px' }} />
                {documentCount > 0
                  ? `${documentCount} document${documentCount !== 1 ? 's' : ''} found in storage`
                  : 'No documents found - please upload files'
                }
              </div>
            )}
          </div>

          {/* File Upload */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{
              display: 'block',
              fontSize: '14px',
              fontWeight: '600',
              marginBottom: '8px',
              color: '#374151'
            }}>
              Upload Documents (Optional - Max 10 files)
            </label>

            <div style={{
              border: '2px dashed #D1D5DB',
              borderRadius: '8px',
              padding: '32px',
              textAlign: 'center',
              backgroundColor: '#F9FAFB',
              cursor: (isUploading || isProcessing) ? 'not-allowed' : 'pointer',
              opacity: (isUploading || isProcessing) ? 0.5 : 1
            }}
            onClick={() => !(isUploading || isProcessing) && document.getElementById('file-input').click()}
            >
              <Upload style={{ width: '48px', height: '48px', margin: '0 auto 12px', color: '#6B7280' }} />
              <p style={{ fontSize: '14px', color: '#374151', marginBottom: '4px' }}>
                Click to upload or drag and drop
              </p>
              <p style={{ fontSize: '12px', color: '#6B7280' }}>
                PDF files only (max 10 files, 100MB each)
              </p>
              <input
                id="file-input"
                type="file"
                multiple
                accept=".pdf"
                onChange={handleFileChange}
                disabled={isUploading || isProcessing}
                style={{ display: 'none' }}
              />
            </div>

            {/* File List */}
            {files.length > 0 && (
              <div style={{ marginTop: '16px' }}>
                <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>
                  Selected Files ({files.length}/10)
                </p>
                <div style={{
                  maxHeight: '200px',
                  overflow: 'auto',
                  border: '1px solid #E5E7EB',
                  borderRadius: '6px'
                }}>
                  {files.map((file, index) => (
                    <div key={index} style={{
                      padding: '12px',
                      borderBottom: index < files.length - 1 ? '1px solid #E5E7EB' : 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: '14px', fontWeight: '500', marginBottom: '2px' }}>
                          {file.name}
                        </p>
                        <p style={{ fontSize: '12px', color: '#6B7280' }}>
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                      {!(isUploading || isProcessing) && (
                        <button
                          onClick={() => removeFile(index)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '4px',
                            color: '#EF4444'
                          }}
                        >
                          <X style={{ width: '20px', height: '20px' }} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={handleUpload}
              disabled={isUploading || isProcessing || !treatyNumber || files.length === 0}
              style={{
                flex: 1,
                padding: '12px 24px',
                backgroundColor: '#10B981',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: (isUploading || isProcessing || !treatyNumber || files.length === 0) ? 'not-allowed' : 'pointer',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                opacity: (isUploading || isProcessing || !treatyNumber || files.length === 0) ? 0.5 : 1
              }}
            >
              <Upload style={{ width: '20px', height: '20px' }} />
              {isUploading ? 'Uploading...' : 'Upload Files'}
            </button>

            <button
              onClick={handleProcess}
              disabled={!canProcess}
              style={{
                flex: 1,
                padding: '12px 24px',
                backgroundColor: '#3B82F6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: canProcess ? 'pointer' : 'not-allowed',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                opacity: canProcess ? 1 : 0.5
              }}
            >
              <Play style={{ width: '20px', height: '20px' }} />
              {isProcessing ? 'Processing...' : 'Start Processing'}
            </button>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <button
              onClick={handleReset}
              disabled={isUploading || isProcessing}
              style={{
                flex: 1,
                padding: '12px 24px',
                backgroundColor: '#6B7280',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: (isUploading || isProcessing) ? 'not-allowed' : 'pointer',
                fontWeight: '600',
                opacity: (isUploading || isProcessing) ? 0.5 : 1
              }}
            >
              Reset
            </button>

            <button
              onClick={onClose}
              disabled={isUploading || isProcessing}
              style={{
                flex: 1,
                padding: '12px 24px',
                backgroundColor: '#9CA3AF',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: (isUploading || isProcessing) ? 'not-allowed' : 'pointer',
                fontWeight: '600',
                opacity: (isUploading || isProcessing) ? 0.5 : 1
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default TreatyManagementPanel;