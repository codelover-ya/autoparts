import uuid
import os
from pathlib import Path
from typing import Optional
from fastapi import UploadFile
from app.core.config import settings


class StorageService:
    """
    Handles file storage on the filesystem.
    Files are stored outside src/resources and docker image.
    Only public URL and metadata are returned — no BLOBs in DB.
    """

    def __init__(self):
        self.base_path = Path(settings.STORAGE_PATH)
        self.base_url  = settings.STORAGE_PUBLIC_URL

    def _folder_path(self, folder: str) -> Path:
        path = self.base_path / folder
        path.mkdir(parents=True, exist_ok=True)
        return path

    async def save(self, file: UploadFile, folder: str) -> dict:
        """
        Save uploaded file to folder.
        Returns metadata dict: filename, original_name, content_type, size, public_url.
        """
        ext      = Path(file.filename).suffix.lower() if file.filename else ""
        filename = f"{uuid.uuid4().hex}{ext}"
        dest     = self._folder_path(folder) / filename

        content = await file.read()
        dest.write_bytes(content)

        return {
            "filename":      filename,
            "original_name": file.filename or "",
            "content_type":  file.content_type or "application/octet-stream",
            "size":          len(content),
            "public_url":    self.get_public_url(folder, filename),
        }

    def delete(self, folder: str, filename: str) -> bool:
        """Delete a file. Returns True if deleted, False if not found."""
        path = self.base_path / folder / filename
        if path.exists():
            path.unlink()
            return True
        return False

    def get_public_url(self, folder: str, filename: str) -> str:
        return f"{self.base_url}/{folder}/{filename}"

    def filename_from_url(self, public_url: str) -> Optional[str]:
        """Extract filename from public URL."""
        if not public_url:
            return None
        return public_url.rstrip("/").split("/")[-1]


storage_service = StorageService()
