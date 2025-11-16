/**
 * ErrorDisplay Component Tests
 */

import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/utils/testUtils';
import ErrorDisplay from '../ErrorDisplay';
import { NetworkError, BackendError, AIError, ValidationError } from '@types/errors';

describe('ErrorDisplay', () => {
  it('should render nothing when error is null', () => {
    const { container } = renderWithProviders(<ErrorDisplay error={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('should render generic error message', () => {
    const error = new Error('Something went wrong');
    renderWithProviders(<ErrorDisplay error={error} />);

    expect(screen.getByText(/Error/i)).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('should render NetworkError with specific styling', () => {
    const error = new NetworkError('Connection failed');
    renderWithProviders(<ErrorDisplay error={error} />);

    expect(screen.getByRole('heading', { name: /Network Error/i })).toBeInTheDocument();
    expect(screen.getByText(/Network error occurred/i)).toBeInTheDocument();
  });

  it('should render BackendError', () => {
    const error = new BackendError('Service unavailable');
    renderWithProviders(<ErrorDisplay error={error} />);

    expect(screen.getByText(/Backend Error/i)).toBeInTheDocument();
    expect(screen.getByText(/Backend service error/i)).toBeInTheDocument();
  });

  it('should render AIError', () => {
    const error = new AIError('AI generation failed');
    renderWithProviders(<ErrorDisplay error={error} />);

    expect(screen.getByText(/A I Error/i)).toBeInTheDocument();
    expect(screen.getByText(/AI service error/i)).toBeInTheDocument();
  });

  it('should render ValidationError', () => {
    const error = new ValidationError('Invalid input');
    renderWithProviders(<ErrorDisplay error={error} />);

    expect(screen.getByText(/Validation Error/i)).toBeInTheDocument();
    expect(screen.getByText(/Invalid input/i)).toBeInTheDocument();
  });

  it('should render authentication error for 401 status', () => {
    const error = new BackendError('Unauthorized', 401);
    renderWithProviders(<ErrorDisplay error={error} />);

    expect(screen.getByText(/Backend Error/i)).toBeInTheDocument();
  });

  it('should render authentication error for 403 status', () => {
    const error = new BackendError('Forbidden', 403);
    renderWithProviders(<ErrorDisplay error={error} />);

    expect(screen.getByText(/Backend Error/i)).toBeInTheDocument();
  });

  it('should display error icon', () => {
    const error = new Error('Test error');
    renderWithProviders(<ErrorDisplay error={error} />);

    const icon = screen.getByRole('alert').querySelector('svg');
    expect(icon).toBeInTheDocument();
  });
});

