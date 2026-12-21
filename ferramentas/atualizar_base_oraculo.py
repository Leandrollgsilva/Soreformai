"""Atualiza a base do Oráculo (index.html) a partir da planilha da base curada.

Uso:
    python3 ferramentas/atualizar_base_oraculo.py caminho/oraculo-base-curada-vX.xlsx "vX (dd/mm/aaaa)"

Lê a aba "Base curada" (colunas ID, Tema, Pergunta, Resposta curta, Fonte legal,
Link oficial, Vigência, Público, Natureza, Nota, Conferido em) e troca os blocos
BASE_VERSAO e BASE do index.html. Não altera mais nada da página.
Requer: pip install openpyxl
"""
import json
import re
import sys
from pathlib import Path

import openpyxl

CAMPOS = ['id', 'tema', 'pergunta', 'resposta', 'fonte', 'link',
          'vigencia', 'publico', 'natureza', 'nota', 'conferido']
SAIDA = ['id', 'tema', 'pergunta', 'resposta', 'fonte', 'link',
         'vigencia', 'natureza', 'nota', 'conferido']


def main(xlsx, versao):
    ws = openpyxl.load_workbook(xlsx)['Base curada']
    linhas = list(ws.iter_rows(values_only=True))[1:]
    base = []
    for r in linhas:
        if not r[0]:
            continue
        item = dict(zip(CAMPOS, [('' if v is None else str(v)) for v in r]))
        if not item['link'].startswith('https://'):
            sys.exit(f"{item['id']}: link oficial precisa começar com https://")
        base.append({k: item[k] for k in SAIDA})
    js = json.dumps(base, ensure_ascii=False, indent=1).replace('</', '<\\/')
    html_path = Path(__file__).resolve().parent.parent / 'index.html'
    html = html_path.read_text(encoding='utf-8')
    html, n1 = re.subn(r"var BASE_VERSAO = '[^']*';",
                       lambda m: "var BASE_VERSAO = " + json.dumps(versao, ensure_ascii=False).replace('"', "'") + ";", html)
    html, n2 = re.subn(r"var BASE = \[.*?\n\];", lambda m: 'var BASE = ' + js + ';', html, flags=re.S)
    if n1 != 1 or n2 != 1:
        sys.exit('Não achei os blocos BASE_VERSAO/BASE no index.html')
    html_path.write_text(html, encoding='utf-8')
    print(f'{len(base)} respostas gravadas ({versao}).')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
