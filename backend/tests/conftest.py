import sys
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from app.config import Settings  # noqa: E402
from app.intel import IntelRegistry  # noqa: E402
from app.main import create_app  # noqa: E402
from app.ml_service import MLService  # noqa: E402


def make_settings(**kw) -> Settings:
    s = Settings()
    s.link_network_checks = False
    s.gsb_key = s.vt_key = ""
    s.phishtank_enabled = False
    s.rate_limit_per_minute = 1000
    for k, v in kw.items():
        setattr(s, k, v)
    return s


@pytest.fixture(scope="session")
def real_ml():
    m = MLService(Settings())
    m.load()
    assert m.ready, m.error
    return m


@pytest.fixture()
def settings():
    return make_settings()


@pytest.fixture()
def client(real_ml, settings):
    from fastapi.testclient import TestClient
    app = create_app(settings, ml=real_ml, intel=IntelRegistry(settings))
    with TestClient(app) as c:
        yield c


def fake_resolver(mapping):
    async def r(host, port):
        if host in mapping:
            v = mapping[host]
            if isinstance(v, Exception):
                raise v
            return v
        import socket
        raise socket.gaierror("no such host")
    return r
