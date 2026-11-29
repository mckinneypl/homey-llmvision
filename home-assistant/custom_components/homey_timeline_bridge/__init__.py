"""Local image storage for Homey LLMVision."""

import base64
import binascii
import logging
import os
import tempfile
import uuid

from pathlib import Path

import voluptuous as vol

from homeassistant.core import SupportsResponse
from homeassistant.exceptions import (
    HomeAssistantError,
    ServiceValidationError,
)

DOMAIN = "homey_timeline_bridge"
_LOGGER = logging.getLogger(__name__)

SNAPSHOT_DIR = Path("/media/llmvision/snapshots")
MAX_IMAGE_SIZE = 5 * 1024 * 1024

SERVICE_SCHEMA = vol.Schema({
    vol.Required("event_id"): str,
    vol.Required("image_data"): str,
    vol.Required("content_type"): vol.In([
        "image/jpeg",
        "image/png",
    ]),
})


def save_image(event_id, image_data, content_type):

    try:
        event_id = str(uuid.UUID(event_id))
    except ValueError:
        raise ServiceValidationError(
            "Invalid event identifier."
        )

    if len(image_data) > 4 * (
        (MAX_IMAGE_SIZE + 2) // 3
    ):
        raise ServiceValidationError(
            "Encoded image exceeds size limit."
        )

    try:
        image = base64.b64decode(
            image_data,
            validate=True,
        )
    except (ValueError, binascii.Error):
        raise ServiceValidationError(
            "Invalid Base64 image."
        )

    if not image or len(image) > MAX_IMAGE_SIZE:
        raise ServiceValidationError(
            "Invalid image size."
        )

    if content_type == "image/jpeg":

        if not image.startswith(b"\xff\xd8\xff"):
            raise ServiceValidationError(
                "Invalid JPEG image."
            )

        extension = "jpg"

    else:

        if not image.startswith(
            b"\x89PNG\r\n\x1a\n"
        ):
            raise ServiceValidationError(
                "Invalid PNG image."
            )

        extension = "png"

    SNAPSHOT_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    filename = f"homey_{event_id}.{extension}"
    destination = SNAPSHOT_DIR / filename

    temporary_path = None

    try:

        with tempfile.NamedTemporaryFile(
            dir=SNAPSHOT_DIR,
            prefix=".homey_",
            delete=False,
        ) as temp:

            temporary_path = Path(temp.name)
            temp.write(image)

        os.replace(
            temporary_path,
            destination,
        )

    finally:

        if temporary_path is not None:
            temporary_path.unlink(
                missing_ok=True
            )

    return {
        "path": str(destination),
        "exists": destination.is_file(),
        "size_bytes": destination.stat().st_size,
        "readable": os.access(destination, os.R_OK),
        "verified": destination.read_bytes() == image,
    }


async def async_setup(hass, config):

    global SNAPSHOT_DIR

    bridge_config = config.get(DOMAIN) or {}

    SNAPSHOT_DIR = Path(
        bridge_config.get(
            "snapshot_dir",
            "/media/llmvision/snapshots",
        )
    )

    _LOGGER.info(
        "Homey Timeline Bridge storage: %s",
        SNAPSHOT_DIR,
    )

    async def handle_save_image(call):

        try:

            result = await hass.async_add_executor_job(
                save_image,
                call.data["event_id"],
                call.data["image_data"],
                call.data["content_type"],
            )

            if call.return_response:
                return result

        except ServiceValidationError:
            raise

        except OSError as error:
            raise HomeAssistantError(
                "Unable to save Timeline image."
            ) from error

    hass.services.async_register(
        DOMAIN,
        "save_image",
        handle_save_image,
        schema=SERVICE_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )

    return True
