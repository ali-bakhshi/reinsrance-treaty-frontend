import React, { Component } from 'react';
import { FileText, X, AlertCircle } from 'lucide-react';
import { API_CONFIG, ADOBE_CONFIG } from '../../config/config';

const ADOBE_CLIENT_ID = ADOBE_CONFIG.clientId;

class PdfViewer extends Component {
  constructor(props) {
    super(props);
    this.adobeViewer = null;
    this.state = {
      loading: false,
      error: null,
      currentPage: null,
      debugInfo: null
    };
  }

  componentDidMount() {
    this.loadAndDisplayPdf();
  }

  componentDidUpdate(prevProps) {
    // ✅ FIX: Check if the PDF changed (filename OR citation changed)
    const prevPdf = prevProps.selectedPdf;
    const currentPdf = this.props.selectedPdf;

    if (!prevPdf && !currentPdf) return;

    // Check if it's a different PDF or different citation in same PDF
    const pdfChanged =
      prevPdf?.filename !== currentPdf?.filename ||
      prevPdf?.treatyNumber !== currentPdf?.treatyNumber ||
      prevPdf?.citation !== currentPdf?.citation;

    if (pdfChanged) {
      console.log('PDF changed, reloading...', { prevPdf, currentPdf });

      // ✅ Clean up previous viewer if it exists
      if (this.adobeViewer) {
        try {
          // Clear the container
          const container = document.getElementById('pdf-viewer-container');
          if (container) {
            container.innerHTML = '';
          }
          this.adobeViewer = null;
        } catch (e) {
          console.warn('Error cleaning up previous viewer:', e);
        }
      }

      // Load the new PDF
      this.loadAndDisplayPdf();
    }
  }

