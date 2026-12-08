"""Read-only inventory of Apple certificates and their profile references."""
import base64
import json
import os
import time
import urllib.request

import jwt
from cryptography import x509

token = jwt.encode(
    {"iss": os.environ["ASC_ISSUER_ID"], "iat": int(time.time()),
     "exp": int(time.time()) + 600, "aud": "appstoreconnect-v1"},
    os.environ["ASC_PRIVATE_KEY"], algorithm="ES256",
    headers={"kid": os.environ["ASC_KEY_ID"]},
)


def get_all(path):
    url = "https://api.appstoreconnect.apple.com/v1/" + path
    rows = []
    while url:
        request = urllib.request.Request(url, headers={"Authorization": "Bearer " + token})
        with urllib.request.urlopen(request) as response:
            page = json.load(response)
        rows.extend(page["data"])
        url = page.get("links", {}).get("next")
    return rows


profiles = get_all("profiles?limit=200")
references = {}
for profile in profiles:
    attrs = profile["attributes"]
    for certificate in get_all("profiles/" + profile["id"] + "/certificates"):
        references.setdefault(certificate["id"], []).append({
            "name": attrs["name"], "state": attrs["profileState"],
            "expiration": attrs["expirationDate"], "type": attrs["profileType"],
        })

certificates = get_all("certificates?limit=200")
for row in certificates:
    attrs = row["attributes"]
    cert = x509.load_der_x509_certificate(base64.b64decode(attrs["certificateContent"]))
    print(json.dumps({
        "id": row["id"], "type": attrs["certificateType"],
        "name": attrs["displayName"], "serial": attrs["serialNumber"],
        "machineName": attrs.get("machineName"), "machineId": attrs.get("machineId"),
        "created": cert.not_valid_before_utc.isoformat(),
        "expires": cert.not_valid_after_utc.isoformat(),
        "profiles": references.get(row["id"], []),
    }))

if os.environ.get("REMOVE_EZFITAI_EZPDF") == "true":
    targets = {
        "59NX22V8H2": "EzfitAI App Store Cloud",
        "7J4W824Z74": "EzPDF App Store Guest Beta",
    }
    present = {row["id"]: row for row in certificates}
    # Validate every target before making either of the authorized changes.
    for cert_id, profile_name in targets.items():
        if cert_id not in present:
            continue
        linked_names = {profile["name"] for profile in references.get(cert_id, [])}
        if linked_names != {profile_name}:
            raise RuntimeError(f"Certificate {cert_id} profile references changed: {linked_names}")
        if present[cert_id]["attributes"]["certificateType"] != "DISTRIBUTION":
            raise RuntimeError(f"Unexpected certificate type for {cert_id}")
    for cert_id, profile_name in targets.items():
        if cert_id not in present:
            print(f"Already absent: {cert_id} ({profile_name})")
            continue
        request = urllib.request.Request(
            "https://api.appstoreconnect.apple.com/v1/certificates/" + cert_id,
            headers={"Authorization": "Bearer " + token}, method="DELETE",
        )
        with urllib.request.urlopen(request) as response:
            if response.status != 204:
                raise RuntimeError(f"Unexpected deletion response: {response.status}")
        print(f"Revoked: {cert_id} ({profile_name})")
    remaining = {row["id"] for row in get_all("certificates?limit=200")}
    if remaining.intersection(targets):
        raise RuntimeError("A revoked certificate is still present")
    print("Verified both authorized certificates are absent.")
