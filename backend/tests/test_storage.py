"""Presigned URL shape. Signing is offline: no AWS call is made."""

from unittest.mock import patch
from urllib.parse import urlparse

from src import storage


def _settings(**over):
    base = dict(
        r2_endpoint_url="https://s3.ap-south-1.amazonaws.com",
        r2_access_key_id="AKIAEXAMPLE",
        r2_secret_access_key="secret",
        r2_bucket_name="myobu",
        storage_region="ap-south-1",
    )
    base.update(over)
    return patch.multiple(storage.settings, **base)


def test_upload_url_uses_the_bucket_own_host():
    """Virtual-hosted style: the host names only our bucket, so it can be allowlisted alone."""
    with _settings():
        url = storage.generate_upload_url("share1/file1", "image/jpeg", 600)
    parsed = urlparse(url)
    assert parsed.netloc == "myobu.s3.ap-south-1.amazonaws.com"
    assert parsed.path == "/share1/file1"


def test_download_url_uses_the_bucket_own_host():
    with _settings():
        url = storage.generate_download_url("share1/file1", "photo.jpg", 900)
    assert urlparse(url).netloc == "myobu.s3.ap-south-1.amazonaws.com"
