import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.build_proposals import classify, request_type


class ClassificationTests(unittest.TestCase):
    def test_homage_precedes_formal_bill_code(self):
        self.assertEqual(classify("PLE", "Projeto para denominação de rua em homenagem a Maria")[0], "Homenagens")

    def test_bill_uses_official_code(self):
        self.assertEqual(classify("PLE", "Cria uma regra municipal sobre uso de espaços")[0], "Propostas de lei")

    def test_questions_and_charges_require_explicit_text(self):
        self.assertEqual(classify("REP", "Requer informações sobre contrato de iluminação")[0], "Perguntas e cobranças")

    def test_pin_with_public_service_term(self):
        self.assertEqual(classify("PIN", "Solicita pavimentação da Rua das Flores")[0], "Pedidos de melhoria nos bairros")

    def test_unmatched_record_goes_to_other(self):
        self.assertEqual(classify("PRE", "Tramitação administrativa de matéria sem assunto especial")[0], "Outros")

    def test_request_subtype_is_deterministic(self):
        self.assertEqual(request_type("Solicita iluminação e troca de lâmpadas"), "Iluminação pública")
        self.assertIsNone(request_type("Texto sem serviço reconhecido"))


if __name__ == "__main__":
    unittest.main()
