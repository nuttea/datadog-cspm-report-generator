/**
 * Datadog RUM Service Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the Datadog RUM SDK
const mockInit = vi.fn();
const mockStartSessionReplayRecording = vi.fn();
const mockSetUser = vi.fn();
const mockSetGlobalContextProperty = vi.fn();
const mockRemoveGlobalContextProperty = vi.fn();
const mockAddAction = vi.fn();
const mockAddError = vi.fn();
const mockGetInternalContext = vi.fn();

vi.mock('@datadog/browser-rum', () => ({
  datadogRum: {
    init: mockInit,
    startSessionReplayRecording: mockStartSessionReplayRecording,
    setUser: mockSetUser,
    setGlobalContextProperty: mockSetGlobalContextProperty,
    removeGlobalContextProperty: mockRemoveGlobalContextProperty,
    addAction: mockAddAction,
    addError: mockAddError,
    getInternalContext: mockGetInternalContext
  }
}));

// Mock import.meta.env
vi.stubGlobal('import.meta', {
  env: {
    MODE: 'development',
    VITE_DD_RUM_APPLICATION_ID: 'test-app-id',
    VITE_DD_RUM_CLIENT_TOKEN: 'test-client-token',
    VITE_DD_SITE: 'datadoghq.com',
    VITE_DD_SERVICE: 'test-service',
    VITE_DD_ENV: 'test',
    VITE_DD_VERSION: '1.0.0'
  }
});

describe('Datadog RUM Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetInternalContext.mockReturnValue({ session_id: 'test-session' });
  });

  describe('initDatadogRum', () => {
    it('should initialize RUM with environment variables', async () => {
      const { initDatadogRum } = await import('../datadog-rum');
      
      initDatadogRum();

      expect(mockInit).toHaveBeenCalledWith(
        expect.objectContaining({
          applicationId: 'test-app-id',
          clientToken: 'test-client-token',
          site: 'datadoghq.com',
          service: 'test-service',
          env: 'test',
          version: '1.0.0',
          sessionSampleRate: 100,
          sessionReplaySampleRate: 100,
          trackUserInteractions: true,
          trackResources: true,
          trackLongTasks: true,
          defaultPrivacyLevel: 'mask-user-input'
        })
      );
      
      expect(mockStartSessionReplayRecording).toHaveBeenCalled();
    });

    it('should accept custom configuration', async () => {
      const { initDatadogRum } = await import('../datadog-rum');
      
      initDatadogRum({
        sessionSampleRate: 50,
        sessionReplaySampleRate: 25,
        trackUserInteractions: false
      });

      expect(mockInit).toHaveBeenCalledWith(
        expect.objectContaining({
          sessionSampleRate: 50,
          sessionReplaySampleRate: 25,
          trackUserInteractions: false
        })
      );
    });
  });

  describe('setRumUser', () => {
    it('should set user context', async () => {
      const { setRumUser } = await import('../datadog-rum');
      
      const user = {
        id: 'user-123',
        name: 'John Doe',
        email: 'john@example.com'
      };

      setRumUser(user);

      expect(mockSetUser).toHaveBeenCalledWith(user);
    });

    it('should not call setUser if RUM is not initialized', async () => {
      mockGetInternalContext.mockReturnValue(null);
      const { setRumUser } = await import('../datadog-rum');

      setRumUser({ id: 'user-123' });

      expect(mockSetUser).not.toHaveBeenCalled();
    });
  });

  describe('addRumContext', () => {
    it('should add global context property', async () => {
      const { addRumContext } = await import('../datadog-rum');
      
      addRumContext('organization', 'acme-corp');

      expect(mockSetGlobalContextProperty).toHaveBeenCalledWith('organization', 'acme-corp');
    });

    it('should not add context if RUM is not initialized', async () => {
      mockGetInternalContext.mockReturnValue(null);
      const { addRumContext } = await import('../datadog-rum');

      addRumContext('test', 'value');

      expect(mockSetGlobalContextProperty).not.toHaveBeenCalled();
    });
  });

  describe('removeRumContext', () => {
    it('should remove global context property', async () => {
      const { removeRumContext } = await import('../datadog-rum');
      
      removeRumContext('organization');

      expect(mockRemoveGlobalContextProperty).toHaveBeenCalledWith('organization');
    });
  });

  describe('addRumAction', () => {
    it('should add custom action', async () => {
      const { addRumAction } = await import('../datadog-rum');
      
      const context = {
        findingsCount: 150,
        region: 'us1'
      };

      addRumAction('report_generated', context);

      expect(mockAddAction).toHaveBeenCalledWith('report_generated', context);
    });

    it('should add action without context', async () => {
      const { addRumAction } = await import('../datadog-rum');
      
      addRumAction('button_clicked');

      expect(mockAddAction).toHaveBeenCalledWith('button_clicked', undefined);
    });

    it('should not add action if RUM is not initialized', async () => {
      mockGetInternalContext.mockReturnValue(null);
      const { addRumAction } = await import('../datadog-rum');

      addRumAction('test_action');

      expect(mockAddAction).not.toHaveBeenCalled();
    });
  });

  describe('addRumError', () => {
    it('should add custom error', async () => {
      const { addRumError } = await import('../datadog-rum');
      
      const error = new Error('Test error');
      const context = {
        operation: 'fetch_data',
        retryAttempt: 1
      };

      addRumError(error, context);

      expect(mockAddError).toHaveBeenCalledWith(error, context);
    });

    it('should add error without context', async () => {
      const { addRumError } = await import('../datadog-rum');
      
      const error = new Error('Test error');
      addRumError(error);

      expect(mockAddError).toHaveBeenCalledWith(error, undefined);
    });

    it('should not add error if RUM is not initialized', async () => {
      mockGetInternalContext.mockReturnValue(null);
      const { addRumError } = await import('../datadog-rum');

      addRumError(new Error('test'));

      expect(mockAddError).not.toHaveBeenCalled();
    });
  });
});


