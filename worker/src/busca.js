// Busca na base do Leo: mesma lógica de casamento da página (index.html),
// para que a IA receba só os trechos que de fato tratam da pergunta.

const STOP = {};
('a o e de da do das dos em no na nos nas um uma uns umas para por pelo pela com sem que se ao aos as os meu minha seu sua eu voce como quando onde qual quais quanto quanta e isso esse essa este esta ja mais muito sobre entre ser sao foi vai vou tem ter pode podem devo deve preciso quero saber explica me diz fala')
  .split(' ').forEach((w) => { STOP[w] = true; });

const SYN = {
  taxa: 'aliquota', comeca: 'inicio', comecar: 'inicio', inicia: 'inicio', iniciar: 'inicio',
  acaba: 'extinto', acabar: 'extinto', termina: 'extinto', imposto: 'tributo', impostos: 'tributo',
  tributos: 'tributo', pagar: 'pagamento', pago: 'pagamento', empresa: 'contribuinte', empresas: 'contribuinte'
};

export function normalize(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function tokens(s) {
  return normalize(s).replace(/[^a-z0-9%.,/]+/g, ' ').split(' ')
    .map((w) => SYN[w] || w)
    .filter((w) => w && !STOP[w])
    .map((w) => {
      if (w.length > 4 && w.slice(-3) === 'oes') return w.slice(0, -3) + 'ao';
      if (w.length > 3 && w.slice(-1) === 's') return w.slice(0, -1);
      return w;
    });
}

export function criarBusca(entradas) {
  const idf = {};
  for (const e of entradas) {
    const seen = {};
    for (const k of e.keys) for (const t of tokens(k)) seen[t] = true;
    for (const t of Object.keys(seen)) idf[t] = (idf[t] || 0) + 1;
  }
  for (const t of Object.keys(idf)) idf[t] = Math.log(1 + entradas.length / idf[t]);

  // Pontua também pelas palavras do próprio texto da resposta (peso menor),
  // porque a pergunta que chega aqui é justamente a que não casou com as
  // chaves na página.
  const textoTokens = entradas.map((e) => new Set(tokens(e.a + ' ' + e.p + ' ' + e.formal)));

  return function buscar(pergunta, { max = 3, minimo = 12 } = {}) {
    const q = ' ' + normalize(pergunta) + ' ';
    const qTokens = new Set(tokens(pergunta));
    const pontos = entradas.map((e, i) => {
      let score = 0;
      const seen = new Set();
      for (const key of e.keys) {
        const nk = normalize(key);
        if (q.includes(nk)) score += 8 + nk.split(' ').length * 5;
        for (const t of tokens(key)) {
          if (qTokens.has(t) && !seen.has(t)) { seen.add(t); score += 2 + (idf[t] || 1) * 2; }
        }
      }
      // Sem nenhuma palavra das chaves, o trecho não conta: palavra solta do
      // texto ("receita" de bolo) não basta para acionar a IA.
      if (!seen.size) return { entrada: e, score: 0 };
      for (const t of qTokens) {
        if (!seen.has(t) && textoTokens[i].has(t)) score += 1 + (idf[t] || 0.5);
      }
      return { entrada: e, score };
    });
    return pontos
      .filter((p) => p.score >= minimo)
      .sort((a, b) => b.score - a.score)
      .slice(0, max);
  };
}
