/**
 * PDF Service
 * 
 * Handles PDF generation from HTML content
 */

import { PDF_CONFIG, UI_CONFIG } from '../config';
import { AppError } from '../types';

// jsPDF is loaded from CDN
declare const jspdf: any;

export interface GeneratePDFOptions {
  reportContent: string;
  filename?: string;
}

/**
 * Generate PDF from HTML content
 */
export async function generatePDF(options: GeneratePDFOptions): Promise<void> {
  const { reportContent, filename } = options;

  if (!reportContent) {
    throw new AppError('No report content available', 'PDF generation failed', false, 400);
  }

  // Find the rendered HTML report element
  const reportElement = document.querySelector('.markdown-content');
  if (!reportElement) {
    throw new AppError(
      'Report element not found in DOM',
      'Could not find report content to generate PDF',
      true,
      404
    );
  }

  try {
    // Create a clone for PDF generation
    const clone = reportElement.cloneNode(true) as HTMLElement;

    // Override styles for PDF
    clone.style.maxHeight = 'none';
    clone.style.height = 'auto';
    clone.style.overflow = 'visible';
    clone.style.width = `${PDF_CONFIG.CONTAINER_WIDTH_PX}px`;

    // Create temporary container
    const container = document.createElement('div');
    container.className = 'pdf-container';

    // Apply global PDF styles
    const style = document.createElement('style');
    style.textContent = `
      .pdf-container * {
        max-height: none !important;
        overflow: visible !important;
      }
    `;

    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.backgroundColor = 'white';
    container.style.width = `${PDF_CONFIG.CONTAINER_WIDTH_PX}px`;
    container.style.minHeight = '100vh';
    container.appendChild(style);
    container.appendChild(clone);
    document.body.appendChild(container);

    // Wait for DOM to settle
    await new Promise(resolve => setTimeout(resolve, UI_CONFIG.PDF_GENERATION_DELAY_MS));

    // Initialize jsPDF
    const pdf = new jspdf.jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // Use jsPDF's html method to handle pagination automatically
    await pdf.html(clone, {
      callback: function(doc: any) {
        // Clean up temporary container
        document.body.removeChild(container);

        // Save PDF
        const timestamp = new Date().toISOString().split('T')[0];
        const pdfFilename = filename || `Datadog_CSPM_Report_${timestamp}.pdf`;
        doc.save(pdfFilename);
      },
      x: PDF_CONFIG.PAGE_MARGIN_MM,
      y: PDF_CONFIG.PAGE_MARGIN_MM,
      width: PDF_CONFIG.PAGE_WIDTH_MM,
      windowWidth: PDF_CONFIG.WINDOW_WIDTH_PX,
    });

    console.log('PDF generated successfully!');
  } catch (error: any) {
    // Clean up temporary container if it still exists
    const containers = document.querySelectorAll('.pdf-container');
    containers.forEach(c => {
      if (c.parentNode) {
        c.parentNode.removeChild(c);
      }
    });

    throw new AppError(
      `PDF generation failed: ${error.message || 'Unknown error'}`,
      'Error generating PDF',
      true,
      500
    );
  }
}

