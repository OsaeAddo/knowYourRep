"""Tests for production startup validation."""

import logging
from types import SimpleNamespace

import pytest

from app.main import validate_runtime_config


def settings(**overrides):
    values = {
        "environment": "production",
        "ipinfo_token": "token",
        "trusted_proxies": "10.0.0.0/8",
        "trusted_proxy_list": ["10.0.0.0/8"],
    }
    values.update(overrides)
    return SimpleNamespace(**values)


def test_production_without_ipinfo_token_fails_fast():
    with pytest.raises(RuntimeError, match="IPINFO_TOKEN"):
        validate_runtime_config(settings(ipinfo_token=""))


def test_production_without_trusted_proxies_warns(caplog):
    with caplog.at_level(logging.WARNING, logger="app.main"):
        validate_runtime_config(settings(trusted_proxies="", trusted_proxy_list=[]))
    assert any("TRUSTED_PROXIES is empty" in record.message for record in caplog.records)


def test_production_with_full_config_is_quiet(caplog):
    with caplog.at_level(logging.WARNING, logger="app.main"):
        validate_runtime_config(settings())
    assert not caplog.records


def test_development_bypass_is_logged(caplog):
    with caplog.at_level(logging.INFO, logger="app.main"):
        validate_runtime_config(settings(environment="development", ipinfo_token=""))
    assert any("geo-gate is bypassed" in record.message for record in caplog.records)
