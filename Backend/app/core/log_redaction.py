"""Keeps secrets out of the server logs.

Uvicorn's access log prints every request line with its query string, so a
webhook secret sent as ?token=... (MSG91) would end up in the hosting
provider's logs. This filter masks such values in every log record.
"""

import logging
import re

_SECRET_PARAMS = re.compile(r"(?i)\b(token|secret|code|password|key)=([^&\s\"']+)")


def redact(text: str) -> str:
    return _SECRET_PARAMS.sub(lambda m: f"{m.group(1)}=***", text)


class RedactSecrets(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = redact(record.msg)
        if isinstance(record.args, tuple):
            record.args = tuple(redact(a) if isinstance(a, str) else a for a in record.args)
        return True


def install() -> None:
    """Adds the filter to uvicorn's loggers (and the root logger's handlers)."""
    flt = RedactSecrets()
    for name in ("uvicorn.access", "uvicorn.error", "uvicorn"):
        logging.getLogger(name).addFilter(flt)
    for handler in logging.getLogger().handlers:
        handler.addFilter(flt)
