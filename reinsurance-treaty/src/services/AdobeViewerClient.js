// src/services/AdobeViewerClient.js

export class AdobeViewerClient {
  constructor() {
    this.adobeDCView = null;
  }

  ready() {
    return new Promise((resolve) => {
      if (window.AdobeDC) {
        resolve();
      } else {
        document.addEventListener("adobe_dc_view_sdk.ready", () => {
          resolve();
        });
      }
    });
  }

  previewFileUsingFilePromise(divId, filePromise, fileName, clientId) {
    this.adobeDCView = new window.AdobeDC.View({
      clientId: clientId,
      divId: divId,
    });

    return this.adobeDCView.previewFile(
      {
        content: { promise: filePromise },
        metaData: {
          fileName: fileName,
          id: `file-${Date.now()}`, // Unique file ID
        },
      },
      {
        defaultViewMode: "FIT_WIDTH",
        enableAnnotationAPIs: true,
        includePDFAnnotations: true,
      }
    );
  }
}