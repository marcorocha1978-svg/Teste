#!/usr/bin/env python3
"""Build a small, auditable index from the official CMS CSV export.

The CSV is preserved as downloaded in public/sources. This script only indexes
2025–2026 proposals whose primary author can be explicitly associated with the
current official council directory.
"""
from __future__ import annotations

import csv
import json
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = ROOT / "public/sources/proposicoes-oficiais-2026-12-11.csv"
ROSTER_PATH = ROOT / "public/data/vereadores.json"
SOURCE_URL = "https://cmsalvador.sys.inf.br/cl/prop_interna/"
REPORT_TOTALS = {"2025": 2037, "2026": 1750}
CATEGORIES = [
    "Pedidos de melhoria nos bairros",
    "Perguntas e cobranças",
    "Homenagens",
    "Propostas de lei",
    "Outros",
]

# These links are explicit name variants visible in official reports. No
# association is inferred from party, news coverage, or similar names.
AUTHOR_ALIASES = {
    "Aladilce Souza": ["Aladilce"],
    "Eliete Paraguassu": ["Eliete Paraguassu Silva"],
    "Hamilton Assis": ["Professor Hamilton"],
    "Helio Ferreira": ["Hélio Lula Ferreira"],
    "Marta Rodrigues": ["Marta Lula Rodrigues"],
    "Sílvio Humberto": ["Silvio Humberto"],
}

HONOR_TERMS = (
    "parabens", "pesar", "titulo de cidadao", "titulo de cidada", "denominacao",
    "nome de rua", "nome de logradouro", "data comemorativa", "dia municipal",
    "homenagem", "homenagear", "mocao de aplausos", "mocao de congratulacoes",
    "mocao de louvor", "honra ao merito",
)
QUESTION_TERMS = (
    "pedido de informacao", "requerimento de informacao", "requer informacoes",
    "solicita informacoes", "solicitacao de informacoes", "preste informacoes",
    "prestar esclarecimentos", "solicita esclarecimentos", "pedido de esclarecimento",
    "fiscalizacao", "convocacao", "convocar", "cobranca de informacoes",
    "encaminhe copia", "encaminhamento de copia", "prestacao de contas",
)
SERVICE_TERMS = (
    "iluminacao", "luminaria", "lampada", "pavimentacao", "asfaltamento", "asfalto",
    "recapeamento", "tapa buraco", "buraco", "limpeza", "entulho", "residuo",
    "poda", "arborizacao", "drenagem", "bueiro", "alagamento", "sinalizacao",
    "semaforo", "faixa de pedestres", "calcada", "acessibilidade", "requalificacao",
    "reparo", "manutencao", "reforma", "construcao", "instalacao", "implantacao",
    "revitalizacao", "recuperacao", "equipamento publico", "praca", "parque", "quadra",
    "posto de saude", "escola municipal", "coleta de lixo", "abastecimento de agua",
)
REQUEST_TYPE_RULES = [
    ("Iluminação pública", ("iluminacao", "luminaria", "lampada")),
    ("Pavimentação e buracos", ("pavimentacao", "asfaltamento", "asfalto", "recapeamento", "tapa buraco", "buraco")),
    ("Limpeza e resíduos", ("limpeza", "entulho", "residuo", "coleta de lixo")),
    ("Poda e arborização", ("poda", "arborizacao", "arvore")),
    ("Drenagem e alagamentos", ("drenagem", "bueiro", "alagamento")),
    ("Sinalização e trânsito", ("sinalizacao", "semaforo", "faixa de pedestres")),
    ("Calçadas e acessibilidade", ("calcada", "acessibilidade")),
    ("Equipamentos e espaços públicos", ("equipamento publico", "praca", "parque", "quadra", "posto de saude", "escola municipal")),
]
LAW_CODES = {"PLE", "PLC", "PDL", "PEL"}


def normalize(text: str) -> str:
    value = unicodedata.normalize("NFKD", text.casefold())
    value = "".join(ch for ch in value if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9]+", " ", value).strip()


def classify(code: str, text: str) -> tuple[str, str]:
    """Apply one ordered, text/code-only rule to every proposal."""
    clean = normalize(text)
    for term in HONOR_TERMS:
        if term in clean:
            return "Homenagens", f"A ementa contém o termo de homenagem “{term}”."
    if code.upper() in LAW_CODES:
        return "Propostas de lei", f"O código oficial da matéria é {code.upper()}."
    for term in QUESTION_TERMS:
        if term in clean:
            return "Perguntas e cobranças", f"A ementa contém o termo de informação, cobrança ou fiscalização “{term}”."
    if code.upper() == "PIN":
        for term in SERVICE_TERMS:
            if term in clean:
                return "Pedidos de melhoria nos bairros", f"O tipo oficial PIN e o termo de serviço “{term}” aparecem na matéria."
    return "Outros", "A regra baseada no texto e no código oficial não identificou um dos grupos anteriores."


def request_type(text: str) -> str | None:
    clean = normalize(text)
    for label, terms in REQUEST_TYPE_RULES:
        if any(term in clean for term in terms):
            return label
    return None


