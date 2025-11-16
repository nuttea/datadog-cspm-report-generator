/**
 * Component Tests: ReportDisplay
 * 
 * Tests the ReportDisplay component markdown rendering and sanitization.
 */

import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/utils/testUtils';
import ReportDisplay from '../ReportDisplay';

describe('ReportDisplay', () => {
  it('should render nothing when content is empty', () => {
    const { container } = renderWithProviders(<ReportDisplay reportContent="" />);
    expect(container.firstChild).toBeNull();
  });

  it('should render markdown content', () => {
    const markdown = '# Test Heading\n\nThis is a test paragraph.';
    renderWithProviders(<ReportDisplay reportContent={markdown} />);
    
    expect(screen.getByText('Test Heading')).toBeInTheDocument();
    expect(screen.getByText('This is a test paragraph.')).toBeInTheDocument();
  });

  it('should render markdown lists', () => {
    const markdown = '- Item 1\n- Item 2\n- Item 3';
    renderWithProviders(<ReportDisplay reportContent={markdown} />);
    
    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 2')).toBeInTheDocument();
    expect(screen.getByText('Item 3')).toBeInTheDocument();
  });

  it('should render markdown links', () => {
    const markdown = '[Click here](https://example.com)';
    renderWithProviders(<ReportDisplay reportContent={markdown} />);
    
    const link = screen.getByText('Click here');
    expect(link).toBeInTheDocument();
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', 'https://example.com');
  });

  it('should sanitize dangerous HTML', () => {
    const maliciousMarkdown = '<script>alert("XSS")</script>\n\nSafe content';
    renderWithProviders(<ReportDisplay reportContent={maliciousMarkdown} />);
    
    // Script tag should be removed
    expect(screen.queryByText(/alert\("XSS"\)/)).not.toBeInTheDocument();
    
    // Safe content should still render
    expect(screen.getByText('Safe content')).toBeInTheDocument();
  });

  it('should render code blocks', () => {
    const markdown = '```javascript\nconst x = 1;\n```';
    renderWithProviders(<ReportDisplay reportContent={markdown} />);
    
    expect(screen.getByText(/const x = 1;/)).toBeInTheDocument();
  });

  it('should render bold and italic text', () => {
    const markdown = '**Bold text** and *italic text*';
    renderWithProviders(<ReportDisplay reportContent={markdown} />);
    
    expect(screen.getByText('Bold text')).toBeInTheDocument();
    expect(screen.getByText('italic text')).toBeInTheDocument();
  });

  it('should render tables', () => {
    const markdown = '| Header 1 | Header 2 |\n|----------|----------|\n| Cell 1   | Cell 2   |';
    renderWithProviders(<ReportDisplay reportContent={markdown} />);
    
    expect(screen.getByText('Header 1')).toBeInTheDocument();
    expect(screen.getByText('Header 2')).toBeInTheDocument();
    expect(screen.getByText('Cell 1')).toBeInTheDocument();
    expect(screen.getByText('Cell 2')).toBeInTheDocument();
  });

  it('should apply custom styling classes', () => {
    const markdown = '# Heading';
    const { container } = renderWithProviders(<ReportDisplay reportContent={markdown} />);
    
    const reportDiv = container.firstChild;
    expect(reportDiv).toHaveClass('prose');
    expect(reportDiv).toHaveClass('prose-invert');
  });

  it('should handle complex markdown content', () => {
    const complexMarkdown = `
# Executive Summary

This is a **comprehensive** report with:

1. Multiple sections
2. *Various* formatting
3. [External links](https://example.com)

## Findings

| Severity | Count |
|----------|-------|
| High     | 10    |
| Medium   | 25    |

\`\`\`json
{
  "key": "value"
}
\`\`\`
    `;
    
    renderWithProviders(<ReportDisplay reportContent={complexMarkdown} />);
    
    expect(screen.getByText('Executive Summary')).toBeInTheDocument();
    expect(screen.getByText(/comprehensive/i)).toBeInTheDocument();
    expect(screen.getByText('Findings')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
  });
});

