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
      'srv-pregar-botao': 5,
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
    assert.match(
      servicosDaTabela.find((servico) => servico.id === 'srv-pregar-botao').descricao,
      /R\$ 5,00 a R\$ 10,00/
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

describe('indexação Google e Meta (SEO, Open Graph, robots.txt e sitemap.xml)', () => {
  const publicDir = path.join(__dirname, '..', 'public');
  const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');

  it('index.html contém meta tags de indexação Google, Open Graph (Meta) e Twitter Card', () => {
    assert.match(html, /<meta\s+name="robots"\s+content="index,\s*follow/i);
    assert.match(html, /<meta\s+name="googlebot"\s+content="index,\s*follow"/i);
    assert.match(html, /<link\s+rel="canonical"\s+href="https:\/\/cantinhodadonabeth\.web\.app\/"/i);
    assert.match(html, /<meta\s+property="og:locale"\s+content="pt_BR"/i);
    assert.match(html, /<meta\s+property="og:url"\s+content="https:\/\/cantinhodadonabeth\.web\.app\/"/i);
    assert.match(html, /<meta\s+property="og:image"\s+content="https:\/\/cantinhodadonabeth\.web\.app\/assets\/logo-beth\.jpg"/i);
    assert.match(html, /<meta\s+name="twitter:card"\s+content="summary_large_image"/i);
  });

  it('index.html contém JSON-LD LocalBusiness válido alinhado com config.js', () => {
    const match = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
    assert.ok(match, 'Bloco JSON-LD ausente em index.html');
    const schema = JSON.parse(match[1]);

    assert.equal(schema['@type'], 'LocalBusiness');
    assert.equal(schema.legalName, config.empresa.razaoSocial);
    assert.equal(schema.address.addressLocality, 'Palhoça');
    assert.equal(schema.address.addressRegion, 'SC');
    assert.equal(schema.openingHoursSpecification.length, 2);
  });

  it('robots.txt e sitemap.xml existem em public/ e apontam para a URL canônica', () => {
    const robots = fs.readFileSync(path.join(publicDir, 'robots.txt'), 'utf8');
    const sitemap = fs.readFileSync(path.join(publicDir, 'sitemap.xml'), 'utf8');

    assert.match(robots, /User-agent:\s*\*/);
    assert.match(robots, /Allow:\s*\//);
    assert.match(robots, /Sitemap:\s*https:\/\/cantinhodadonabeth\.web\.app\/sitemap\.xml/);
    assert.match(sitemap, /<loc>https:\/\/cantinhodadonabeth\.web\.app\/<\/loc>/);
  });
});
