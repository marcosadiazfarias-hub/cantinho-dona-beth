const { test, expect } = require('@playwright/test');

async function dismissInauguracao(page) {
  const modal = page.locator('#inauguracao-modal');
  if (await modal.isVisible()) {
    await modal.getByRole('button', { name: 'Que alegria!' }).click();
  }
}

test('navigation, service search and order actions work in the selected browser engine', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await dismissInauguracao(page);
  await expect(page).toHaveTitle(/Cantinho da Dona Beth/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');

  await page.getByRole('link', { name: 'Contato' }).first().click();
  await expect(page).toHaveURL(/#contato$/);

  await page.getByLabel('Buscar atividade complementar por nome ou categoria').fill('barra');
  await expect(page.locator('#servicos-grid')).toContainText('Barra Simples de Calça');
  await expect(page.locator('#servicos-grid')).not.toContainText('Ajuste de Cintura / Cós');

  await page.getByRole('button', { name: 'Limpar' }).click();
  await page.locator('#quick-add-select').selectOption('srv-barra-jeans');
  await page.getByRole('button', { name: 'Incluir na Lista' }).click();
  await expect(page.locator('#cart-items-container')).toContainText('Barra Simples de Calça');
});

test('strict CSP loads the local Tailwind stylesheet without inline-code violations', async ({ page }) => {
  const cspViolations = [];
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) cspViolations.push(message.text());
  });

  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  const headers = response.headers();
  expect(headers['content-security-policy']).toContain("script-src 'self'");
  expect(headers['content-security-policy']).toContain("script-src-attr 'none'");
  expect(headers['content-security-policy']).not.toContain('unsafe-inline');

  const stylesheetResponse = await page.request.get('/tailwind.css');
  expect(stylesheetResponse.ok()).toBe(true);
  await expect(page.locator('#servicos-grid article').first()).toBeVisible();
  expect(cspViolations).toEqual([]);
});
