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

  it('cadastra os serviços da tabela com preços reduzidos em R$ 5,00', () => {
    const precosEsperados = {
      'srv-barra-jeans': 15,
      'srv-barra-jeans-original': 25,
      'srv-barra-social': 20,
      'srv-barra-vestido': 20,
      'srv-barra-saia': 15,
      'srv-ajuste-cintura': 25,
      'srv-ajuste-lateral-calca': 20,
      'srv-ajuste-lateral-blusa': 15,
      'srv-ajuste-vestido': 35,
      'srv-ajuste-saia': 20,
      'srv-ajuste-mangas': 20,
      'srv-encurtar-manga': 25,
      'srv-ziper': 15,
      'srv-ziper-saia-vestido': 15,
      'srv-pregar-botao': 0,
      'srv-casa-botao': 3,
      'srv-apertar-cintura-vestido': 25,
      'srv-ajuste-alca': 10
    };
    const servicosDaTabela = config.servicos.filter((servico) =>
      Object.prototype.hasOwnProperty.call(precosEsperados, servico.id)
    );

    assert.equal(servicosDaTabela.length, Object.keys(precosEsperados).length);
    for (const servico of servicosDaTabela) {
      assert.equal(config.precos[servico.id], precosEsperados[servico.id], servico.id);
    }

    assert.match(
      servicosDaTabela.find((servico) => servico.id === 'srv-barra-saia').descricao,
      /R\$ 15,00 a R\$ 25,00/
    );
  });
});

describe('contrato HTML <-> JS (index.html, config.js e app.js)', () => {
  const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
  const appPath = path.join(__dirname, '..', 'public', 'app.js');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const appSource = fs.readFileSync(appPath, 'utf8');

  it('index.html referencia apenas IDs de atalho do Hero existentes em config.js', () => {
    const todosIds = new Set([...config.produtos, ...config.servicos].map((i) => i.id));
    const heroIds = [...html.matchAll(
      /data-action-click="adicionarAtalhoHero"\s+data-action-args='\["([^"]+)"\]'/g
    )].map((m) => m[1]);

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

  it('todas as ações declarativas de index.html existem na API pública de criarAplicacao', () => {
    const appApi = criarAplicacao({
      config,
      doc: { getElementById: () => null, querySelector: () => null, addEventListener: () => {} },
      win: {}
    });

    const attrMatches = [...html.matchAll(
      /\bdata-action-(?:click|change|input|submit|error)="([^"]+)"/g
    )];
    assert.ok(attrMatches.length > 0);

    for (const [, actionName] of attrMatches) {
      assert.equal(
        typeof appApi[actionName],
        'function',
        `Ação "${actionName}" em index.html não é exposta por criarAplicacao()`
      );
    }
  });
});
