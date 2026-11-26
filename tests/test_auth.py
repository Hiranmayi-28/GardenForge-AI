from backend.auth import create_access_token, decode_access_token, hash_password, verify_password


def test_password_and_token_roundtrip():
    pw_hash = hash_password("botanical-secret-123")
    assert verify_password("botanical-secret-123", pw_hash)
    assert not verify_password("wrong-password", pw_hash)

    token = create_access_token(user_id=42, email="designer@gardenforge.ai")
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == 42
    assert payload["email"] == "designer@gardenforge.ai"
