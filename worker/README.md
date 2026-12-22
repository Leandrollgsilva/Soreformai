# Worker `leo-soreformai` — IA ao vivo do Leo

Versão de teste. Nada aqui está publicado até o Leandro seguir os passos abaixo.

## Como funciona

1. A página tenta primeiro a base fixa do Leo (bloco `KB` do `index.html`).
   Se a pergunta casa com segurança, a resposta sai na hora e nada vai para a IA.
2. Se não casa, a página manda a pergunta para este Worker, já sem CPF, CNPJ,
   e-mail ou celular.
3. O Worker busca na cópia da base (`src/base.json`) os até 3 trechos que
   tratam da pergunta. Sem trecho relevante, devolve `{erro}` sem chamar a IA.
4. O Gemini recebe só esses trechos e a pergunta. Ele precisa dizer quais
   trechos usou. As normas exibidas vêm desses trechos, não do texto da IA.
5. Se a resposta citar artigo, lei, percentual, data ou ano que não está nos
   trechos usados, ela é descartada e a página diz que não encontrou.
6. Qualquer falha (cota do plano gratuito, demora, erro) cai na resposta
   honesta da página. O Oráculo nunca quebra.

Regras extras dos termos do plano gratuito do Gemini:

- Visitantes do Espaço Econômico Europeu, Suíça e Reino Unido não usam a IA;
  ficam só com a base da página.
- No plano gratuito o Google pode usar e ler as perguntas. Por isso a página
  avisa para não digitar dados pessoais nem de clientes, e o Worker apaga CPF,
  CNPJ, e-mail e celular antes de enviar.

## Atualizar a base da IA

Sempre que a base do `index.html` mudar:

```
node ferramentas/exportar_base_worker.mjs
```

## Testes (sem chamar o Gemini)

```
node --test worker/test/teste.mjs
```

## Passo a passo do Leandro (cerca de 15 minutos)

A chave nunca vai no chat, no código nem na página.

1. **Chave do Gemini:** entre em https://aistudio.google.com com a conta
   Google que vai cuidar do portal, abra **Get API key** e crie uma chave.
   **Não ative o faturamento** nesse projeto: sem faturamento, quando a cota
   gratuita acaba a IA só para, sem cobrar nada. Na página de limites do
   projeto, anote quantas perguntas por dia o Flash-Lite permite.
2. **Conta Cloudflare:** crie uma conta gratuita em https://dash.cloudflare.com
   (não precisa de cartão).
3. **Publicar o Worker:** no computador, dentro da pasta `worker` do
   repositório, rode `npx wrangler login` e depois `npx wrangler deploy`.
   (Se preferir, o Claude ou o Muse fazem este passo com você.)
4. **Guardar a chave:** rode `npx wrangler secret put GEMINI_API_KEY` e cole a
   chave quando o terminal pedir. Ou, no painel da Cloudflare: Workers &
   Pages → leo-soreformai → Settings → Variables and Secrets → Add → tipo
   Secret, nome `GEMINI_API_KEY`.
5. **Endereço:** o deploy mostra o endereço do Worker
   (`https://leo-soreformai.<sua-conta>.workers.dev`). Se for diferente de
   `https://leo-soreformai.silvallg.workers.dev`, ajuste `LEO_AI_URL` no
   `index.html`.

Antes de publicar no domínio: testar as 50 perguntas reais combinadas e conferir
as respostas da IA com o Leandro.
