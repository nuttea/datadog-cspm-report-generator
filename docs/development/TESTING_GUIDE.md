# Testing Guide

**Last Updated:** November 15, 2025  
**Framework:** Vitest + React Testing Library

---

## Overview

This guide covers how to write, run, and maintain tests for the Datadog CSPM Report Generator.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Running Tests](#running-tests)
3. [Writing Tests](#writing-tests)
4. [Test Structure](#test-structure)
5. [Mocking](#mocking)
6. [Best Practices](#best-practices)
7. [Troubleshooting](#troubleshooting)

---

## Getting Started

### Install Dependencies

```bash
npm install
```

### Run Tests

```bash
npm test
```

---

## Running Tests

### Watch Mode (Default)

```bash
npm test
```

Automatically reruns tests when files change. Great for development.

### Run Once

```bash
npm run test:run
```

Runs all tests once and exits. Perfect for CI/CD.

### Web UI

```bash
npm run test:ui
```

Opens a browser-based test interface at `http://localhost:51204`.

**Features:**
- Visual test runner
- Detailed test results
- File-by-file coverage
- Interactive debugging

### Coverage Report

```bash
npm run test:coverage
```

Generates coverage report in `coverage/` directory.

**View HTML Report:**
```bash
open coverage/index.html
```

---

## Writing Tests

### Test File Location

Tests should be colocated with the code they test:

```
src/
├── services/
│   ├── api.ts
│   └── __tests__/
│       └── api.test.ts
├── components/
│   ├── ErrorDisplay.tsx
│   └── __tests__/
│       └── ErrorDisplay.test.tsx
└── types/
    ├── errors.ts
    └── __tests__/
        └── errors.test.ts
```

### Service Test Example

```typescript
// src/services/__tests__/api.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchFindings } from '../api';
import { mockFetchResponse } from '../../test/utils/testUtils';
import { mockApiResponse } from '../../test/mocks/mockData';

describe('API Service', () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  describe('fetchFindings', () => {
    it('should fetch findings successfully', async () => {
      (global.fetch as any).mockResolvedValue(
        mockFetchResponse(mockApiResponse)
      );

      const findings = await fetchFindings({
        region: 'us1',
        limit: 100
      });

      expect(findings).toEqual(mockApiResponse.findings);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/findings'),
        expect.objectContaining({
          method: 'POST'
        })
      );
    });

    it('should handle errors', async () => {
      (global.fetch as any).mockRejectedValue(
        new Error('Network error')
      );

      await expect(
        fetchFindings({ region: 'us1' })
      ).rejects.toThrow('Network error');
    });
  });
});
```

### Component Test Example

```typescript
// src/components/__tests__/ErrorDisplay.test.tsx
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/utils/testUtils';
import ErrorDisplay from '../ErrorDisplay';
import { NetworkError } from '@types/errors';

describe('ErrorDisplay', () => {
  it('should render NetworkError', () => {
    const error = new NetworkError('Connection failed');

    renderWithProviders(<ErrorDisplay error={error} />);

    expect(
      screen.getByText(/Network Connection Error/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Connection failed/i)
    ).toBeInTheDocument();
  });

  it('should render nothing when error is null', () => {
    const { container } = renderWithProviders(
      <ErrorDisplay error={null} />
    );

    expect(container.firstChild).toBeNull();
  });
});
```

### User Interaction Test

```typescript
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders, userEvent } from '../../test/utils/testUtils';
import MyButton from '../MyButton';

describe('MyButton', () => {
  it('should handle click events', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    renderWithProviders(
      <MyButton onClick={handleClick}>Click Me</MyButton>
    );

    await user.click(screen.getByRole('button'));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

---

## Test Structure

### AAA Pattern

```typescript
it('should do something', () => {
  // Arrange - Set up test data and mocks
  const input = 'test input';
  const expected = 'expected output';

  // Act - Execute the code under test
  const result = myFunction(input);

  // Assert - Verify the result
  expect(result).toBe(expected);
});
```

### Describe Blocks

```typescript
describe('ServiceName', () => {
  // Setup that applies to all tests
  beforeEach(() => {
    // Reset state
  });

  describe('functionName', () => {
    it('should handle normal case', () => {});
    it('should handle edge case', () => {});
    it('should throw on invalid input', () => {});
  });

  describe('anotherFunction', () => {
    it('should work correctly', () => {});
  });
});
```

---

## Mocking

### Mock Functions

```typescript
import { vi } from 'vitest';

// Create mock function
const mockFn = vi.fn();

// Mock return value
mockFn.mockReturnValue('result');

// Mock resolved promise
mockFn.mockResolvedValue({ data: 'value' });

// Mock rejected promise
mockFn.mockRejectedValue(new Error('Failed'));

// Verify calls
expect(mockFn).toHaveBeenCalled();
expect(mockFn).toHaveBeenCalledWith('arg1', 'arg2');
expect(mockFn).toHaveBeenCalledTimes(2);
```

### Mock Modules

```typescript
// Mock entire module
vi.mock('../api', () => ({
  fetchFindings: vi.fn(),
  getBackendUrl: vi.fn(() => 'http://test.com'),
}));

// Use in test
import { fetchFindings } from '../api';
(fetchFindings as any).mockResolvedValue([]);
```

### Mock Fetch

```typescript
import { mockFetchResponse } from '../../test/utils/testUtils';

beforeEach(() => {
  global.fetch = vi.fn();
});

it('should call API', async () => {
  (global.fetch as any).mockResolvedValue(
    mockFetchResponse({ data: 'value' })
  );

  const result = await myApiCall();

  expect(global.fetch).toHaveBeenCalled();
  expect(result).toEqual({ data: 'value' });
});
```

### Mock LocalStorage

```typescript
import { setupLocalStorageMock } from '../../test/utils/testUtils';

beforeEach(() => {
  setupLocalStorageMock();
});

it('should save to localStorage', () => {
  localStorage.setItem('key', 'value');
  expect(localStorage.getItem('key')).toBe('value');
});
```

---

## Best Practices

### ✅ DO

1. **Test behavior, not implementation**
   ```typescript
   // Good
   expect(button).toBeEnabled();

   // Bad
   expect(component.state.isEnabled).toBe(true);
   ```

2. **Use descriptive test names**
   ```typescript
   // Good
   it('should display error message when API call fails', () => {});

   // Bad
   it('test error', () => {});
   ```

3. **Keep tests focused**
   ```typescript
   // Good - One thing per test
   it('should display username', () => {});
   it('should display email', () => {});

   // Bad - Testing multiple things
   it('should display all user info', () => {});
   ```

4. **Test edge cases**
   ```typescript
   it('should handle empty array', () => {});
   it('should handle null values', () => {});
   it('should handle very large numbers', () => {});
   ```

5. **Clean up after tests**
   ```typescript
   afterEach(() => {
     vi.clearAllMocks();
     localStorage.clear();
   });
   ```

### ❌ DON'T

1. **Don't test implementation details**
2. **Don't write brittle tests**
3. **Don't skip error cases**
4. **Don't make tests dependent on each other**
5. **Don't test third-party libraries**
6. **Don't ignore failing tests**

---

## Common Patterns

### Testing Async Functions

```typescript
it('should fetch data', async () => {
  const result = await fetchData();
  expect(result).toBeDefined();
});
```

### Testing Errors

```typescript
it('should throw error on invalid input', () => {
  expect(() => myFunction(null)).toThrow('Invalid input');
});

it('should reject on network error', async () => {
  await expect(fetchData()).rejects.toThrow('Network error');
});
```

### Testing Component Props

```typescript
it('should render with custom title', () => {
  renderWithProviders(<MyComponent title="Custom Title" />);
  expect(screen.getByText('Custom Title')).toBeInTheDocument();
});
```

### Testing Conditional Rendering

```typescript
it('should show loading state', () => {
  renderWithProviders(<MyComponent isLoading={true} />);
  expect(screen.getByText(/loading/i)).toBeInTheDocument();
});

it('should show content when loaded', () => {
  renderWithProviders(<MyComponent isLoading={false} data="content" />);
  expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
  expect(screen.getByText('content')).toBeInTheDocument();
});
```

---

## Troubleshooting

### Tests Not Running

**Problem:** `npm test` doesn't find any tests

**Solution:**
1. Check test file naming: `*.test.ts` or `*.test.tsx`
2. Check test files are in `src/` directory
3. Run `npm install` to ensure vitest is installed

### Import Errors

**Problem:** `Cannot find module '@components'`

**Solution:**
1. Check `vitest.config.ts` has path aliases
2. Check aliases match `tsconfig.json`
3. Restart test runner

### Mock Not Working

**Problem:** Mocked function not being called

**Solution:**
1. Ensure mock is set up before test runs
2. Use `vi.clearAllMocks()` in `beforeEach`
3. Check mock is on correct object/module

### Component Not Rendering

**Problem:** `screen.getByText()` fails

**Solution:**
1. Use `screen.debug()` to see what rendered
2. Check if text is in a nested element
3. Use `getByRole` or `getByTestId` instead
4. Check if component needs props

### Coverage Not Generated

**Problem:** `npm run test:coverage` doesn't create report

**Solution:**
1. Ensure `@vitest/coverage-v8` is installed
2. Check `vitest.config.ts` has coverage config
3. Run `npm run test:coverage` not just `npm test`

---

## Debugging Tests

### Print Rendered HTML

```typescript
import { screen } from '@testing-library/react';

it('should render', () => {
  renderWithProviders(<MyComponent />);
  screen.debug(); // Prints current DOM
});
```

### Pause Test Execution

```typescript
it('should work', async () => {
  renderWithProviders(<MyComponent />);
  await screen.findByText('Something');
  debugger; // Pauses execution
});
```

### Run Single Test

```typescript
// Add .only to run just this test
it.only('should test this', () => {});

// Or use describe.only
describe.only('MyComponent', () => {});
```

### Skip Tests

```typescript
// Skip a test
it.skip('should test later', () => {});

// Skip a describe block
describe.skip('Future tests', () => {});
```

---

## Useful Commands

```bash
# Run all tests
npm test

# Run tests once
npm run test:run

# Run with UI
npm run test:ui

# Run with coverage
npm run test:coverage

# Run specific file
npx vitest src/services/__tests__/api.test.ts

# Run tests matching pattern
npx vitest --grep "API Service"
```

---

## Resources

- **[Vitest Documentation](https://vitest.dev/)**
- **[React Testing Library](https://testing-library.com/react)**
- **[Jest DOM Matchers](https://github.com/testing-library/jest-dom)**
- **[Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)**
- **[Testing Library Queries](https://testing-library.com/docs/queries/about/)**

---

## Next Steps

1. Write tests for new features as you add them
2. Aim for >80% code coverage
3. Run tests before committing code
4. Review test failures in CI/CD
5. Keep tests maintainable

---

**Happy Testing! 🧪**

