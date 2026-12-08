"""Public profiles: guidelines before going public, reporting, blocking and
admin moderation, all enforced on the server."""

from sqlalchemy import text

from app.core import rate_limit
from tests.conftest import register

API = "/api/v1"
PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
    b"\x00\x00\x00\rIDATx\x9cc\xf8\x0f\x00\x00\x01\x01\x00\x05\x18\xd8N\x00\x00\x00\x00IEND\xaeB`\x82"
)


def go_public(client, headers):
    res = client.patch(f"{API}/users/me/settings", json={"is_public_profile": True, "accept_guidelines": True}, headers=headers)
    assert res.status_code == 200, res.text


def search(client, headers, public_id):
    return client.get(f"{API}/users/search", params={"public_id": public_id}, headers=headers)


def make_admin(db, email):
    db.execute(text("UPDATE users SET role = 'ADMIN' WHERE email = :e"), {"e": email})
    db.commit()


def test_profiles_start_private_and_need_the_guidelines_to_go_public(client, auth):
    me = client.get(f"{API}/users/me", headers=auth).json()["settings"]
    assert me["is_public_profile"] is False
    assert me["guidelines_accepted_at"] is None
    res = client.patch(f"{API}/users/me/settings", json={"is_public_profile": True}, headers=auth)
    assert res.status_code == 409
    go_public(client, auth)
    me = client.get(f"{API}/users/me", headers=auth).json()["settings"]
    assert me["is_public_profile"] is True and me["guidelines_accepted_at"]
    # Accepted once: turning it off and on again needs nothing more.
    client.patch(f"{API}/users/me/settings", json={"is_public_profile": False}, headers=auth)
    assert client.patch(f"{API}/users/me/settings", json={"is_public_profile": True}, headers=auth).status_code == 200


def test_blocking_hides_both_profiles_from_each_other(client, auth):
    sam, sam_user = register(client, email="sam@example.com", name="Sam")
    alex_id = client.get(f"{API}/users/me", headers=auth).json()["public_id"]
    go_public(client, sam)
    go_public(client, auth)
    assert search(client, auth, sam_user["public_id"]).status_code == 200

    assert client.post(f"{API}/users/{sam_user['public_id']}/block", headers=auth).status_code == 204
    assert search(client, auth, sam_user["public_id"]).status_code == 404
    assert search(client, sam, alex_id).status_code == 404  # works both ways
    blocked = client.get(f"{API}/users/me/blocked", headers=auth).json()
    assert [b["public_id"] for b in blocked] == [sam_user["public_id"]]
    # Blocking twice is fine; blocking an unknown ID looks the same.
    assert client.post(f"{API}/users/{sam_user['public_id']}/block", headers=auth).status_code == 204
    assert client.post(f"{API}/users/NOBODY_00000/block", headers=auth).status_code == 204

    assert client.delete(f"{API}/users/{sam_user['public_id']}/block", headers=auth).status_code == 204
    assert search(client, auth, sam_user["public_id"]).status_code == 200


def test_blocked_users_cannot_load_the_photo(client, auth):
    sam, sam_user = register(client, email="sam@example.com", name="Sam")
    go_public(client, sam)
    me = client.put(f"{API}/users/me/photo", files={"file": ("p.png", PNG, "image/png")}, headers=sam).json()
    url = f"{API}{me['photo_url']}"
    assert client.get(url, headers=auth).status_code == 200
    client.post(f"{API}/users/{sam_user['public_id']}/block", headers=auth)
    assert client.get(url, headers=auth).status_code == 404
    assert client.get(url, headers=sam).status_code == 200  # the owner always sees it


