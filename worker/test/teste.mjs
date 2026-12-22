// Testes do Worker sem chamar o Gemini: a IA é substituída por respostas
// fixas, para conferir a busca, as travas e o contrato com a página.
// Uso: node --test worker/test/teste.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { responder, mascararDados, numerosForaDosTrechos } from '../src/index.js';

const env = { GEMINI_API_KEY: 'chave-de-teste' };
const iaFixa = (saida) => async (_env, _pergunta, trechos) =>
  ({ saida: typeof saida === 'function' ? saida(trechos) : saida });

test('pergunta fora do tema não chega à IA', async () => {
  let chamou = false;
  const r = await responder('qual a receita de bolo de cenoura com cobertura', false, env, async () => { chamou = true; return {}; });
  assert.deepEqual(r, { erro: 'sem_trecho' });
  assert.equal(chamou, false);
});

test('pergunta do tema recebe trechos da base e normas da própria base', async () => {
  let recebidos = [];
  const r = await responder('quem compra de fornecedor do simples nacional aproveita crédito integral?', false, env,
    iaFixa((trechos) => {
      recebidos = trechos.map((t) => t.entrada);
      return { sem_base: false, resposta: 'Depende de como o fornecedor recolhe o IBS e a CBS.', trechos_usados: [recebidos[0].id] };
    }));
  assert.ok(recebidos.length >= 1 && recebidos.length <= 3);
  assert.ok(recebidos.some((e) => /Simples/i.test(e.a)), 'deveria trazer a resposta do Simples');
  assert.equal(r.resposta, 'Depende de como o fornecedor recolhe o IBS e a CBS.');
  assert.deepEqual(r.normas, [recebidos[0].refs]);
  assert.match(r.base, /\d{2}\/\d{2}\/\d{4}/);
});

test('IA que cita artigo fora dos trechos tem a resposta derrubada', async () => {
  const r = await responder('como funciona o crédito nas compras', false, env,
    iaFixa((t) => ({ sem_base: false, resposta: 'O crédito está no art. 999 da LC 214/2025.', trechos_usados: [t[0].entrada.id] })));
  assert.deepEqual(r, { erro: 'fora_da_base' });
});

test('IA que inventa percentual tem a resposta derrubada', async () => {
  const r = await responder('como funciona o crédito nas compras', false, env,
    iaFixa((t) => ({ sem_base: false, resposta: 'O crédito é limitado a 37% do débito.', trechos_usados: [t[0].entrada.id] })));
  assert.deepEqual(r, { erro: 'fora_da_base' });
});

test('IA que não aponta trecho válido não responde', async () => {
  const r = await responder('como funciona o crédito nas compras', false, env,
    iaFixa({ sem_base: false, resposta: 'Há crédito nas compras.', trechos_usados: ['T9999'] }));
  assert.deepEqual(r, { erro: 'sem_citacao' });
});

test('IA que diz não ter base vira "não encontrei"', async () => {
  const r = await responder('como funciona o crédito nas compras', false, env,
    iaFixa({ sem_base: true, resposta: '', trechos_usados: [] }));
  assert.deepEqual(r, { erro: 'sem_trecho' });
});

test('números que estão nos trechos passam', () => {
  const fonte = 'LC 214/2025, arts. 47 e seguintes. Alíquota de 10,5% em 2027. ADIs 8.053 e 8.071.';
  assert.deepEqual(numerosForaDosTrechos('Pelo art. 47 da LC 214/2025, em 2027 a alíquota é 10,5%; ver ADI 8.053.', fonte), []);
});

test('CPF, CNPJ, e-mail e celular são apagados; datas e anos ficam', () => {
  const t = mascararDados('CPF 123.456.789-09, CNPJ 12.345.678/0001-90, fulano@x.com.br, (11) 91234-5678, transição 2026-2033 e 01/01/2027');
  assert.ok(!/123\.456|12\.345|fulano|91234/.test(t), t);
  assert.match(t, /2026-2033/);
  assert.match(t, /01\/01\/2027/);
});

function pedido({ metodo = 'POST', origem = 'https://soreformai.com.br', pais = 'BR', corpo } = {}) {
  const req = new Request('https://leo.exemplo/', {
    method: metodo,
    headers: { Origin: origem, 'Content-Type': 'application/json' },
    body: metodo === 'POST' ? JSON.stringify(corpo || { pergunta: 'receita de bolo de cenoura', formal: false }) : undefined
  });
  Object.defineProperty(req, 'cf', { value: { country: pais } });
  return req;
}

test('site de fora da lista é recusado', async () => {
  const r = await worker.fetch(pedido({ origem: 'https://outro-site.com' }), env);
  assert.equal(r.status, 403);
});

test('visitante da Europa fica só com a base da página', async () => {
  const r = await worker.fetch(pedido({ pais: 'PT' }), env);
  assert.deepEqual(await r.json(), { erro: 'regiao' });
});

test('sem chave configurada, responde erro e a página cai na base', async () => {
  const r = await worker.fetch(pedido(), {});
  assert.equal(r.status, 503);
  assert.deepEqual(await r.json(), { erro: 'sem_chave' });
});

test('limite por visitante devolve 429', async () => {
  const r = await worker.fetch(pedido(), { ...env, LIMITE: { limit: async () => ({ success: false }) } });
  assert.equal(r.status, 429);
});

test('pré-checagem CORS libera só o domínio do portal', async () => {
  const ok = await worker.fetch(pedido({ metodo: 'OPTIONS' }), env);
  assert.equal(ok.headers.get('Access-Control-Allow-Origin'), 'https://soreformai.com.br');
  const nao = await worker.fetch(pedido({ metodo: 'OPTIONS', origem: 'https://outro-site.com' }), env);
  assert.equal(nao.headers.get('Access-Control-Allow-Origin'), null);
});

test('pergunta fora do tema pelo Worker não chama a IA nem a internet', async () => {
  const original = globalThis.fetch;
  let saiu = false;
  globalThis.fetch = async () => { saiu = true; throw new Error('não deveria sair'); };
  try {
    const r = await worker.fetch(pedido(), env);
    assert.deepEqual(await r.json(), { erro: 'sem_trecho' });
    assert.equal(saiu, false);
  } finally {
    globalThis.fetch = original;
  }
});

test('o pedido ao Gemini leva só os trechos e a pergunta mascarada', async () => {
  const original = globalThis.fetch;
  let enviado = null;
  globalThis.fetch = async (url, opts) => {
    enviado = { url: String(url), opts, corpo: JSON.parse(opts.body) };
    const saida = { sem_base: false, resposta: 'Há crédito nas compras.', trechos_usados: ['T5'] };
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(saida) }] } }] }), { status: 200 });
  };
  try {
    const r = await worker.fetch(pedido({ corpo: { pergunta: 'meu CPF é 123.456.789-09, como funciona o crédito nas compras?' } }), env);
    const dados = await r.json();
    assert.match(enviado.url, /generativelanguage\.googleapis\.com/);
    assert.equal(enviado.opts.headers['x-goog-api-key'], 'chave-de-teste');
    const texto = JSON.stringify(enviado.corpo);
    assert.ok(!texto.includes('123.456.789-09'), 'CPF não pode sair');
    const qtdTrechos = (enviado.corpo.systemInstruction.parts[0].text.match(/^\[T\d+\]$/gm) || []).length;
    assert.ok(qtdTrechos >= 1 && qtdTrechos <= 3, `trechos enviados: ${qtdTrechos}`);
    assert.ok(dados.resposta || dados.erro);
  } finally {
    globalThis.fetch = original;
  }
});
