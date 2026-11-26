"""OpenCV sketch preprocessing utilities for GardenForge AI."""

from __future__ import annotations

from io import BytesIO
import base64
import cv2
import numpy as np
from PIL import Image, ImageOps


PROCESSING_METHODS = (
    "Grayscale",
    "Edge Detection",
    "Pencil Sketch",
    "Clean Line Art",
)


def normalize_image(image: Image.Image) -> Image.Image:
    """Apply EXIF orientation correction and convert to RGB."""
    return ImageOps.exif_transpose(image).convert("RGB")


def process_sketch(
    image: Image.Image,
    method: str,
    threshold1: int = 50,
    threshold2: int = 150,
) -> Image.Image:
    """Apply an OpenCV preprocessing filter to a garden sketch."""
    rgb_image = normalize_image(image)
    image_array = np.array(rgb_image)
    image_cv = cv2.cvtColor(image_array, cv2.COLOR_RGB2BGR)

    if method == "Grayscale":
        processed = cv2.cvtColor(image_cv, cv2.COLOR_BGR2GRAY)
        return Image.fromarray(processed).convert("RGB")

    if method == "Edge Detection":
        gray = cv2.cvtColor(image_cv, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        edges = cv2.Canny(blurred, int(threshold1), int(threshold2))
        return Image.fromarray(edges).convert("RGB")

    if method == "Pencil Sketch":
        gray = cv2.cvtColor(image_cv, cv2.COLOR_BGR2GRAY)
        inverted = 255 - gray
        blurred = cv2.GaussianBlur(inverted, (21, 21), 0)
        inverted_blur = 255 - blurred
        sketch = cv2.divide(gray, inverted_blur, scale=256)
        return Image.fromarray(sketch).convert("RGB")

    if method == "Clean Line Art":
        gray = cv2.cvtColor(image_cv, cv2.COLOR_BGR2GRAY)
        denoised = cv2.bilateralFilter(gray, 7, 50, 50)
        adaptive = cv2.adaptiveThreshold(
            denoised,
            255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY,
            15,
            6,
        )
        return Image.fromarray(adaptive).convert("RGB")

    return rgb_image


def encode_png_bytes(image: Image.Image) -> bytes:
    """Encode a PIL Image into PNG bytes."""
    buf = BytesIO()
    image.save(buf, format="PNG")
    return buf.getvalue()


def image_to_data_url(image: Image.Image, fmt: str = "PNG") -> str:
    """Serialize a PIL Image into a base64 data URL."""
    buf = BytesIO()
    image.save(buf, format=fmt)
    encoded = base64.b64encode(buf.getvalue()).decode("ascii")
    mime = "image/jpeg" if fmt.upper() in ("JPG", "JPEG") else "image/png"
    return f"data:{mime};base64,{encoded}"
