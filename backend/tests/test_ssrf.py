import asyncio
import socket

import httpx
import pytest

from conftest import fake_resolver
from app.linkscan.netfetch import check_tls, resolve_redirects
from app.linkscan.ssrf import BlockedDestination, check_scheme_port_userinfo, ip_is_public, resolve_public

PUB = "93.184.216.34"


def run(c):
    return asyncio.run(c)


@pytest.mark.parametrize("host", [
    "localhost", "LOCALHOST", "127.0.0.1", "127.1", "2130706433", "0x7f000001", "017700000001", "0x7f.0.0.1",
    "10.0.0.5", "192.168.1.1", "172.16.5.5", "169.254.169.254", "100.64.0.1", "0.0.0.0", "[::1]", "::1", "::ffff:127.0.0.1",
    "fe80::1", "fc00::1", "metadata.google.internal", "printer.local", "db.internal", "intranet", "x.localhost",
    "64:ff9b::7f00:1", "2002:7f00:1::1", "224.0.0.1", "192.0.0.1", "198.18.0.1", "240.0.0.1",
])
def test_blocked_hosts(host):
    with pytest.raises(BlockedDestination):
        run(resolve_public(host, 80, fake_resolver({})))


def test_public_ip_allowed_and_dns_name_pinned():
    assert run(resolve_public("8.8.8.8", 443)) == "8.8.8.8"
    assert run(resolve_public("example.com", 443, fake_resolver({"example.com": [PUB]}))) == PUB


@pytest.mark.parametrize("answers", [["10.1.2.3"], ["127.0.0.1"], [PUB, "192.168.0.10"], ["::1"], ["169.254.169.254"]])
def test_dns_answers_pointing_inside_are_refused(answers):
    with pytest.raises(BlockedDestination) as e:
        run(resolve_public("evil.example", 80, fake_resolver({"evil.example": answers})))
    assert e.value.code == "resolves_to_private_ip"


def test_dns_failure_is_blocked_not_crash():
    with pytest.raises(BlockedDestination) as e:
        run(resolve_public("nope.example", 80, fake_resolver({})))
    assert e.value.code == "dns_failed"


@pytest.mark.parametrize("scheme,port,ui,ok", [("http", None, False, True), ("https", 443, False, True), ("http", 8080, False, False),
                                              ("https", 22, False, False), ("ftp", None, False, False), ("file", None, False, False),
                                              ("http", None, True, False)])
def test_scheme_port_credentials(scheme, port, ui, ok):
    if ok:
        check_scheme_port_userinfo(scheme, port, ui)
    else:
        with pytest.raises(BlockedDestination):
            check_scheme_port_userinfo(scheme, port, ui)


def test_ip_helper():
    assert ip_is_public("8.8.8.8") and not ip_is_public("10.0.0.1") and not ip_is_public("not-an-ip")


# ----- redirect resolver ---------------------------------------------------------------------------
class Spy:
    def __init__(self, routes):
        self.routes, self.requests, self.body_read = routes, [], False

    def transport(self):
        async def handler(request: httpx.Request):
            self.requests.append(request)
            status, headers = self.routes[request.headers["host"]]
            async def body():
                self.body_read = True
                yield b"<html>should never be read</html>"
            return httpx.Response(status, headers=headers, stream=httpx.AsyncByteStream() if False else _Stream(body, self))
        return httpx.MockTransport(handler)


class _Stream(httpx.AsyncByteStream):
    def __init__(self, gen, spy):
        self.gen, self.spy = gen, spy

    async def __aiter__(self):
        self.spy.body_read = True
        yield b"x"


R = fake_resolver({"short.example": [PUB], "good.example": [PUB], "evil.example": [PUB]})


def test_follows_redirect_to_public_destination_and_never_reads_body():
    spy = Spy({"short.example": (301, {"location": "https://good.example/landing"}), "good.example": (200, {"content-type": "text/html"})})
    out = run(resolve_redirects("http://short.example/abc", resolver=R, transport=spy.transport()))
    assert out["performed"] and out["final_url"] == "https://good.example/landing" and not out["blocked"]
    assert [c["status"] for c in out["chain"]] == [301, 200]
    assert not spy.body_read
    # connections go to the pinned IP, with the real name in the Host header (DNS rebinding defence)
    assert all(r.url.host == PUB for r in spy.requests)
    assert [r.headers["host"] for r in spy.requests] == ["short.example", "good.example"]


@pytest.mark.parametrize("target", ["http://169.254.169.254/latest/meta-data/", "http://127.0.0.1:8080/admin", "http://localhost/", "http://10.0.0.1/", "http://[::1]/",
                                   "http://2130706433/", "https://good.example:22/", "ftp://good.example/x", "http://user:pw@good.example/"])
def test_redirect_to_restricted_destination_is_blocked_before_any_request(target):
    spy = Spy({"short.example": (302, {"location": target})})
    out = run(resolve_redirects("http://short.example/", resolver=R, transport=spy.transport()))
    assert out["blocked"] or out["error"]
    assert len(spy.requests) == 1                    # only the first (public) hop was ever contacted
    assert out["chain"][-1]["blocked"] or out["error"]


def test_redirect_loop_is_capped():
    spy = Spy({"short.example": (302, {"location": "http://short.example/again"})})
    out = run(resolve_redirects("http://short.example/", max_redirects=3, resolver=R, transport=spy.transport()))
    assert out["error"] == "too_many_redirects" and len(spy.requests) == 4


def test_slow_server_times_out():
    async def handler(request):
        await asyncio.sleep(2)
        return httpx.Response(200)
    out = run(resolve_redirects("http://short.example/", timeout=0.3, resolver=R, transport=httpx.MockTransport(handler)))
    assert out["error"] == "timeout" and not out["performed"]


def test_download_is_detected_but_not_downloaded():
    spy = Spy({"short.example": (200, {"content-type": "application/vnd.android.package-archive", "content-disposition": "attachment; filename=bank.apk"})})
    out = run(resolve_redirects("http://short.example/get", resolver=R, transport=spy.transport()))
    assert out["download"]["attachment"] is True and not spy.body_read


def test_relative_redirect_and_long_location():
    spy = Spy({"short.example": (302, {"location": "/next"})})
    out = run(resolve_redirects("http://short.example/a", resolver=R, transport=spy.transport(), max_redirects=1))
    assert out["chain"][1]["url"] == "http://short.example/next"
    spy = Spy({"short.example": (302, {"location": "http://short.example/" + "a" * 3000})})
    out = run(resolve_redirects("http://short.example/a", resolver=R, transport=spy.transport()))
    assert out["error"] == "redirect_target_too_long"


def test_first_hop_private_ip_never_contacted():
    spy = Spy({})
    out = run(resolve_redirects("http://localhost/", resolver=R, transport=spy.transport()))
    assert out["blocked"] == "internal_hostname" and spy.requests == []


def test_tls_check_refuses_internal_hosts_without_connecting(monkeypatch):
    def boom(*a, **k):
        raise AssertionError("must not open a socket")
    monkeypatch.setattr(socket, "create_connection", boom)
    for h in ["localhost", "127.0.0.1", "10.0.0.1", "169.254.169.254"]:
        out = run(check_tls(h, resolver=R))
        assert out["checked"] is False and out["blocked"]
