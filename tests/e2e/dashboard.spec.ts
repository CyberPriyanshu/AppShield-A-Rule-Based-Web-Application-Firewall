import { test, expect } from '@playwright/test';

// E2E tests for AppShield WAF Dashboard
test.describe('AppShield WAF Dashboard - E2E Tests', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navigate to dashboard
    await page.goto('/');
  });

  test.describe('Dashboard Homepage', () => {
    test('should display dashboard title', async ({ page }) => {
      await expect(page).toHaveTitle(/AppShield/);
      await expect(page.locator('h1')).toContainText('AppShield WAF Dashboard');
    });

    test('should display navigation menu', async ({ page }) => {
      await expect(page.locator('nav')).toBeVisible();
      await expect(page.locator('nav')).toContainText('Dashboard');
      await expect(page.locator('nav')).toContainText('Rules');
      await expect(page.locator('nav')).toContainText('Events');
      await expect(page.locator('nav')).toContainText('Analytics');
    });

    test('should display key metrics cards', async ({ page }) => {
      // Check for metrics cards
      await expect(page.locator('[data-testid="requests-total"]')).toBeVisible();
      await expect(page.locator('[data-testid="blocked-requests"]')).toBeVisible();
      await expect(page.locator('[data-testid="active-rules"]')).toBeVisible();
      await expect(page.locator('[data-testid="threat-level"]')).toBeVisible();
    });

    test('should display recent events table', async ({ page }) => {
      await expect(page.locator('[data-testid="recent-events"]')).toBeVisible();
      await expect(page.locator('th')).toContainText('Timestamp');
      await expect(page.locator('th')).toContainText('Client IP');
      await expect(page.locator('th')).toContainText('Threat Type');
      await expect(page.locator('th')).toContainText('Action');
    });
  });

  test.describe('Rules Management Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('nav a:has-text("Rules")');
      await expect(page).toHaveURL(/.*\/rules/);
    });

    test('should display rules list', async ({ page }) => {
      await expect(page.locator('h2')).toContainText('Security Rules');
      await expect(page.locator('[data-testid="rules-table"]')).toBeVisible();
    });

    test('should allow creating new rule', async ({ page }) => {
      await page.click('[data-testid="add-rule-btn"]');
      
      // Fill in new rule form
      await page.fill('[data-testid="rule-name"]', 'Test E2E Rule');
      await page.fill('[data-testid="rule-pattern"]', '(?i)test_pattern');
      await page.selectOption('[data-testid="rule-action"]', 'block');
      await page.fill('[data-testid="rule-priority"]', '10');
      await page.fill('[data-testid="rule-description"]', 'E2E test rule');
      
      await page.click('[data-testid="save-rule-btn"]');
      
      // Verify rule was created
      await expect(page.locator('text=Test E2E Rule')).toBeVisible();
      await expect(page.locator('.success-message')).toContainText('Rule created successfully');
    });

    test('should allow editing existing rule', async ({ page }) => {
      // Click edit on first rule
      await page.click('[data-testid="edit-rule-btn"]:first-of-type');
      
      // Modify rule name
      await page.fill('[data-testid="rule-name"]', 'Modified Rule Name');
      await page.click('[data-testid="save-rule-btn"]');
      
      // Verify rule was updated
      await expect(page.locator('text=Modified Rule Name')).toBeVisible();
      await expect(page.locator('.success-message')).toContainText('Rule updated successfully');
    });

    test('should allow toggling rule status', async ({ page }) => {
      // Toggle first rule
      const toggleSwitch = page.locator('[data-testid="rule-toggle"]:first-of-type');
      const initialState = await toggleSwitch.isChecked();
      
      await toggleSwitch.click();
      
      // Verify state changed
      await expect(toggleSwitch).toBeChecked({ checked: !initialState });
      await expect(page.locator('.success-message')).toContainText('Rule status updated');
    });

    test('should allow deleting rule', async ({ page }) => {
      // Click delete on last rule
      await page.click('[data-testid="delete-rule-btn"]:first-of-type');
      
      // Confirm deletion
      await page.click('[data-testid="confirm-delete-btn"]');
      
      // Verify rule was deleted
      await expect(page.locator('.success-message')).toContainText('Rule deleted successfully');
    });

    test('should validate rule form', async ({ page }) => {
      await page.click('[data-testid="add-rule-btn"]');
      
      // Try to save empty form
      await page.click('[data-testid="save-rule-btn"]');
      
      // Check for validation errors
      await expect(page.locator('.error-message')).toContainText('Name is required');
      await expect(page.locator('.error-message')).toContainText('Pattern is required');
    });
  });

  test.describe('Security Events Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('nav a:has-text("Events")');
      await expect(page).toHaveURL(/.*\/events/);
    });

    test('should display events list', async ({ page }) => {
      await expect(page.locator('h2')).toContainText('Security Events');
      await expect(page.locator('[data-testid="events-table"]')).toBeVisible();
    });

    test('should allow filtering events by threat type', async ({ page }) => {
      await page.selectOption('[data-testid="threat-filter"]', 'sql_injection');
      
      // Verify filter is applied
      await expect(page.locator('[data-testid="applied-filters"]')).toContainText('SQL Injection');
      
      // Check that only SQL injection events are shown
      const threatCells = page.locator('[data-testid="threat-type"]');
      const count = await threatCells.count();
      
      for (let i = 0; i < count; i++) {
        await expect(threatCells.nth(i)).toContainText('sql_injection');
      }
    });

    test('should allow filtering events by date range', async ({ page }) => {
      const today = new Date().toISOString().split('T')[0];
      
      await page.fill('[data-testid="date-from"]', today);
      await page.fill('[data-testid="date-to"]', today);
      await page.click('[data-testid="apply-date-filter"]');
      
      // Verify date filter is applied
      await expect(page.locator('[data-testid="applied-filters"]')).toContainText(today);
    });

    test('should allow clearing filters', async ({ page }) => {
      // Apply some filters
      await page.selectOption('[data-testid="threat-filter"]', 'xss');
      await page.click('[data-testid="clear-filters-btn"]');
      
      // Verify filters are cleared
      await expect(page.locator('[data-testid="applied-filters"]')).toHaveText('');
      await expect(page.locator('[data-testid="threat-filter"]')).toHaveValue('all');
    });

    test('should display event details modal', async ({ page }) => {
      // Click on first event
      await page.click('[data-testid="event-row"]:first-of-type');
      
      // Verify modal opens
      await expect(page.locator('[data-testid="event-details-modal"]')).toBeVisible();
      await expect(page.locator('[data-testid="event-details-modal"]')).toContainText('Event Details');
      
      // Check modal content
      await expect(page.locator('[data-testid="event-timestamp"]')).toBeVisible();
      await expect(page.locator('[data-testid="event-client-ip"]')).toBeVisible();
      await expect(page.locator('[data-testid="event-request-details"]')).toBeVisible();
      
      // Close modal
      await page.click('[data-testid="close-modal-btn"]');
      await expect(page.locator('[data-testid="event-details-modal"]')).not.toBeVisible();
    });
  });

  test.describe('Analytics Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.click('nav a:has-text("Analytics")');
      await expect(page).toHaveURL(/.*\/analytics/);
    });

    test('should display analytics charts', async ({ page }) => {
      await expect(page.locator('h2')).toContainText('Analytics');
      
      // Check for chart containers
      await expect(page.locator('[data-testid="requests-chart"]')).toBeVisible();
      await expect(page.locator('[data-testid="threats-chart"]')).toBeVisible();
      await expect(page.locator('[data-testid="top-ips-chart"]')).toBeVisible();
    });

    test('should allow changing time range', async ({ page }) => {
      await page.selectOption('[data-testid="time-range-select"]', '7d');
      
      // Wait for charts to update
      await page.waitForTimeout(1000);
      
      // Verify time range is applied
      await expect(page.locator('[data-testid="time-range-display"]')).toContainText('Last 7 days');
    });

    test('should display summary statistics', async ({ page }) => {
      await expect(page.locator('[data-testid="total-requests-stat"]')).toBeVisible();
      await expect(page.locator('[data-testid="blocked-requests-stat"]')).toBeVisible();
      await expect(page.locator('[data-testid="block-rate-stat"]')).toBeVisible();
    });
  });

  test.describe('Real-time Updates', () => {
    test('should update metrics in real-time', async ({ page }) => {
      // Get initial request count
      const initialCount = await page.locator('[data-testid="requests-total"]').textContent();
      
      // Make a request to WAF proxy (simulate traffic)
      await page.evaluate(() => {
        fetch('/api/simulate-request', { method: 'POST' });
      });
      
      // Wait for update
      await page.waitForTimeout(2000);
      
      // Check if count increased
      const newCount = await page.locator('[data-testid="requests-total"]').textContent();
      expect(newCount).not.toBe(initialCount);
    });

    test('should show live event feed', async ({ page }) => {
      await page.goto('/events');
      
      // Enable live updates
      await page.check('[data-testid="live-updates-toggle"]');
      
      // Simulate security event
      await page.evaluate(() => {
        fetch('/api/simulate-attack', { method: 'POST' });
      });
      
      // Wait for new event to appear
      await page.waitForTimeout(3000);
      
      // Check for new event notification
      await expect(page.locator('[data-testid="new-event-notification"]')).toBeVisible();
    });
  });

  test.describe('Error Handling', () => {
    test('should handle API errors gracefully', async ({ page }) => {
      // Intercept API call to return error
      await page.route('/api/rules', route => {
        route.fulfill({ status: 500, body: 'Internal Server Error' });
      });
      
      await page.goto('/rules');
      
      // Check for error message
      await expect(page.locator('[data-testid="error-message"]')).toContainText('Failed to load rules');
      await expect(page.locator('[data-testid="retry-btn"]')).toBeVisible();
    });

    test('should show loading states', async ({ page }) => {
      // Intercept API call to delay response
      await page.route('/api/events', route => {
        setTimeout(() => route.continue(), 2000);
      });
      
      await page.goto('/events');
      
      // Check for loading indicator
      await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
      
      // Wait for loading to complete
      await expect(page.locator('[data-testid="loading-spinner"]')).not.toBeVisible();
    });

    test('should handle network connectivity issues', async ({ page }) => {
      await page.goto('/');
      
      // Simulate network disconnection
      await page.context().setOffline(true);
      
      // Try to navigate
      await page.click('nav a:has-text("Rules")');
      
      // Check for offline message
      await expect(page.locator('[data-testid="offline-message"]')).toBeVisible();
      
      // Restore connection
      await page.context().setOffline(false);
      
      // Try again
      await page.click('[data-testid="retry-btn"]');
      await expect(page).toHaveURL(/.*\/rules/);
    });
  });

  test.describe('Responsive Design', () => {
    test('should work on mobile devices', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE
      
      await page.goto('/');
      
      // Check mobile navigation
      await expect(page.locator('[data-testid="mobile-menu-toggle"]')).toBeVisible();
      await page.click('[data-testid="mobile-menu-toggle"]');
      await expect(page.locator('[data-testid="mobile-nav"]')).toBeVisible();
      
      // Navigate to rules page
      await page.click('[data-testid="mobile-nav"] a:has-text("Rules")');
      await expect(page).toHaveURL(/.*\/rules/);
      
      // Check mobile table layout
      await expect(page.locator('[data-testid="mobile-rules-cards"]')).toBeVisible();
    });

    test('should work on tablet devices', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 }); // iPad
      
      await page.goto('/');
      
      // Check tablet layout
      await expect(page.locator('[data-testid="tablet-layout"]')).toBeVisible();
      await expect(page.locator('nav')).toBeVisible(); // Nav should still be visible
      
      // Check responsive charts
      await page.goto('/analytics');
      await expect(page.locator('[data-testid="responsive-charts"]')).toBeVisible();
    });
  });

  test.describe('Accessibility', () => {
    test('should be keyboard navigable', async ({ page }) => {
      await page.goto('/');
      
      // Tab through navigation
      await page.keyboard.press('Tab');
      await expect(page.locator('nav a:first-child')).toBeFocused();
      
      await page.keyboard.press('Tab');
      await expect(page.locator('nav a:nth-child(2)')).toBeFocused();
    });

    test('should have proper ARIA labels', async ({ page }) => {
      await page.goto('/');
      
      // Check for ARIA labels
      await expect(page.locator('[aria-label="Main navigation"]')).toBeVisible();
      await expect(page.locator('[aria-label="Dashboard metrics"]')).toBeVisible();
      
      await page.goto('/rules');
      await expect(page.locator('[aria-label="Security rules table"]')).toBeVisible();
    });

    test('should support screen readers', async ({ page }) => {
      await page.goto('/');
      
      // Check for screen reader text
      await expect(page.locator('.sr-only')).toContainText('AppShield WAF Dashboard');
      
      // Check table headers have proper scope
      await page.goto('/events');
      await expect(page.locator('th[scope="col"]')).toHaveCount(5);
    });
  });
});