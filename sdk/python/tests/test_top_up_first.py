"""A Developer API account opens with its first top-up; the "connect a card" step is retired (2026-12-31)."""
import io
import json
from unittest.mock import patch
from urllib.error import HTTPError

import pytest
from typer.testing import CliRunner

from letsfg.cli import app
from letsfg.client import LetsFG, LetsFGError, PaymentRequiredError, ValidationError

runner = CliRunner()


def _refuse(status, body):
    def _open(req, timeout=None):
        raise HTTPError(req.full_url, status, "refused", {}, io.BytesIO(json.dumps(body).encode()))
    return patch("letsfg.client.urlopen", side_effect=_open)


def test_top_up_required_reads_as_its_sentence():
    body = {"detail": {"error": "top_up_required", "message": "Top up this account first ($5 or more).",
                       "portal_url": "https://letsfg.co/developers"}}
    with _refuse(402, body), pytest.raises(PaymentRequiredError) as e:
        LetsFG(api_key="letsfg_x")._post("/api/v1/flights/search", {})
    assert e.value.message == "Top up this account first ($5 or more)."
    assert e.value.response["detail"]["error"] == "top_up_required"


def test_flat_refusal_and_field_errors_read_as_text():
    with _refuse(402, {"error": "top_up_required", "message": "Top up first."}), pytest.raises(PaymentRequiredError) as e:
        LetsFG(api_key="letsfg_x")._post("/api/v1/flights/book", {})
    assert e.value.message == "Top up first."
    with _refuse(422, {"detail": [{"loc": ["body", "adults"], "msg": "too many"}]}), pytest.raises(ValidationError) as e:
        LetsFG(api_key="letsfg_x")._post("/api/v1/flights/search", {})
    assert e.value.message == "body.adults: too many"


@pytest.mark.parametrize("name", ["connect_payment", "setup_payment"])
def test_card_methods_raise_without_calling_the_server(name):
    with patch("letsfg.client.urlopen") as net, pytest.raises(LetsFGError, match="Top up"):
        getattr(LetsFG(api_key="letsfg_x"), name)()
    net.assert_not_called()


def test_the_card_command_is_out_of_the_help_and_says_what_to_do():
    assert "connect-payment" not in runner.invoke(app, ["--help"]).output
    assert "setup-payment" not in runner.invoke(app, ["--help"]).output
    for argv in (["connect-payment"], ["setup-payment", "--token", "tok_visa"]):
        r = runner.invoke(app, argv)
        assert r.exit_code == 1
        out = r.output + (r.stderr if r.stderr_bytes else "")
        assert "Top up" in " ".join(out.split())


def test_register_runs_and_names_the_top_up_next():
    with patch("letsfg.cli.LetsFG.register", return_value={"agent_id": "ag_1", "api_key": "letsfg_new"}) as reg, \
            patch("letsfg.client._save_config"):
        r = runner.invoke(app, ["register", "--name", "a", "--email", "a@example.com"])
    reg.assert_called_once()
    assert r.exit_code == 0
    assert "top up $5 or more" in r.output
