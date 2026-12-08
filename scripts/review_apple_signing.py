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

for row in get_all("certificates?limit=200"):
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
