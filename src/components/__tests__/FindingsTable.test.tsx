/**
 * Component Tests: FindingsTable
 * 
 * Tests the FindingsTable component rendering and interactions.
 */

import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/utils/testUtils';
import FindingsTable from '../FindingsTable';
import { mockFinding1, mockFinding2 } from '../../test/mocks/mockData';

describe('FindingsTable', () => {
  it('should render nothing when findings array is empty', () => {
    const { container } = renderWithProviders(<FindingsTable findings={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('should render table with findings count', () => {
    renderWithProviders(<FindingsTable findings={[mockFinding1, mockFinding2]} />);
    
    expect(screen.getByText(/All Findings/i)).toBeInTheDocument();
    expect(screen.getByText(/\(2\)/)).toBeInTheDocument();
  });

  it('should render table headers', () => {
    renderWithProviders(<FindingsTable findings={[mockFinding1]} />);
    
    expect(screen.getByText(/Rule.*Title/i)).toBeInTheDocument();
    expect(screen.getByText(/Resource/i)).toBeInTheDocument();
    expect(screen.getByText(/Status/i)).toBeInTheDocument();
    expect(screen.getByText(/Compliance Tags/i)).toBeInTheDocument();
  });

  it('should render finding details', () => {
    renderWithProviders(<FindingsTable findings={[mockFinding1]} />);
    
    expect(screen.getByText(mockFinding1.attributes.rule.name)).toBeInTheDocument();
    expect(screen.getByText(mockFinding1.attributes.resource)).toBeInTheDocument();
    expect(screen.getByText(mockFinding1.attributes.resource_type)).toBeInTheDocument();
  });

  it('should render status badge with correct styling', () => {
    renderWithProviders(<FindingsTable findings={[mockFinding1]} />);
    
    const statusBadge = screen.getByText(mockFinding1.attributes.status.toUpperCase());
    expect(statusBadge).toBeInTheDocument();
    expect(statusBadge).toHaveClass('rounded-full');
  });

  it('should render compliance frameworks', () => {
    renderWithProviders(<FindingsTable findings={[mockFinding1]} />);
    
    // Should extract and display framework tags
    const complianceCell = screen.getByText(/framework|No frameworks tagged/i);
    expect(complianceCell).toBeInTheDocument();
  });

  it('should render multiple findings', () => {
    const findings = [mockFinding1, mockFinding2];
    renderWithProviders(<FindingsTable findings={findings} />);
    
    expect(screen.getByText(mockFinding1.attributes.rule.name)).toBeInTheDocument();
    expect(screen.getByText(mockFinding2.attributes.rule.name)).toBeInTheDocument();
  });

  it('should truncate long text with title attribute', () => {
    renderWithProviders(<FindingsTable findings={[mockFinding1]} />);
    
    const ruleName = screen.getByText(mockFinding1.attributes.rule.name);
    const container = ruleName.closest('div');
    
    expect(container).toHaveClass('truncate');
    expect(container).toHaveAttribute('title', mockFinding1.attributes.rule.name);
  });

  it('should display instruction text', () => {
    renderWithProviders(<FindingsTable findings={[mockFinding1]} />);
    
    expect(screen.getByText(/Scroll through the table/i)).toBeInTheDocument();
    expect(screen.getByText(/Generate Report/i)).toBeInTheDocument();
  });

  it('should format large numbers with locale string', () => {
    const manyFindings = Array(1234).fill(mockFinding1);
    renderWithProviders(<FindingsTable findings={manyFindings} />);
    
    // Should show formatted number like "1,234"
    expect(screen.getByText(/\(1,234\)/)).toBeInTheDocument();
  });
});

