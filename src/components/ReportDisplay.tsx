import React, { useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'isomorphic-dompurify';

interface ReportDisplayProps {
  markdownContent: string;
}

// Configure marked for secure HTML rendering
marked.setOptions({
  breaks: true,
  gfm: true,
});

const ReportDisplay: React.FC<ReportDisplayProps> = ({ markdownContent }) => {
  if (!markdownContent) {
    return null;
  }

  // Convert markdown to HTML using marked and sanitize with DOMPurify
  const htmlContent = useMemo(() => {
    try {
      // First parse markdown to HTML
      const rawHTML = marked.parse(markdownContent);
      
      // Then sanitize the HTML to prevent XSS attacks
      const sanitizedHTML = DOMPurify.sanitize(rawHTML, {
        ALLOWED_TAGS: [
          'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
          'p', 'br', 'hr',
          'a', 'strong', 'em', 'code', 'pre',
          'ul', 'ol', 'li',
          'table', 'thead', 'tbody', 'tr', 'th', 'td',
          'blockquote', 'div', 'span'
        ],
        ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'id'],
        ALLOW_DATA_ATTR: false,
        RETURN_TRUSTED_TYPE: false
      });
      
      return sanitizedHTML;
    } catch (error) {
      console.error('Error parsing markdown:', error);
      return '<p>Error rendering report content.</p>';
    }
  }, [markdownContent]);

  return (
    <div className="mt-8">
      <h2 id="report-heading" className="text-xl font-semibold text-slate-100 mb-4 sr-only">Generated Report</h2>
      <div 
        className="rounded-lg shadow-lg bg-white/5 backdrop-blur-sm border border-scg-blue/20 overflow-hidden p-6 sm:p-8 max-h-[70vh] overflow-y-auto markdown-content"
        dangerouslySetInnerHTML={{ __html: htmlContent }}
      />
      <style>{`
        .markdown-content h1 {
          font-size: 1.875rem;
          font-weight: 700;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
          padding-bottom: 0.5rem;
          border-bottom: 2px solid #0066FF;
          color: #FFFFFF;
        }
        
        .markdown-content h2 {
          font-size: 1.5rem;
          font-weight: 600;
          margin-top: 1.25rem;
          margin-bottom: 0.5rem;
          color: #0066FF;
        }
        
        .markdown-content h3 {
          font-size: 1.25rem;
          font-weight: 600;
          margin-top: 1rem;
          color: #FF5722;
        }
        
        .markdown-content p {
          color: rgb(203 213 225);
          margin: 0.5rem 0;
          line-height: 1.625;
        }
        
        .markdown-content ul, .markdown-content ol {
          list-style-position: outside;
          padding-left: 1.5rem;
          margin: 0.5rem 0;
          color: rgb(203 213 225);
        }
        
        .markdown-content ul {
          list-style-type: disc;
        }
        
        .markdown-content ol {
          list-style-type: decimal;
        }
        
        .markdown-content li {
          margin: 0.25rem 0;
        }
        
        .markdown-content a {
          color: #0066FF;
          text-decoration: underline;
          font-weight: 500;
          transition: color 0.2s;
        }
        
        .markdown-content a:hover {
          color: #FF5722;
        }
        
        .markdown-content strong {
          font-weight: 600;
          color: rgb(241 245 249);
        }
        
        .markdown-content em {
          font-style: italic;
          color: rgb(148 163 184);
        }
        
        .markdown-content code {
          background-color: #1a1a2e;
          padding: 0.125rem 0.375rem;
          border-radius: 0.25rem;
          font-family: 'Courier New', monospace;
          font-size: 0.875em;
          color: #FF5722;
        }
        
        .markdown-content pre {
          background-color: #0f1419;
          padding: 1rem;
          border-radius: 0.5rem;
          overflow-x: auto;
          margin: 1rem 0;
          border: 1px solid #0066FF33;
        }
        
        .markdown-content pre code {
          background-color: transparent;
          padding: 0;
          color: rgb(226 232 240);
        }
        
        .markdown-content blockquote {
          border-left: 4px solid #0066FF;
          padding-left: 1rem;
          margin: 1rem 0;
          color: rgb(148 163 184);
          font-style: italic;
        }
        
        .markdown-content hr {
          border: none;
          border-top: 1px solid #0066FF33;
          margin: 1.5rem 0;
        }
        
        .markdown-content table {
          width: 100%;
          border-collapse: collapse;
          margin: 1rem 0;
        }
        
        .markdown-content th, .markdown-content td {
          border: 1px solid #0066FF33;
          padding: 0.5rem;
          text-align: left;
        }
        
        .markdown-content th {
          background-color: #1a1a2e;
          font-weight: 600;
          color: #0066FF;
        }
        
        .markdown-content td {
          color: rgb(203 213 225);
        }
      `}</style>
    </div>
  );
};

export default ReportDisplay;
