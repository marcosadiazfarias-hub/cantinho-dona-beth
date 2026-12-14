const { test, expect } = require('@playwright/test');

async function dismissInauguracao(page) {
  const modal = page.locator('#inauguracao-modal');
  if (await modal.isVisible()) {
    await modal.getByRole('button', { name: 'Que alegria!' }).click();
  }
}

test('customer prepares a repair quote and opens its WhatsApp message', async ({ page }) => {
  const mockWhatsApp = (route) => route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!doctype html><title>WhatsApp test double</title>'
    });
  await page.context().route('https://wa.me/**', mockWhatsApp);
  await page.context().route('https://api.whatsapp.com/**', mockWhatsApp);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await dismissInauguracao(page);

  await page.locator('#quick-add-select').selectOption('srv-ajuste-alca');
  await page.getByRole('button', { name: 'Incluir na Lista' }).click();
  await page.locator('#cliente-nome').fill('Cliente de teste');
  await page.locator('#pedido-observacoes').fill('Ajustar a alça de um vestido.');
  await page.locator('input[name="tipo-pedido"][value="Orçamento de Reparos / Costura"]').check({
    force: true
  });

  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Enviar Pedido / Orçamento no WhatsApp' }).click();
  const popup = await popupPromise;

  await expect(page.locator('#order-modal')).toBeVisible();
  await expect(page.locator('#modal-order-summary')).toContainText('Cliente de teste');
  await expect(page.locator('#modal-order-summary')).toContainText('Ajuste de Alça');
  await expect(popup).toHaveURL(/https:\/\/wa\.me\/5548988044370\?/);
  expect(new URL(popup.url()).searchParams.get('text')).toContain('Ajustar a alça de um vestido.');
  await popup.close();
});

test('required customer name is validated before opening WhatsApp', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await dismissInauguracao(page);
  await page.locator('#pedido-observacoes').fill('Consultar disponibilidade de linhas.');

  await page.getByRole('button', { name: 'Enviar Pedido / Orçamento no WhatsApp' }).click();

  await expect(page.locator('#cliente-nome')).toBeFocused();
  await expect(page.locator('#order-modal')).toBeHidden();
});
