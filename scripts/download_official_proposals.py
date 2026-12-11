#!/usr/bin/env python3
"""Download the CSV using the official Scriptcase export form (read-only).

Requires: requests, beautifulsoup4. No login or credentials are used.
"""
from __future__ import annotations

import argparse
import re
from datetime import date
from pathlib import Path
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

URL = "https://cmsalvador.sys.inf.br/cl/prop_interna/"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", help="Caminho de saída (padrão: public/sources com a data de hoje)")
    args = parser.parse_args()

    session = requests.Session()
    page = session.get(URL, timeout=40)
    page.raise_for_status()
    soup = BeautifulSoup(page.content, "html.parser")
    form = soup.find("form", attrs={"name": "Fexport"})
    if form is None:
        raise RuntimeError("O formulário Fexport não foi encontrado na página oficial.")

    payload = {
        field.get("name"): field.get("value", "")
        for field in form.select("input")
        if field.get("name")
    }
    payload.update({
        "nmgp_opcao": "csv",
        "SC_module_export": "grid",
        "nm_delim_line": "1",  # CRLF
        "nm_delim_col": "1",   # ponto e vírgula
        "nm_delim_dados": "1", # aspas
        "nm_label_csv": "S",
    })
    export_url = urljoin(page.url, form.get("action") or "./")
    response = session.post(export_url, data=payload, headers={"Referer": page.url}, timeout=90)
    response.raise_for_status()
    redirect = re.search(r"window\.location\s*=\s*['\"]([^'\"]+\.csv)['\"]", response.text, re.I)
    if not redirect:
        raise RuntimeError("A resposta oficial não informou o arquivo CSV temporário.")

    csv_response = session.get(urljoin(page.url, redirect.group(1)), timeout=120)
    csv_response.raise_for_status()
    if "text/csv" not in csv_response.headers.get("Content-Type", "").lower():
        raise RuntimeError(f"A resposta não parece CSV: {csv_response.headers.get('Content-Type')}")
    if "Proposi\u00e7\u00e3o".encode("utf-8") not in csv_response.content[:1000]:
        raise RuntimeError("O cabeçalho oficial esperado não foi encontrado no arquivo.")

    output = Path(args.output) if args.output else Path(__file__).resolve().parents[1] / "public/sources" / f"proposicoes-oficiais-{date.today().isoformat()}.csv"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(csv_response.content)
    print(f"CSV oficial salvo em {output} ({len(csv_response.content):,} bytes)")
    print(f"Fonte: {URL}")


if __name__ == "__main__":
    main()
