"""Unit tests for trusted-proxy-aware client IP resolution."""

import pytest

from app.core.config import get_settings
from app.core.security import get_client_ip
from tests.conftest import make_request


def configure(monkeypatch, trusted_proxies: str) -> None:
    monkeypatch.setenv("TRUSTED_PROXIES", trusted_proxies)
    get_settings.cache_clear()


def test_no_headers_returns_peer(monkeypatch):
    configure(monkeypatch, "")
    request = make_request("203.0.113.10")
    assert get_client_ip(request) == "203.0.113.10"


def test_untrusted_peer_spoofed_forwarded_for_is_ignored(monkeypatch):
    configure(monkeypatch, "10.0.0.1")
    request = make_request(
        "203.0.113.10", {"X-Forwarded-For": "9.9.9.9, 8.8.8.8"}
    )
    assert get_client_ip(request) == "203.0.113.10"


def test_trusted_peer_single_forwarded_value(monkeypatch):
    configure(monkeypatch, "10.0.0.1")
    request = make_request("10.0.0.1", {"X-Forwarded-For": "198.51.100.4"})
    assert get_client_ip(request) == "198.51.100.4"


def test_trusted_peer_chain_returns_rightmost_untrusted_hop(monkeypatch):
    configure(monkeypatch, "10.0.0.1,10.0.0.2")
    request = make_request(
        "10.0.0.1",
        {"X-Forwarded-For": "198.51.100.4, 203.0.113.7, 10.0.0.2"},
    )
    assert get_client_ip(request) == "203.0.113.7"


def test_trusted_proxy_cidr(monkeypatch):
    configure(monkeypatch, "10.0.0.0/8")
    request = make_request("10.20.30.40", {"X-Forwarded-For": "198.51.100.4"})
    assert get_client_ip(request) == "198.51.100.4"


def test_malformed_forwarded_entries_ignored(monkeypatch):
    configure(monkeypatch, "10.0.0.1")
    request = make_request(
        "10.0.0.1", {"X-Forwarded-For": "not-an-ip, also bad, 198.51.100.4"}
    )
    assert get_client_ip(request) == "198.51.100.4"


def test_all_malformed_forwarded_entries_fall_back_to_peer(monkeypatch):
    configure(monkeypatch, "10.0.0.1")
    request = make_request("10.0.0.1", {"X-Forwarded-For": "not-an-ip"})
    assert get_client_ip(request) == "10.0.0.1"


def test_x_real_ip_honoured_from_trusted_peer(monkeypatch):
    configure(monkeypatch, "10.0.0.1")
    request = make_request("10.0.0.1", {"X-Real-IP": "198.51.100.9"})
    assert get_client_ip(request) == "198.51.100.9"


def test_x_real_ip_ignored_from_untrusted_peer(monkeypatch):
    configure(monkeypatch, "10.0.0.1")
    request = make_request("203.0.113.10", {"X-Real-IP": "198.51.100.9"})
    assert get_client_ip(request) == "203.0.113.10"


def test_ipv6_trusted_peer_and_forwarded_client(monkeypatch):
    configure(monkeypatch, "2001:db8:ffff::/48")
    request = make_request(
        "2001:db8:ffff::1", {"X-Forwarded-For": "2001:db8:1::42"}
    )
    assert get_client_ip(request) == "2001:db8:1::42"


def test_ipv6_untrusted_peer_spoof_is_ignored(monkeypatch):
    configure(monkeypatch, "2001:db8:ffff::/48")
    request = make_request(
        "2001:db8:1::42", {"X-Forwarded-For": "2001:db8:2::99"}
    )
    assert get_client_ip(request) == "2001:db8:1::42"


def test_missing_client_returns_unknown(monkeypatch):
    configure(monkeypatch, "")
    request = make_request(None)
    assert get_client_ip(request) == "unknown"


@pytest.mark.parametrize("trusted", ["", "10.0.0.1", "10.0.0.0/8"])
def test_forwarded_headers_never_trusted_without_configured_proxies(
    monkeypatch, trusted
):
    if trusted:
        configure(monkeypatch, trusted)
    else:
        configure(monkeypatch, "")
    request = make_request("192.0.2.5", {"X-Forwarded-For": "9.9.9.9"})
    assert get_client_ip(request) == "192.0.2.5"
