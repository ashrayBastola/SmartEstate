import hashlib
import json
import mimetypes
import ssl
import time
import urllib.error
import urllib.request
import uuid

import certifi
from django.conf import settings


_SSL_CONTEXT = ssl.create_default_context(cafile=certifi.where())


class CloudinaryError(Exception):
    """Raised when Cloudinary is unconfigured or an upload/delete request fails."""


def _get_cloudinary_config():
    cloud_name = getattr(settings, "CLOUDINARY_CLOUD_NAME", "")
    api_key = getattr(settings, "CLOUDINARY_API_KEY", "")
    api_secret = getattr(settings, "CLOUDINARY_API_SECRET", "")
    if not (cloud_name and api_key and api_secret):
        raise CloudinaryError(
            "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, "
            "CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env."
        )
    return cloud_name, api_key, api_secret


def _sign_params(params: dict, api_secret: str) -> str:
    sorted_items = sorted((k, v) for k, v in params.items() if v is not None and v != "")
    payload = "&".join(f"{k}={v}" for k, v in sorted_items) + api_secret
    return hashlib.sha1(payload.encode("utf-8")).hexdigest()


def _build_multipart_body(fields: dict, file_field: str, filename: str, content_type: str, file_bytes: bytes):
    boundary = f"----SmartEstateBoundary{uuid.uuid4().hex}"
    parts = []
    for key, value in fields.items():
        parts.append(
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="{key}"\r\n\r\n'
            f"{value}\r\n".encode("utf-8")
            if isinstance(value, bytes)
            else (
                f"--{boundary}\r\n"
                f'Content-Disposition: form-data; name="{key}"\r\n\r\n'
                f"{value}\r\n"
            ).encode("utf-8")
        )
    parts.append(
        (
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="{file_field}"; filename="{filename}"\r\n'
            f"Content-Type: {content_type}\r\n\r\n"
        ).encode("utf-8")
    )
    parts.append(file_bytes)
    parts.append(f"\r\n--{boundary}--\r\n".encode("utf-8"))
    return boundary, b"".join(parts)


def upload_image_to_cloudinary(file_obj, folder="smartestate/properties"):
    """Upload a Django UploadedFile to Cloudinary and return secure_url + public_id."""
    cloud_name, api_key, api_secret = _get_cloudinary_config()
    timestamp = int(time.time())
    signature = _sign_params({"folder": folder, "timestamp": timestamp}, api_secret)

    filename = getattr(file_obj, "name", "property.jpg") or "property.jpg"
    content_type = getattr(file_obj, "content_type", None) or mimetypes.guess_type(filename)[0] or "image/jpeg"
    file_obj.seek(0)
    file_bytes = file_obj.read()

    fields = {
        "api_key": api_key,
        "timestamp": str(timestamp),
        "folder": folder,
        "signature": signature,
    }
    boundary, body = _build_multipart_body(fields, "file", filename, content_type, file_bytes)

    url = f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload"
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30, context=_SSL_CONTEXT) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="ignore")
        raise CloudinaryError(f"Cloudinary upload failed ({exc.code}): {detail}") from exc
    except urllib.error.URLError as exc:
        raise CloudinaryError(f"Could not reach Cloudinary: {exc.reason}") from exc

    return {
        "secure_url": data["secure_url"],
        "public_id": data["public_id"],
    }


def delete_image_from_cloudinary(public_id: str):
    """Delete an image from Cloudinary by public_id; no-op when unconfigured or empty."""
    if not public_id:
        return
    try:
        cloud_name, api_key, api_secret = _get_cloudinary_config()
    except CloudinaryError:
        return

    timestamp = int(time.time())
    signature = _sign_params({"public_id": public_id, "timestamp": timestamp}, api_secret)
    fields = {
        "api_key": api_key,
        "timestamp": str(timestamp),
        "public_id": public_id,
        "signature": signature,
    }
    boundary = f"----SmartEstateBoundary{uuid.uuid4().hex}"
    body = b"".join(
        (
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="{k}"\r\n\r\n'
            f"{v}\r\n"
        ).encode("utf-8")
        for k, v in fields.items()
    ) + f"--{boundary}--\r\n".encode("utf-8")

    url = f"https://api.cloudinary.com/v1_1/{cloud_name}/image/destroy"
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15, context=_SSL_CONTEXT):
            pass
    except Exception:
        pass
