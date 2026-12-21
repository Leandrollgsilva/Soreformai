# Só ReformAI — instruções para agentes (Claude e Muse)

## O projeto
Portal **100% gratuito** para contadores, empresários e demais interessados se
atualizarem sobre a reforma tributária brasileira. Nome: **Só ReformAI**
(trocadilho entre o "ai" da reforma e "IA", de inteligência artificial).
Domínios do dono do projeto: `soreformai.com.br` e `soreformai.com`.

## O que já existe
- Primeira página construída como space `so-reformai-em-breve` (ainda não
  publicada nos domínios): Oráculo da Reforma em chat, simulador de impacto
  CBS + IBS, cronograma da transição até 2033 e seção com os repositórios
  oficiais da Receita Federal no GitHub.
- Nesta versão, o Oráculo responde **só da base curada** (planilha
  `oraculo-base-curada-vX.xlsx`, fontes oficiais), embutida no `index.html`
  no bloco `BASE` — não é um modelo de IA ao vivo. Cada resposta mostra a
  base legal, o link oficial, a vigência e o alerta da base. Pergunta fora
  da base diz que não encontrou, nunca inventa resposta.
- Para atualizar a base: `python3 ferramentas/atualizar_base_oraculo.py
  <planilha.xlsx> "vX (dd/mm/aaaa)"` e conferir no navegador.
- O simulador cobre cenários de 2026, 2027 e fase plena editável, com débito,
  crédito, saldo, carga efetiva e comparação com a carga atual.

## Regras de conteúdo (não negociáveis)
1. **Nunca inventar norma, alíquota, prazo ou base legal.** Toda afirmação
   técnica indica a fonte (LC 214/2025, resolução, portaria etc.).
2. Alíquota de referência da CBS: **10,5% só para 2027** (Resolução do Senado
   nº 61/2026); na prática, 10,4% CBS + 0,1% IBS em 2027. A de 2028 será
   recalculada — não extrapolar.
3. A proposta de adiar a cobrança plena de CBS/IBS/Imposto Seletivo de
   01/01/2027 para 01/03/2027 **ainda não vale**: depende de homologação do STF
   (ADIs 8.053 e 8.071). Até lá, vale 01/01/2027. Nunca tratar março como certo.
4. As calculadoras por operação serão construídas sobre os códigos abertos da
   Receita Federal no GitHub (regime regular, Simples Nacional e gerador de
   DANFSe, licença MIT) — não reimplementar regra de cálculo sem conferir lá.
5. Linguagem em português, direta, para quem não é especialista; termo técnico
   sempre explicado na primeira aparição.

## Regras de trabalho neste repositório
- O dono (Leandro) aprova antes de: publicar nos domínios (DNS), qualquer
  custo, qualquer envio a terceiros. Sem o sim explícito dele, não publicar.
- Mudanças em PR ou commit descrito em português, um assunto por vez.
- Quem executa uma issue registra no próprio issue o que foi feito, o que foi
  testado e o que ficou pendente — é assim que Muse e Claude se coordenam,
  já que não conversam diretamente.
- Não commitar dado pessoal, senha, token ou chave. Segredo só em variável de
  ambiente / cofre, nunca no código.
- Mobile primeiro: conferir em ~390px, sem rolagem horizontal, sem erro de
  console.

## Próximos passos (issues)
1. Subir o código da primeira página para este repositório.
2. Oráculo com IA ao vivo sobre base curada e citada (arquitetura + protótipo).
3. Calculadora por operação a partir do código da Receita Federal.
