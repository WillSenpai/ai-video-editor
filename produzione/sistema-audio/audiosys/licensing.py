"""Gestione delle licenze e della provenienza (modulo 13).

Due assi separati:
- licenseStatus: stato della verifica dei diritti dell'asset.
- permessi (listen, download, store, sync, modify, commercial, redistribute, aiTraining):
  unknown / allowed / restricted / prohibited. Lo sconosciuto non è falso.
"""
from __future__ import annotations

LICENSE_STATUSES = ("verified", "pending_review", "restricted", "rejected", "expired", "unknown")
PERMISSION_VALUES = ("unknown", "allowed", "restricted", "prohibited")
PERMISSIONS = ("listen", "download", "store", "sync", "modify", "commercial", "redistribute", "aiTraining")

# Permessi tipici per licenza nota. Valgono SOLO se la licenza è provata (evidence);
# altrimenti l'asset resta pending_review anche se la licenza dichiarata è permissiva.
LICENSE_DEFAULTS = {
    "CC0-1.0": dict(listen="allowed", download="allowed", store="allowed", sync="allowed", modify="allowed",
                    commercial="allowed", redistribute="allowed", aiTraining="unknown", attributionRequired=False),
    "CC-BY-4.0": dict(listen="allowed", download="allowed", store="allowed", sync="allowed", modify="allowed",
                      commercial="allowed", redistribute="allowed", aiTraining="unknown", attributionRequired=True),
    "CC-BY-3.0": dict(listen="allowed", download="allowed", store="allowed", sync="allowed", modify="allowed",
                      commercial="allowed", redistribute="allowed", aiTraining="unknown", attributionRequired=True),
    "CC-BY-SA-4.0": dict(listen="allowed", download="allowed", store="allowed", sync="restricted", modify="restricted",
                         commercial="allowed", redistribute="restricted", aiTraining="unknown", attributionRequired=True),
    "CC-BY-NC-4.0": dict(listen="allowed", download="allowed", store="allowed", sync="restricted", modify="allowed",
                         commercial="prohibited", redistribute="restricted", aiTraining="unknown", attributionRequired=True),
    "CC-BY-ND-4.0": dict(listen="allowed", download="allowed", store="allowed", sync="restricted", modify="prohibited",
                         commercial="allowed", redistribute="restricted", aiTraining="unknown", attributionRequired=True),
    # Pixabay Content License: uso commerciale e modifica consentiti; vietata la redistribuzione "stand-alone".
    "Pixabay-Content-License": dict(listen="allowed", download="allowed", store="allowed", sync="allowed", modify="allowed",
                                    commercial="allowed", redistribute="restricted", aiTraining="unknown",
                                    attributionRequired=False),
    "original": dict(listen="allowed", download="allowed", store="allowed", sync="allowed", modify="allowed",
                     commercial="allowed", redistribute="allowed", aiTraining="unknown", attributionRequired=False),
    # Suoni che appartengono a William (pacchetto UR.FASTEDITOR, sua dichiarazione dell'01/12/2026): si possono usare e pubblicare;
    # la redistribuzione dei file da soli resta da decidere caso per caso.
    "owned-by-william": dict(listen="allowed", download="allowed", store="allowed", sync="allowed", modify="allowed",
                             commercial="allowed", redistribute="unknown", aiTraining="unknown", attributionRequired=False),
    # Musica dai canali YouTube «no copyright» (decisione di William, 07/12/2026: uso hobby, mai venduto, credito sempre in descrizione).
    "youtube-free-credit": dict(listen="allowed", download="allowed", store="allowed", sync="allowed", modify="allowed",
                                commercial="unknown", redistribute="prohibited", aiTraining="unknown", attributionRequired=True),
    "generated-test": dict(listen="allowed", download="allowed", store="allowed", sync="allowed", modify="allowed",
                           commercial="allowed", redistribute="allowed", aiTraining="allowed", attributionRequired=False),
}

# Contesti d'uso: quali permessi servono e quali stati di licenza sono accettati.
USAGE_CONTEXTS = {
    "internal_test": {"needs": ["listen", "store"], "statuses": ["verified", "pending_review", "unknown"]},
    "review_preview": {"needs": ["listen", "store", "sync"], "statuses": ["verified", "pending_review"]},
    "commercial_publish": {"needs": ["store", "sync", "commercial"], "statuses": ["verified"]},
    "noncommercial_publish": {"needs": ["store", "sync"], "statuses": ["verified"]},
    "client_delivery": {"needs": ["store", "sync", "commercial", "modify"], "statuses": ["verified"]},
}


def permissions_for(license_id: str) -> dict:
    base = LICENSE_DEFAULTS.get(license_id)
    if base is None:
        return {**{p: "unknown" for p in PERMISSIONS}, "attributionRequired": None}
    return dict(base)


def verify_license(asset: dict, usage: str, modified: bool = False) -> dict:
    """Restituisce {ok, reasons[], attribution} per l'uso richiesto. Non modifica l'asset."""
    if usage not in USAGE_CONTEXTS:
        raise ValueError(f"contesto d'uso sconosciuto: {usage} (validi: {', '.join(USAGE_CONTEXTS)})")
    ctx = USAGE_CONTEXTS[usage]
    lic = asset.get("licensing", {})
    perms = lic.get("permissions", {})
    reasons = []
    status = lic.get("licenseStatus", "unknown")
    if status not in ctx["statuses"]:
        reasons.append(f"licenseStatus={status} non ammesso per {usage}")
    needs = list(ctx["needs"]) + (["modify"] if modified else [])
    for need in needs:
        val = perms.get(need, "unknown")
        if val != "allowed":
            # per i test interni l'ignoto è tollerato, per la pubblicazione no
            if usage == "internal_test" and val == "unknown":
                continue
            reasons.append(f"permesso {need}={val}")
    if usage in ("commercial_publish", "client_delivery") and lic.get("contentIdRisk") in ("high", "known_claim"):
        reasons.append(f"contentIdRisk={lic.get('contentIdRisk')}")
    attribution = lic.get("attributionText") if lic.get("attributionRequired") else None
    if lic.get("attributionRequired") and not attribution:
        reasons.append("attribuzione richiesta ma testo assente")
    return {"assetId": asset.get("assetId"), "usage": usage, "ok": not reasons, "reasons": reasons,
            "attribution": attribution}
