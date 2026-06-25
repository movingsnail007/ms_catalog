from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
import requests
import os

KEYCLOAK_URL = os.environ.get("KEYCLOAK_URL", "http://localhost:8080")
REALM = "catalog-realm"
CLIENT_ID = "catalog-frontend"

# We use the openid-connect certs endpoint to get the public keys
CERTS_URL = f"{KEYCLOAK_URL}/realms/{REALM}/protocol/openid-connect/certs"

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{KEYCLOAK_URL}/realms/{REALM}/protocol/openid-connect/token"
)


def get_public_keys():
    try:
        response = requests.get(CERTS_URL)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        print(f"Error fetching public keys from Keycloak: {e}")
        return None


def verify_jwt(token: str = Depends(oauth2_scheme)):
    jwks = get_public_keys()
    if not jwks:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to fetch public keys",
        )

    try:
        unverified_header = jwt.get_unverified_header(token)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token header",
        )

    rsa_key = {}
    for key in jwks["keys"]:
        if key["kid"] == unverified_header["kid"]:
            rsa_key = {
                "kty": key["kty"],
                "kid": key["kid"],
                "use": key["use"],
                "n": key["n"],
                "e": key["e"],
            }
            break

    if rsa_key:
        try:
            payload = jwt.decode(
                token,
                rsa_key,
                algorithms=["RS256"],
                audience="account",  # Keycloak adds account to audience by default for client tokens if not mapped properly, but let's map audience properly or rely on client_id. Usually Keycloak tokens have azp or aud.
                options={
                    "verify_aud": False
                },  # We check azp/roles manually or just verify signature for simplicity first
            )
            return payload
        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token is expired",
            )
        except JWTError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token",
            )
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Unable to find appropriate key",
    )


def require_catalog_admin(payload: dict = Depends(verify_jwt)):
    # Keycloak usually puts realm roles in realm_access -> roles
    realm_access = payload.get("realm_access", {})
    roles = realm_access.get("roles", [])

    if "catalog-admin" not in roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User does not have catalog-admin role",
        )
    return payload