  async loadAndDisplayPdf(retryCount = 0) {
    const { selectedPdf } = this.props;
    const MAX_RETRIES = 3;

    if (!selectedPdf?.filename || !selectedPdf?.treatyNumber) {
      console.error('Missing required data:', selectedPdf);
      return;
    }

    this.setState({ loading: true, error: null, debugInfo: null });

    try {
      console.log(`Loading PDF (attempt ${retryCount + 1}/${MAX_RETRIES + 1}):`, {
        filename: selectedPdf.filename,
        treatyNumber: selectedPdf.treatyNumber,
        citation: selectedPdf.citation
      });

      await this.waitForAdobeSDK();

      // Get authentication token
      const token = localStorage.getItem('access_token');

      if (!token) {
        console.error('No authentication token found');
        throw new Error('Authentication required. Please log in again.');
      }

      // Fetch PDF directly from backend
      const encodedFilename = encodeURIComponent(selectedPdf.filename);
      const apiUrl = `${API_CONFIG.baseUrl}/treaties/${selectedPdf.treatyNumber}/documents/${encodedFilename}`;

      console.log('Fetching PDF directly from backend:', apiUrl);

      this.setState({
        debugInfo: 'Fetching PDF from backend...'
      });

      // Fetch PDF directly with authentication
      const pdfResponse = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/pdf,*/*'
        }
      });

      console.log('PDF response status:', pdfResponse.status);

      // Handle authentication errors with retry
      if (pdfResponse.status === 401) {
        if (retryCount < MAX_RETRIES) {
          const delay = Math.pow(2, retryCount) * 1000;
          console.log(`401 error, retrying in ${delay}ms...`);

          this.setState({
            debugInfo: `Authentication failed, retrying in ${delay/1000}s... (attempt ${retryCount + 1}/${MAX_RETRIES})`
          });

          await new Promise(resolve => setTimeout(resolve, delay));
          return this.loadAndDisplayPdf(retryCount + 1);
        } else {
          throw new Error('Authentication failed. Please log in again.');
        }
      }

      if (!pdfResponse.ok) {
        const errorText = await pdfResponse.text();
        console.error('PDF fetch failed:', {
          status: pdfResponse.status,
          statusText: pdfResponse.statusText,
          body: errorText.substring(0, 500)
        });

        if (pdfResponse.status === 404) {
          throw new Error(`Document not found: ${selectedPdf.filename}`);
        } else if (pdfResponse.status === 403) {
          throw new Error('Access denied. You may not have permission to view this document.');
        } else {
          throw new Error(`Failed to load PDF: ${pdfResponse.status} ${pdfResponse.statusText}`);
        }
      }

      // Get the PDF as array buffer
      const arrayBuffer = await pdfResponse.arrayBuffer();
      const sizeMB = (arrayBuffer.byteLength / 1024 / 1024).toFixed(2);
      console.log('PDF loaded successfully, size:', sizeMB, 'MB');

      this.setState({
        debugInfo: `PDF loaded: ${sizeMB} MB`
      });

      // Display using Adobe Viewer
      await this.displayPdfWithAdobe(arrayBuffer, selectedPdf.filename);

      // Navigate to cited page
      const pageNumber = this.extractPageNumber(selectedPdf.citation);
      if (pageNumber > 0) {
        console.log('Navigating to page:', pageNumber);
        setTimeout(() => this.navigateToPage(pageNumber), 1500);
      }

      this.setState({ loading: false, error: null });

    } catch (err) {
      console.error('Error loading PDF:', err);
      this.setState({
        loading: false,
        error: err.message || 'Failed to load PDF document',
        debugInfo: `Error: ${err.message}`
      });
    }
  }

  async waitForAdobeSDK() {
    return new Promise((resolve, reject) => {
      if (window.AdobeDC) {
        resolve();
        return;
      }

      const timeout = setTimeout(() => {
        reject(new Error('Adobe SDK failed to load'));
      }, 10000);

      document.addEventListener("adobe_dc_view_sdk.ready", () => {
        clearTimeout(timeout);
        resolve();
      });
    });
  }

  async displayPdfWithAdobe(arrayBuffer, filename) {
    // ✅ Clear container before creating new viewer
    const container = document.getElementById('pdf-viewer-container');
    if (container) {
      container.innerHTML = '';
    }

    const adobeDCView = new window.AdobeDC.View({
      clientId: ADOBE_CLIENT_ID,
      divId: 'pdf-viewer-container',
    });

    this.adobeViewer = await adobeDCView.previewFile(
      {
        content: { promise: Promise.resolve(arrayBuffer) },
        metaData: {
          fileName: filename,
          id: `file-${Date.now()}`,
        },
      },
      {
        defaultViewMode: 'FIT_WIDTH',
        enableAnnotationAPIs: true,
        includePDFAnnotations: false,
        showDownloadPDF: true,
        showPrintPDF: true,
        showLeftHandPanel: true,
        showAnnotationTools: false
      }
    );

    try {
      const annotationManager = await this.adobeViewer.getAnnotationManager();
      await annotationManager.setConfig({
        showToolbar: false,
        showCommentsPanel: false,
        downloadWithAnnotations: false,
        showToolsOnTextSelection: false,
        printWithAnnotations: false,
      });
    } catch (error) {
      console.warn('Could not configure annotations:', error);
    }

    console.log('Adobe PDF Viewer initialized');
  }

  extractPageNumber(citation) {
    if (!citation) return 0;
    const pageMatch = citation.match(/Page (\d+)|Pg (\d+)|(\d+)/);
    if (pageMatch) {
      return parseInt(pageMatch[1] || pageMatch[2] || pageMatch[3]) || 0;
    }
    return 0;
  }

  async navigateToPage(pageNumber) {
    if (this.adobeViewer && pageNumber > 0) {
      try {
        const apis = await this.adobeViewer.getAPIs();
        await apis.gotoLocation(pageNumber);
        console.log(`Navigated to page ${pageNumber}`);
      } catch (error) {
        console.error(`Failed to navigate to page ${pageNumber}:`, error);
      }
    }
  }

  render() {
    const { selectedPdf, onClose } = this.props;
    const { loading, error, debugInfo } = this.state;

    if (!selectedPdf) return null;

    return (
      <div style={{
        position: 'fixed',
        right: 0,
        top: 0,
        bottom: 0,
        width: '50vw',
        minWidth: '480px',
        maxWidth: '900px',
        background: '#FFFFFF',
        borderLeft: '1px solid #E5E7EB',
        boxShadow: '0 0 24px rgba(0, 0, 0, 0.08)',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          background: '#1E293B',
          color: '#FFFFFF',
          padding: '20px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            minWidth: 0,
            flex: 1
          }}>
            <FileText className="w-5 h-5" />
            <span style={{
              fontWeight: 600,
              fontSize: '16px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {selectedPdf.filename}
            </span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFFFFF',
              cursor: 'pointer',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            aria-label="Close PDF Viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Citation Bar */}
        {selectedPdf.citation && (
          <div style={{
            background: '#FEF3C7',
            borderBottom: '1px solid #FDE68A',
            padding: '20px 32px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <div style={{
              fontSize: '15px',
              fontWeight: 700,
              color: '#92400E',
              marginBottom: '8px'
            }}>
              Citation Reference
            </div>
            <div style={{
              fontSize: '15px',
              color: '#B45309',
              textAlign: 'center'
            }}>
              {selectedPdf.citation}
            </div>
          </div>
        )}

        {/* Content */}
        <div style={{
          flex: 1,
          background: '#F3F4F6',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative'
        }}>
          {loading && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '48px'
            }}>
              <div style={{
                width: '48px',
                height: '48px',
                border: '6px solid #DBEAFE',
                borderTop: '6px solid #3B82F6',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                marginBottom: '16px'
              }} />
              <p style={{ color: '#6B7280', fontSize: '14px' }}>
                Loading PDF...
              </p>
              {debugInfo && (
                <p style={{ color: '#9CA3AF', fontSize: '12px', marginTop: '8px' }}>
                  {debugInfo}
                </p>
              )}
            </div>
          )}

          {error && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '48px',
              textAlign: 'center'
            }}>
              <AlertCircle className="w-12 h-12" style={{ color: '#EF4444' }} />
              <p style={{
                fontSize: '16px',
                fontWeight: 600,
                color: '#111827',
                margin: '16px 0 8px 0'
              }}>
                Error Loading PDF
              </p>
              <p style={{
                fontSize: '14px',
                color: '#6B7280',
                marginBottom: '24px',
                maxWidth: '300px'
              }}>
                {error}
              </p>
              {debugInfo && (
                <p style={{
                  fontSize: '12px',
                  color: '#9CA3AF',
                  marginBottom: '16px',
                  fontFamily: 'monospace',
                  maxWidth: '400px',
                  wordBreak: 'break-all'
                }}>
                  {debugInfo}
                </p>
              )}
              <button
                onClick={() => this.loadAndDisplayPdf()}
                style={{
                  padding: '10px 28px',
                  background: '#3B82F6',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
              >
                Retry
              </button>
            </div>
          )}

          <div
            id="pdf-viewer-container"
            style={{
              width: '100%',
              height: '100%',
              display: loading || error ? 'none' : 'block'
            }}
          />
        </div>

        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }
}

export default PdfViewer;