def test_reports_are_deduplicated_and_limited(client, auth, db):
    sam, sam_user = register(client, email="sam@example.com", name="Sam")
    go_public(client, sam)
    url = f"{API}/users/{sam_user['public_id']}/report"
    assert client.post(url, json={"reason": "NAME"}, headers=auth).status_code == 204
    assert client.post(url, json={"reason": "PHOTO", "note": "rude"}, headers=auth).status_code == 204
    rows = db.execute(text("SELECT reason, note FROM profile_reports")).all()
    assert rows == [("PHOTO", "rude")]  # one open report, updated
    assert client.post(url, json={"reason": "NOPE"}, headers=auth).status_code == 422
    me_id = client.get(f"{API}/users/me", headers=auth).json()["public_id"]
    assert client.post(f"{API}/users/{me_id}/report", json={"reason": "NAME"}, headers=auth).status_code == 400
    # Private profiles can't be reported (nothing to see), and say only "not found".
    client.patch(f"{API}/users/me/settings", json={"is_public_profile": False}, headers=sam)
    db.execute(text("DELETE FROM profile_reports"))
    db.commit()
    assert client.post(url, json={"reason": "NAME"}, headers=auth).status_code == 404


def test_daily_report_cap(client, auth, db, monkeypatch):
    from app.modules.users import moderation

    monkeypatch.setattr(moderation, "MAX_REPORTS_PER_DAY", 2)
    ids = []
    for n in range(3):
        h, u = register(client, email=f"u{n}@example.com", name=f"U{n}")
        go_public(client, h)
        ids.append(u["public_id"])
    codes = [client.post(f"{API}/users/{i}/report", json={"reason": "SPAM"}, headers=auth).status_code for i in ids]
    assert codes == [204, 204, 429]


def test_several_reports_hold_a_profile_until_reviewed(client, db):
    sam, sam_user = register(client, email="sam@example.com", name="Sam")
    go_public(client, sam)
    reporters = [register(client, email=f"r{n}@example.com", name=f"R{n}")[0] for n in range(3)]
    rate_limit.reset_all()  # sign-up limit per address; this test needs many accounts
    viewer, _ = register(client, email="viewer@example.com", name="Viewer")
    for h in reporters[:2]:
        client.post(f"{API}/users/{sam_user['public_id']}/report", json={"reason": "NAME"}, headers=h)
    assert search(client, viewer, sam_user["public_id"]).status_code == 200
    client.post(f"{API}/users/{sam_user['public_id']}/report", json={"reason": "NAME"}, headers=reporters[2])
    assert search(client, viewer, sam_user["public_id"]).status_code == 404  # held

    boss, _ = register(client, email="boss@example.com", name="Boss")
    make_admin(db, "boss@example.com")
    reports = client.get(f"{API}/admin/reports", headers=boss).json()
    assert len(reports) == 3 and reports[0]["open_reports"] == 3
    res = client.post(f"{API}/admin/reports/{reports[0]['id']}/resolve", json={"action": "DISMISS"}, headers=boss)
    assert res.status_code == 204
    assert client.get(f"{API}/admin/reports", headers=boss).json() == []  # all closed together
    assert search(client, viewer, sam_user["public_id"]).status_code == 200  # back


