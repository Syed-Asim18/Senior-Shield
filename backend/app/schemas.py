from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class MessageRequest(BaseModel):
    message: str = Field(..., max_length=5000)

    @field_validator("message")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("empty")
        return v


class LinkRequest(BaseModel):
    """`input` may be a single URL, a short link, or any text that contains URLs."""
    input: str = Field(..., max_length=5000)
    use_threat_intel: bool = True
    resolve_redirects: bool = True

    @field_validator("input")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("empty")
        return v


class CombinedRequest(BaseModel):
    message: str = Field(..., max_length=5000)
    use_threat_intel: bool = True
    resolve_redirects: bool = True

    @field_validator("message")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("empty")
        return v
