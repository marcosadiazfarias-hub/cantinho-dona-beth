const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');

describe('configuração Android do Cantinho da Dona Beth', () => {
  it('usa o identificador, nome e diretório web configurados', () => {
    const config = JSON.parse(fs.readFileSync(path.join(rootDir, 'capacitor.config.json'), 'utf8'));

    assert.equal(config.appId, 'br.com.cantinhodonabeth');
    assert.equal(config.appName, 'Cantinho da Dona Beth');
    assert.equal(config.webDir, 'www');
  });

  it('empacota os arquivos essenciais da aplicação web', () => {
    for (const fileName of ['index.html', 'app.js', 'config.js', 'style.css', 'tailwind.css']) {
      assert.ok(fs.existsSync(path.join(rootDir, 'www', fileName)), `${fileName} não encontrado`);
    }
  });

  it('carrega os scripts oficiais na ordem correta', () => {
    const html = fs.readFileSync(path.join(rootDir, 'www', 'index.html'), 'utf8');

    assert.ok(html.includes('<script src="./config.js"></script>'));
    assert.ok(html.includes('<script src="./app.js"></script>'));
    assert.ok(
      html.indexOf('<script src="./config.js"></script>') <
      html.indexOf('<script src="./app.js"></script>')
    );
  });

  it('permite navegação ao WhatsApp e declara os pacotes suportados', () => {
    const manifest = fs.readFileSync(
      path.join(rootDir, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'),
      'utf8'
    );

    assert.match(manifest, /android\.permission\.INTERNET/);
    assert.match(manifest, /com\.whatsapp/);
    assert.match(manifest, /com\.whatsapp\.w4b/);
  });

  it('mantém o nome e o identificador de pacote Android oficiais', () => {
    const strings = fs.readFileSync(
      path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml'),
      'utf8'
    );

    assert.match(strings, /<string name="app_name">Cantinho da Dona Beth<\/string>/);
    assert.match(strings, /<string name="package_name">br\.com\.cantinhodonabeth<\/string>/);
  });
});
