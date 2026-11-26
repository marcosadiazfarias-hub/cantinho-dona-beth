const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const config = require('../public/config.js');

test('config expõe dados oficiais da empresa e registra globalThis.CANTINHO_CONFIG', () => {
  assert.equal(globalThis.CANTINHO_CONFIG, config);
  assert.equal(config.empresa.razaoSocial, '70.242.643 ELIZABETH DIAZ GONCALVES');
  assert.equal(config.empresa.cnpj, '70.242.643/0001-27');
  assert.match(config.empresa.whatsapp, /^55\d{11}$/);
  assert.ok(config.empresa.endereco.includes('Nova Palhoça'));
  assert.equal(config.empresa.horarios.semana.inicioHora, 8);
  assert.equal(config.empresa.horarios.sabado.fimHora, 13);
});

test('config mantém todos os produtos e serviços com chaves de preço válidas e IDs únicos', () => {
  const todos = [...config.produtos, ...config.servicos];
  assert.ok(config.produtos.length >= 6);
  assert.ok(config.servicos.length >= 6);

  const ids = new Set();
  for (const item of todos) {
    assert.ok(item.id && typeof item.id === 'string');
    assert.equal(ids.has(item.id), false, `ID duplicado: ${item.id}`);
    ids.add(item.id);

    assert.equal(
      Object.prototype.hasOwnProperty.call(config.precos, item.id),
      true,
      `Falta chave de preço para ${item.id}`
    );

    const preco = config.precos[item.id];
    assert.ok(
      preco === null || (typeof preco === 'number' && Number.isFinite(preco) && preco >= 0),
      `Preço inválido para ${item.id}: ${preco}`
    );
  }
});

test('index.html referencia apenas IDs de atalho do Hero existentes em config.js', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const todosIds = new Set([...config.produtos, ...config.servicos].map((i) => i.id));
  const heroIds = [...html.matchAll(/adicionarAtalhoHero\('([^']+)'\)/g)].map((m) => m[1]);

  assert.ok(heroIds.length > 0);
  for (const id of heroIds) {
    assert.equal(todosIds.has(id), true, `ID do Hero ausente no catálogo: ${id}`);
  }
});
