import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Any, Callable, Dict, List, Optional

from fastapi import Depends, HTTPException, Request, status

from database import supabase

JWT_SECRET = os.getenv("JWT_SECRET", "bunkos-dev-jwt-secret-change-in-production")
JWT_EXPIRE_SECONDS = int(os.getenv("JWT_EXPIRE_SECONDS", "86400"))
REFRESH_EXPIRE_SECONDS = int(os.getenv("JWT_REFRESH_EXPIRE_SECONDS", "604800"))
PBKDF2_ITERATIONS = 100_000

ROLE_PERMISSIONS: Dict[str, List[str]] = {
    "DEALER_OWNER": [
        "station:read",
        "station:write",
        "fuel:read",
        "meter:read",
        "reconciliation:approve",
        "credit:manage",
        "compliance:upload",
    ],
    "STATION_MANAGER": [
        "station:read",
        "fuel:read",
        "fuel:dip_entry",
        "meter:read",
        "meter:submit",
        "reconciliation:approve",
        "credit:manage",
        "compliance:upload",
    ],
    "PUMP_OPERATOR": [
        "fuel:read",
        "meter:read",
        "meter:submit",
    ],
    "SUPER_ADMIN": [
        "station:read",
        "station:write",
        "fuel:read",
        "fuel:dip_entry",
        "meter:read",
        "meter:submit",
        "reconciliation:approve",
        "credit:manage",
        "compliance:upload",
        "system:admin",
        "support:read",
    ],
    "SUPPORT_AGENT": [
        "station:read",
        "support:read",
    ],
    "COMPLIANCE_AUDITOR": [
        "station:read",
        "fuel:read",
        "meter:read",
        "compliance:upload",
    ],
}

ROLE_LANDING_ROUTES: Dict[str, str] = {
    "DEALER_OWNER": "/dealer/dashboard",
    "STATION_MANAGER": "/manager/dashboard",
    "PUMP_OPERATOR": "/attendant/dashboard",
    "SUPER_ADMIN": "/control/dashboard",
    "SUPPORT_AGENT": "/control/dashboard",
    "COMPLIANCE_AUDITOR": "/control/audit-logs",
}


def get_plane_for_role(role: str) -> str:
    if role in {"SUPER_ADMIN", "SUPPORT_AGENT", "COMPLIANCE_AUDITOR"}:
        return "CONTROL"
    return "WEB"


def resolve_dealer_id(dealer_id: Optional[str], current_user: Dict[str, Any]) -> str:
    requested_id = dealer_id.strip() if isinstance(dealer_id, str) else None
    if not requested_id or requested_id in {"dealer-1", "org-01"} or requested_id.startswith("usr-"):
        requested_id = None

    user_dealer_id = current_user.get("dealer_id")
    if current_user.get("role") == "SUPER_ADMIN":
        return requested_id or user_dealer_id or "dealer-01"

    if not user_dealer_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is not assigned to a dealer.",
        )
    if requested_id and requested_id != user_dealer_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this dealer's records.",
        )
    return user_dealer_id


def get_authorized_station_ids(current_user: Dict[str, Any]) -> Optional[set[str]]:
    """Return stations the user may access; None means platform-wide access."""
    role = current_user.get("role")
    if role == "SUPER_ADMIN":
        return None

    dealer_id = current_user.get("dealer_id")
    if not dealer_id:
        return set()

    query = supabase.table("stations").select("id").eq("dealer_id", dealer_id)
    if role != "DEALER_OWNER":
        assigned = current_user.get("assigned_stations") or current_user.get("station_ids") or []
        if not assigned:
            return set()
        query = query.in_("id", assigned)

    rows = query.execute().data or []
    return {row["id"] for row in rows}


def require_station_access(station_id: str, current_user: Dict[str, Any]) -> None:
    allowed = get_authorized_station_ids(current_user)
    if allowed is not None and station_id not in allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this station's records.",
        )


def hash_password(password: str, salt: Optional[str] = None) -> str:
    chosen_salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        chosen_salt.encode("utf-8"),
        PBKDF2_ITERATIONS,
    ).hex()
    return f"pbkdf2_sha256${chosen_salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    if not stored_hash or not stored_hash.startswith("pbkdf2_sha256$"):
        return False
    parts = stored_hash.split("$", 2)
    if len(parts) != 3:
        return False
    _, salt, expected_hex = parts
    actual = hash_password(password, salt=salt)
    return hmac.compare_digest(actual, f"pbkdf2_sha256${salt}${expected_hex}")


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(segment: str) -> bytes:
    padding = "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(segment + padding)


def create_jwt(claims: Dict[str, Any], expires_in: int = JWT_EXPIRE_SECONDS) -> str:
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        **claims,
        "iat": now,
        "exp": now + expires_in,
    }
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    sig = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{payload_b64}.{_b64url_encode(sig)}"


def decode_jwt(token: str) -> Dict[str, Any]:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise ValueError("Malformed token")
        header_b64, payload_b64, sig_b64 = parts
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        expected_sig = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
        actual_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, actual_sig):
            raise ValueError("Invalid signature")
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        exp = int(payload.get("exp", 0))
        if exp <= int(time.time()):
            raise ValueError("Token expired")
        return payload
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired authentication token: {exc}",
        ) from exc


def serialize_auth_user(row: Dict[str, Any], station_name: Optional[str] = None) -> Dict[str, Any]:
    role = row.get("role") or "PUMP_OPERATOR"
    assigned_stations = row.get("assigned_stations") or row.get("station_ids") or []
    permissions = row.get("permissions") or ROLE_PERMISSIONS.get(role, [])
    primary_station_id = assigned_stations[0] if assigned_stations else None
    return {
        "id": row["id"],
        "dealerId": row.get("dealer_id") or "dealer-01",
        "fullName": row.get("full_name") or row.get("name") or "",
        "email": row.get("email") or "",
        "phone": row.get("phone") or None,
        "role": role,
        "plane": row.get("plane") or get_plane_for_role(role),
        "status": row.get("status") or "Active",
        "stationId": primary_station_id,
        "stationName": station_name,
        "assignedStations": assigned_stations,
        "permissions": permissions,
        "avatarUrl": row.get("avatar_url"),
        "lastActiveAt": row.get("last_active_at"),
        "createdAt": row.get("created_at"),
    }


def extract_bearer_token(request: Request) -> Optional[str]:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        return token or None
    return None


def get_current_user(request: Request) -> Dict[str, Any]:
    token = extract_bearer_token(request)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in again.",
        )
    payload = decode_jwt(token)
    if payload.get("type") not in (None, "access"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type.",
        )
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token subject missing.",
        )

    result = supabase.table("users").select("*").eq("id", user_id).limit(1).execute()
    rows = result.data or []
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authenticated user account not found.",
        )
    user_row = rows[0]
    if user_row.get("status") != "Active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is currently inactive.",
        )
    return user_row


def require_roles(*allowed_roles: str) -> Callable[[Dict[str, Any]], Dict[str, Any]]:
    def dependency(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
        if current_user.get("role") not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action.",
            )
        return current_user

    return dependency
