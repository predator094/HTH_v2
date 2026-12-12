"""Presigned URL shape. Signing is offline: no AWS call is made."""

from unittest.mock import MagicMock, patch
from urllib.parse import parse_qs, urlparse

from botocore.exceptions import ClientError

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
        url = storage.generate_upload_url("share1/file1", "image/jpeg", 716800, 600)
    parsed = urlparse(url)
    assert parsed.netloc == "myobu.s3.ap-south-1.amazonaws.com"
    assert parsed.path == "/share1/file1"


def test_download_url_uses_the_bucket_own_host():
    with _settings():
        url = storage.generate_download_url("share1/file1", "photo.jpg", 900)
    assert urlparse(url).netloc == "myobu.s3.ap-south-1.amazonaws.com"


def test_upload_url_signs_content_length_and_type():
    """S3 refuses a PUT whose size or type differs from what init declared."""
    with _settings():
        url = storage.generate_upload_url("share1/file1", "image/jpeg", 716800, 600)
    signed = parse_qs(urlparse(url).query)["X-Amz-SignedHeaders"][0].split(";")
    assert "content-length" in signed
    assert "content-type" in signed


def _fake_client(head):
    client = MagicMock()
    client.head_object.side_effect = head
    return client


def test_verify_uploaded_accepts_matching_size():
    client = _fake_client(lambda **_: {"ContentLength": 2048})
    with patch.object(storage, "_client", return_value=client):
        assert storage.verify_uploaded("s/f", 2048) is True
    client.delete_object.assert_not_called()


def test_verify_uploaded_rejects_and_deletes_wrong_size():
    client = _fake_client(lambda **_: {"ContentLength": 5_000_000_000})
    with patch.object(storage, "_client", return_value=client):
        assert storage.verify_uploaded("s/f", 2048) is False
    client.delete_object.assert_called_once_with(Bucket=storage.settings.r2_bucket_name, Key="s/f")


def test_verify_uploaded_rejects_missing_object():
    def head(**_):
        raise ClientError({"Error": {"Code": "404"}}, "HeadObject")

    client = _fake_client(head)
    with patch.object(storage, "_client", return_value=client):
        assert storage.verify_uploaded("s/f", 2048) is False
    client.delete_object.assert_not_called()
