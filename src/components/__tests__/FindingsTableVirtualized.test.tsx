/**
 * Component Tests: FindingsTableVirtualized
 * 
 * Tests the virtualized FindingsTable component.
 */

import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/utils/testUtils';
import FindingsTableVirtualized from '../FindingsTableVirtualized';
import { mockFinding1, mockFinding2 } from '../../test/mocks/mockData';

describe('FindingsTableVirtualized', () => {
  it('should render nothing when findings array is empty', () => {
    const { container } = renderWithProviders(<FindingsTableVirtualized findings={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('should render table with findings count', () => {
    renderWithProviders(<FindingsTableVirtualized findings={[mockFinding1, mockFinding2]} />);
    
    expect(screen.getByText(/All Findings/i)).toBeInTheDocument();
    expect(screen.getByText(/\(2\)/)).toBeInTheDocument();
  });

  it('should render table headers', () => {
    renderWithProviders(<FindingsTableVirtualized findings={[mockFinding1]} />);
    
    expect(screen.getByText(/Rule.*Title/i)).toBeInTheDocument();
    expect(screen.getByText(/Resource/i)).toBeInTheDocument();
    expect(screen.getByText(/Status/i)).toBeInTheDocument();
    expect(screen.getByText(/Compliance Tags/i)).toBeInTheDocument();
  });

  it('should show virtual scrolling indicator for large datasets', () => {
    const manyFindings = Array(150).fill(mockFinding1).map((f, i) => ({
      ...f,
      id: `finding-${i}`
    }));
    
    renderWithProviders(<FindingsTableVirtualized findings={manyFindings} />);
    
    expect(screen.getByText(/Virtual scrolling enabled/i)).toBeInTheDocument();
    expect(screen.getByText(/\(150\)/)).toBeInTheDocument();
  });

  it('should not show virtual scrolling indicator for small datasets', () => {
    renderWithProviders(<FindingsTableVirtualized findings={[mockFinding1, mockFinding2]} />);
    
    expect(screen.queryByText(/Virtual scrolling enabled/i)).not.toBeInTheDocument();
  });

  it('should format large numbers with locale string', () => {
    const manyFindings = Array(1234).fill(mockFinding1).map((f, i) => ({
      ...f,
      id: `finding-${i}`
    }));
    
    renderWithProviders(<FindingsTableVirtualized findings={manyFindings} />);
    
    // Should show formatted number like "1,234"
    expect(screen.getByText(/\(1,234\)/)).toBeInTheDocument();
  });

  it('should display instruction text', () => {
    renderWithProviders(<FindingsTableVirtualized findings={[mockFinding1]} />);
    
    expect(screen.getByText(/Scroll through the table/i)).toBeInTheDocument();
    expect(screen.getByText(/Generate Report/i)).toBeInTheDocument();
  });

  it('should apply SCG JWD theme classes', () => {
    const { container } = renderWithProviders(
      <FindingsTableVirtualized findings={[mockFinding1]} />
    );
    
    // Check for theme-specific classes
    const themeElements = container.querySelectorAll('[class*="scg"]');
    expect(themeElements.length).toBeGreaterThan(0);
  });
});

