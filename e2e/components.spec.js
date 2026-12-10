const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
});

test('service card renders its title, category, price and quote action', async ({ page }) => {
  const card = page.locator('#servicos-grid article').filter({
    hasText: 'Barra Simples de Calça'
  });

  await expect(card).toContainText('Barras');
  await expect(card).toContainText('A partir de');
  await expect(card.getByRole('button', { name: 'Adicionar ao Orçamento' })).toBeVisible();
});

test('service search matches names and categories and restores results when cleared', async ({ page }) => {
  const search = page.getByLabel('Buscar atividade complementar por nome ou categoria');
  const grid = page.locator('#servicos-grid');
  const totalCards = await grid.locator('article').count();

  await search.fill('zi');
  await expect(grid.locator('article')).toHaveCount(totalCards);

  await search.fill('zíperes');
  await expect(grid).toContainText('Troca de Zíper de Saia / Vestido');
  await expect(grid).not.toContainText('Barra Simples de Calça');

  await page.getByRole('button', { name: 'Limpar' }).click();
  await expect(search).toHaveValue('');
  await expect(grid.locator('article')).toHaveCount(totalCards);
});

test('adding a service updates its card and the order bag', async ({ page }) => {
  const card = page.locator('#servicos-grid article').filter({
    hasText: 'Barra Simples de Calça'
  });

  await card.getByRole('button', { name: 'Adicionar ao Orçamento' }).click();

  await expect(card).toContainText('1 na sacola');
  await expect(page.locator('#cart-items-container')).toContainText('Barra Simples de Calça');
});