def test_admin_actions_are_enforced(client, auth, db):
    sam, sam_user = register(client, email="sam@example.com", name="Sam")
    go_public(client, sam)
    me = client.put(f"{API}/users/me/photo", files={"file": ("p.png", PNG, "image/png")}, headers=sam).json()
    photo = f"{API}{me['photo_url']}"
    boss, _ = register(client, email="boss@example.com", name="Boss")
    make_admin(db, "boss@example.com")

    def report_and_resolve(action):
        client.post(f"{API}/users/{sam_user['public_id']}/report", json={"reason": "PHOTO"}, headers=auth)
        rid = client.get(f"{API}/admin/reports", headers=boss).json()[0]["id"]
        assert client.post(f"{API}/admin/reports/{rid}/resolve", json={"action": action}, headers=boss).status_code == 204

    assert client.get(photo, headers=boss).status_code == 200  # admins can review the photo
    report_and_resolve("HIDE_PHOTO")
    assert client.get(photo, headers=auth).status_code == 404
    assert search(client, auth, sam_user["public_id"]).json()["photo_url"] is None
    assert client.get(photo, headers=sam).status_code == 200  # the owner still sees it

    report_and_resolve("RESET_NAME")
    mine = client.get(f"{API}/users/me", headers=sam).json()
    assert mine["display_name"] == "Memo user" and mine["public_id"] != sam_user["public_id"]
    new_id = mine["public_id"]

    client.post(f"{API}/users/{new_id}/report", json={"reason": "OTHER"}, headers=auth)
    rid = client.get(f"{API}/admin/reports", headers=boss).json()[0]["id"]
    client.post(f"{API}/admin/reports/{rid}/resolve", json={"action": "LOCK_PUBLIC"}, headers=boss)
    assert search(client, auth, new_id).status_code == 404
    res = client.patch(f"{API}/users/me/settings", json={"is_public_profile": True}, headers=sam)
    assert res.status_code == 403
    user_id = client.get(f"{API}/admin/users", params={"search": "sam@"}, headers=boss).json()[0]["id"]
    res = client.patch(f"{API}/admin/users/{user_id}/restrictions", json={"public_locked": False}, headers=boss)
    assert res.json() == {"photo_hidden": True, "public_locked": False}
    assert client.patch(f"{API}/users/me/settings", json={"is_public_profile": True}, headers=sam).status_code == 200


def test_disable_account_and_admin_only(client, auth, db):
    sam, sam_user = register(client, email="sam@example.com", name="Sam")
    go_public(client, sam)
    client.post(f"{API}/users/{sam_user['public_id']}/report", json={"reason": "SPAM"}, headers=auth)
    assert client.get(f"{API}/admin/reports", headers=auth).status_code == 403
    boss, _ = register(client, email="boss@example.com", name="Boss")
    make_admin(db, "boss@example.com")
    rid = client.get(f"{API}/admin/reports", headers=boss).json()[0]["id"]
    client.post(f"{API}/admin/reports/{rid}/resolve", json={"action": "DISABLE_ACCOUNT"}, headers=boss)
    assert client.get(f"{API}/users/me", headers=sam).status_code == 401
    closed = client.get(f"{API}/admin/reports", params={"status": "ACTIONED"}, headers=boss).json()
    assert closed[0]["action"] == "DISABLE_ACCOUNT"


def test_deleting_an_account_removes_its_reports_and_blocks(client, auth, db):
    sam, sam_user = register(client, email="sam@example.com", name="Sam")
    go_public(client, sam)
    client.post(f"{API}/users/{sam_user['public_id']}/report", json={"reason": "SPAM"}, headers=auth)
    client.post(f"{API}/users/{sam_user['public_id']}/block", headers=auth)
    db.execute(text("DELETE FROM users WHERE email = 'alex@example.com'"))
    db.commit()
    assert db.scalar(text("SELECT count(*) FROM profile_reports")) == 0
    assert db.scalar(text("SELECT count(*) FROM user_blocks")) == 0


def test_profiles_public_before_the_guidelines_stay_hidden_until_accepted(client, auth, db):
    sam, sam_user = register(client, email="sam@example.com", name="Sam")
    # A profile made public before the guidelines existed: public, never accepted.
    db.execute(
        text(
            "UPDATE user_settings SET is_public_profile = true, guidelines_accepted_at = NULL "
            "WHERE user_id = (SELECT id FROM users WHERE email = 'sam@example.com')"
        )
    )
    db.commit()
    me = client.put(f"{API}/users/me/photo", files={"file": ("p.png", PNG, "image/png")}, headers=sam).json()
    assert search(client, auth, sam_user["public_id"]).status_code == 404
    assert client.get(f"{API}{me['photo_url']}", headers=auth).status_code == 404
    settings = client.get(f"{API}/users/me", headers=sam).json()["settings"]
    assert settings["is_public_profile"] is True  # nothing changed for the owner
    # Accepting (without touching anything else) makes it visible again.
    res = client.patch(f"{API}/users/me/settings", json={"accept_guidelines": True}, headers=sam)
    assert res.status_code == 200
    assert search(client, auth, sam_user["public_id"]).status_code == 200