def create_author_map(members: list[dict]) -> dict[str, str]:
    result: dict[str, str] = {}
    for member in members:
        name = member["name"]
        result[normalize(name)] = name
        for alias in AUTHOR_ALIASES.get(name, []):
            result[normalize(alias)] = name
    return result


def build() -> dict:
    if not CSV_PATH.exists():
        raise FileNotFoundError(f"Arquivo oficial não encontrado: {CSV_PATH}")
    roster = json.loads(ROSTER_PATH.read_text(encoding="utf-8"))
    authors = create_author_map(roster["members"])
    source_rows: dict[str, list[dict]] = {year: [] for year in REPORT_TOTALS}
    all_row_count = 0
    all_ids: set[str] = set()

    with CSV_PATH.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle, delimiter=";")
        required = {"Proposição", "Autor", "Ementa", "Movimentado", "Localização", "Situação"}
        if not required.issubset(set(reader.fieldnames or [])):
            raise ValueError(f"Colunas inesperadas no CSV: {reader.fieldnames}")
        for raw in reader:
            all_row_count += 1
            number = (raw.get("Proposição") or "").strip()
            if number:
                all_ids.add(number)
            year = number.rsplit("/", 1)[-1] if "/" in number else ""
            if year not in source_rows:
                continue
            source_rows[year].append(raw)

    index = {
        "retrievedAt": "2026-12-11",
        "source": SOURCE_URL,
        "directorySource": roster["source"],
        "officialReportSource": "http://45.4.247.157/leg/salvador/LEG_SYS_produtividade_parlamentar_proposicao/",
        "rawExport": "/sources/proposicoes-oficiais-2026-12-11.csv",
        "fullExportRows": all_row_count,
        "fullExportUniqueNumbers": len(all_ids),
        "years": {},
    }
    years_out: dict[str, dict] = {}
    for year, raw_rows in source_rows.items():
        records = []
        by_member: dict[str, list[dict]] = defaultdict(list)
        seen: set[str] = set()
        for raw in raw_rows:
            number = (raw.get("Proposição") or "").strip()
            if not number:
                continue
            if number in seen:
                raise ValueError(f"Número repetido no exportado de {year}: {number}")
            seen.add(number)
            author_original = (raw.get("Autor") or "").strip()
            member = authors.get(normalize(author_original))
            if not member:
                continue
            code = number.split("-", 1)[0].upper()
            title = (raw.get("Ementa") or "").strip()
            category, basis = classify(code, title)
            record = {
                "number": number,
                "year": int(year),
                "member": member,
                "authorOriginal": author_original,
                "code": code,
                "title": title,
                "movementDate": (raw.get("Movimentado") or "").strip(),
                "workflowLocation": (raw.get("Localização") or "").strip(),
                "status": (raw.get("Situação") or "").strip(),
                "category": category,
                "classificationBasis": basis,
                "requestType": request_type(title) if category == "Pedidos de melhoria nos bairros" else None,
                "source": SOURCE_URL,
            }
            records.append(record)
            by_member[member].append(record)

        member_index = {}
        for member in roster["members"]:
            name = member["name"]
            items = by_member.get(name, [])
            counts = Counter(item["category"] for item in items)
            member_index[name] = {
                "matched": bool(items),
                "count": len(items) if items else None,
                "categories": {category: counts.get(category, 0) for category in CATEGORIES},
                "sourceAuthors": sorted({item["authorOriginal"] for item in items}),
            }
        export_count = len(raw_rows)
        report_count = REPORT_TOTALS[year]
        summary = {
            "year": int(year),
            "exportRows": export_count,
            "exportUniqueProposalNumbers": len(seen),
            "officialProductivityReportTotal": report_count,
            "differenceExportMinusReport": export_count - report_count,
            "currentDirectoryMatchedRows": len(records),
            "currentDirectoryMatchedMembers": sum(1 for value in member_index.values() if value["matched"]),
            "records": len(records),
            "members": member_index,
        }
        index["years"][year] = summary
        years_out[year] = {
            "retrievedAt": index["retrievedAt"],
            "source": SOURCE_URL,
            "officialReportSource": index["officialReportSource"],
            "exportYearRowCountAllAuthors": export_count,
            "officialProductivityReportTotal": report_count,
            "differenceExportMinusReport": export_count - report_count,
            "filteredToDirectoryMembers": True,
            "currentDirectoryMatchedRows": len(records),
            "year": int(year),
            "records": records,
        }

    (ROOT / "public/data/propostas-index.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    for year, data in years_out.items():
        (ROOT / f"public/data/proposicoes-{year}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return index


if __name__ == "__main__":
    result = build()
    for year, summary in result["years"].items():
        print(f"{year}: export={summary['exportRows']}, relatório={summary['officialProductivityReportTotal']}, associados={summary['currentDirectoryMatchedRows']}, vereadores associados={summary['currentDirectoryMatchedMembers']}")
    print(f"Exportação integral: {result['fullExportRows']} linhas; números únicos: {result['fullExportUniqueNumbers']}")
