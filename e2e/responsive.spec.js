const { test, expect } = require('@playwright/test');

const viewports = [
  { width: 320, height: 800 },
  { width: 375, height: 812 },
  { width: 640, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 900 },
  { width: 1440, height: 1000 }
];

test('page and quick-add controls fit common mobile, tablet and desktop widths', async ({ page }) => {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const dimensions = await page.evaluate(() => {
      const documentWidth = document.documentElement.clientWidth;
      const pageWidth = document.documentElement.scrollWidth;
      const rowElement = document.querySelector('#quick-add-select').parentElement;
      const select = document.querySelector('#quick-add-select').getBoundingClientRect();
      const row = rowElement.getBoundingClientRect();
      const button = rowElement.querySelector('button').getBoundingClientRect();
      const overlaps = select.left < button.right
        && button.left < select.right
        && select.top < button.bottom
        && button.top < select.bottom;

      return {
        documentWidth,
        pageWidth,
        rowLeft: row.left,
        rowRight: row.right,
        selectLeft: select.left,
        selectRight: select.right,
        buttonLeft: button.left,
        buttonRight: button.right,
        overlaps
      };
    });

    expect(dimensions.pageWidth, `horizontal page overflow at ${viewport.width}px`).toBeLessThanOrEqual(
      dimensions.documentWidth
    );
    expect(dimensions.selectLeft).toBeGreaterThanOrEqual(dimensions.rowLeft - 1);
    expect(dimensions.selectRight).toBeLessThanOrEqual(dimensions.rowRight + 1);
    expect(dimensions.buttonLeft).toBeGreaterThanOrEqual(dimensions.rowLeft - 1);
    expect(dimensions.buttonRight).toBeLessThanOrEqual(dimensions.rowRight + 1);
    expect(dimensions.overlaps).toBe(false);
  }
});
