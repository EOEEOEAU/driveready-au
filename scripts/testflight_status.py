"""Read-only TestFlight status; never print tester email addresses or API keys."""
import json
import os
import time
import urllib.request
import jwt

token = jwt.encode(
    {"iss": os.environ["ASC_ISSUER_ID"], "iat": int(time.time()),
     "exp": int(time.time()) + 600, "aud": "appstoreconnect-v1"},
    os.environ["ASC_PRIVATE_KEY"], algorithm="ES256",
    headers={"kid": os.environ["ASC_KEY_ID"]},
)


def get(path):
    req = urllib.request.Request("https://api.appstoreconnect.apple.com/v1/" + path,
                                 headers={"Authorization": "Bearer " + token})
    with urllib.request.urlopen(req) as response:
        return json.load(response)["data"]


apps = get("apps?filter[bundleId]=au.driveready.app")
for app in apps:
    app_id = app["id"]
    print("APP", json.dumps({"id": app_id, "name": app["attributes"]["name"]}))
    builds = get("builds?filter[app]=" + app_id + "&sort=-uploadedDate&limit=5")
    for build in builds:
        print("BUILD", json.dumps({"id": build["id"], **build["attributes"]}))
        print("BETA_STATUS", json.dumps(get("builds/" + build["id"] + "/buildBetaDetail")))
        groups = get("builds/" + build["id"] + "/betaGroups")
        print("BUILD_GROUPS", json.dumps([
            {"id": g["id"], "name": g["attributes"]["name"],
             "internal": g["attributes"]["isInternalGroup"]} for g in groups]))
    for group in get("apps/" + app_id + "/betaGroups"):
        testers = get("betaGroups/" + group["id"] + "/betaTesters?limit=200")
        print("GROUP", json.dumps({"id": group["id"], "name": group["attributes"]["name"],
                                   "internal": group["attributes"]["isInternalGroup"],
                                   "testerCount": len(testers)}))
