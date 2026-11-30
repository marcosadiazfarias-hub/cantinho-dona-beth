const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const config = require('../public/config.js');
const { criarAplicacao } = require('../public/app.js');

describe('config: dados da empresa e catálogo', () => {
  it('expõe dados oficiais da empresa e registra globalThis.CANTINHO_CONFIG', () => {
    assert.equal(globalThis.CANTINHO_CONFIG, config);
    assert.equal(config.empresa.razaoSocial, '70.242.643 ELIZABETH DIAZ GONCALVES');
    assert.equal(config.empresa.cnpj, '70.242.643/0001-27');
    assert.match(config.empresa.whatsapp, /^55\d{11}$/);
    assert.ok(config.empresa.endereco.includes('Nova Palhoça'));
    assert.equal(config.empresa.horarios.semana.inicioHora, 8);
    assert.equal(config.empresa.horarios.sabado.fimHora, 13);
  });

  it('mantém todos os produtos e serviços com chaves de preço válidas e IDs únicos', () => {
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
});

describe('contrato HTML <-> JS (index.html, config.js e app.js)', () => {
  const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
  const appPath = path.join(__dirname, '..', 'public', 'app.js');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const appSource = fs.readFileSync(appPath, 'utf8');

  it('index.html referencia apenas IDs de atalho do Hero existentes em config.js', () => {
    const todosIds = new Set([...config.produtos, ...config.servicos].map((i) => i.id));
    const heroIds = [...html.matchAll(/adicionarAtalhoHero\('([^']+)'\)/g)].map((m) => m[1]);

    assert.ok(heroIds.length > 0);
    for (const id of heroIds) {
      assert.equal(todosIds.has(id), true, `ID do Hero ausente no catálogo: ${id}`);
    }
  });

  it('todos os IDs buscados via getElementById em app.js existem em index.html', () => {
    const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    const referencedIds = new Set([...appSource.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]));

    assert.ok(referencedIds.size > 0);
    for (const id of referencedIds) {
      assert.equal(htmlIds.has(id), true, `ID "${id}" usado em app.js não encontrado em index.html`);
    }
  });

  it('todos os handlers inline de index.html existem na API pública de criarAplicacao', () => {
    const appApi = criarAplicacao({
      config,
      doc: { getElementById: () => null, querySelector: () => null, addEventListener: () => {} },
      win: {}
    });

    const attrMatches = [...html.matchAll(/\son(?:click|change|input|submit)="([^"]+)"/g)];
    assert.ok(attrMatches.length > 0);

    for (const [, expr] of attrMatches) {
      const fnCalls = [...expr.matchAll(/([a-zA-Z_$][\w$]*)\s*\(/g)].map((m) => m[1]);
      assert.ok(fnCalls.length > 0, `Expressão sem chamada de função: ${expr}`);
      for (const fnName of fnCalls) {
        assert.equal(
          typeof appApi[fnName],
          'function',
          `Handler inline "${fnName}" em index.html não é exposto por criarAplicacao()`
        );
      }
    }
  });
});
