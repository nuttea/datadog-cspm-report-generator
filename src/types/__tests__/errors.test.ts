/**
 * Error Classes Tests
 */

import { describe, it, expect } from 'vitest';
import {
  AppError,
  NetworkError,
  BackendError,
  AIError,
  ValidationError,
  NotFoundError,
  logError,
} from '../errors';

describe('Error Classes', () => {
  describe('AppError', () => {
    it('should create AppError with all properties', () => {
      const error = new AppError('Test error', 'Custom message', true, 400);

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('Test error');
      expect(error.userMessage).toBe('Custom message');
      expect(error.isOperational).toBe(true);
      expect(error.statusCode).toBe(400);
      expect(error.name).toBe('AppError');
    });

    it('should use default values', () => {
      const error = new AppError('Test error');

      expect(error.userMessage).toBe('Test error');
      expect(error.isOperational).toBe(true);
      expect(error.statusCode).toBe(500);
    });

    it('should have stack trace', () => {
      const error = new AppError('Test error');
      expect(error.stack).toBeDefined();
    });
  });

  describe('NetworkError', () => {
    it('should create NetworkError', () => {
      const error = new NetworkError();

      expect(error).toBeInstanceOf(AppError);
      expect(error.name).toBe('NetworkError');
      expect(error.statusCode).toBe(503);
      expect(error.message).toContain('Network error');
    });

    it('should accept custom message', () => {
      const error = new NetworkError('Custom network error');

      expect(error.message).toBe('Custom network error');
    });
  });

  describe('BackendError', () => {
    it('should create BackendError', () => {
      const error = new BackendError();

      expect(error).toBeInstanceOf(AppError);
      expect(error.name).toBe('BackendError');
      expect(error.statusCode).toBe(500);
    });

    it('should accept custom status code', () => {
      const error = new BackendError('Bad request', 400);

      expect(error.message).toBe('Bad request');
      expect(error.statusCode).toBe(400);
    });
  });

  describe('AIError', () => {
    it('should create AIError', () => {
      const error = new AIError();

      expect(error).toBeInstanceOf(AppError);
      expect(error.name).toBe('AIError');
      expect(error.message).toContain('AI generation failed');
    });
  });

  describe('ValidationError', () => {
    it('should create ValidationError', () => {
      const error = new ValidationError('Invalid input');

      expect(error).toBeInstanceOf(AppError);
      expect(error.name).toBe('ValidationError');
      expect(error.message).toBe('Invalid input');
      expect(error.statusCode).toBe(400);
    });
  });

  describe('NotFoundError', () => {
    it('should create NotFoundError with resource', () => {
      const error = new NotFoundError('user');

      expect(error).toBeInstanceOf(AppError);
      expect(error.name).toBe('NotFoundError');
      expect(error.message).toContain('user not found');
      expect(error.statusCode).toBe(404);
    });

    it('should create NotFoundError without resource', () => {
      const error = new NotFoundError();

      expect(error.message).toBe('Resource not found');
    });
  });

  describe('logError', () => {
    it('should log error without throwing', () => {
      const error = new AppError('Test error');
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => logError(error)).not.toThrow();
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it('should log error with context', () => {
      const error = new AppError('Test error');
      const context = { userId: '123', action: 'test' };
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      logError(error, context);

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});

