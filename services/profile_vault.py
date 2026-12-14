"""Client for the local Profile Vault LinkedIn and Upwork scraper."""

from typing import Any, Dict, Optional

import requests

from config import config


class ProfileVaultError(RuntimeError):
    """Raised when Profile Vault cannot extract a profile."""


class ProfileVaultClient:
    """Calls the local Node scraper without exposing its storage to the FYP API."""

    def __init__(self, base_url: Optional[str] = None) -> None:
        self.base_url = (base_url or config.profile_vault_url).rstrip("/")

    def get_capture(self, capture_id: int) -> Dict[str, Any]:
        try:
            response = requests.get(f"{self.base_url}/api/profiles/{capture_id}", timeout=4)
            response.raise_for_status()
            return response.json()
        except (requests.RequestException, ValueError) as exc:
            raise ProfileVaultError("The saved capture is unavailable. Load the LinkedIn profile again.") from exc

    def extract(self, profile_url: str, html: Optional[str] = None, *, reuse: bool = False) -> Dict[str, Any]:
        """Extract a LinkedIn or Upwork profile through Profile Vault."""
        try:
            response = requests.post(
                f"{self.base_url}/api/extract",
                json={"url": profile_url, "reuse": reuse, **({"html": html} if html else {})},
                timeout=(3, 150),
            )
        except requests.ReadTimeout as exc:
            raise ProfileVaultError("Profile capture took too long. Check the profile tab and retry.") from exc
        except requests.RequestException as exc:
            raise ProfileVaultError(
                f"Profile Vault is unavailable at {self.base_url}. "
                "Start the scraper with `npm start` in the upwork scrapper folder."
            ) from exc

        try:
            payload = response.json()
        except ValueError as exc:
            raise ProfileVaultError(
                f"Profile Vault returned invalid JSON (HTTP {response.status_code})."
            ) from exc

        if not isinstance(payload, dict):
            raise ProfileVaultError("Profile Vault returned an invalid capture.")
        if not response.ok:
            raise ProfileVaultError(
                payload.get("error")
                or f"Profile Vault extraction failed (HTTP {response.status_code})."
            )

        if payload.get("status") == "failed":
            raise ProfileVaultError(payload.get("error") or "Profile extraction failed.")
        if not isinstance(payload.get("data"), dict):
            raise ProfileVaultError("Profile Vault returned no structured profile data.")

        return payload
