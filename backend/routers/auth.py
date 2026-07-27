from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from supabase import create_client

from config import settings
from models.schemas import OAuthExchange, TokenResponse, UserLogin, UserRegister

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def _supabase():
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)


def _create_token(user_id: str, email: str) -> str:
    expire = datetime.utcnow() + timedelta(days=settings.JWT_EXPIRE_DAYS)
    payload = {"sub": user_id, "email": email, "exp": expire}
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def get_current_user(token: str = Depends(oauth2_scheme)) -> dict:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        user_id = payload.get("sub")
        email = payload.get("email")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {"id": user_id, "email": email}
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


@router.post("/register", response_model=TokenResponse)
async def register(data: UserRegister):
    sb = _supabase()
    try:
        result = sb.auth.admin.create_user(
            {
                "email": data.email,
                "password": data.password,
                "email_confirm": True,
                "user_metadata": {"full_name": data.full_name},
            }
        )
        user = result.user
        if not user:
            raise HTTPException(status_code=400, detail="Registration failed")

        # Insert profile
        try:
            sb.table("profiles").insert(
                {
                    "id": user.id,
                    "email": data.email,
                    "full_name": data.full_name,
                }
            ).execute()
        except Exception:
            pass  # Profile may already exist or table may not exist yet

        token = _create_token(user.id, data.email)
        return TokenResponse(
            access_token=token,
            token_type="bearer",
            user={"id": user.id, "email": data.email, "full_name": data.full_name},
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin):
    sb = _supabase()
    try:
        result = sb.auth.sign_in_with_password({"email": data.email, "password": data.password})
        user = result.user
        if not user:
            raise HTTPException(status_code=401, detail="Invalid credentials")

        full_name = ""
        try:
            profile = sb.table("profiles").select("full_name").eq("id", user.id).single().execute()
            full_name = profile.data.get("full_name", "") if profile.data else ""
        except Exception:
            pass

        token = _create_token(user.id, user.email)
        return TokenResponse(
            access_token=token,
            token_type="bearer",
            user={"id": user.id, "email": user.email, "full_name": full_name},
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid credentials")


@router.get("/me")
async def me(current_user: dict = Depends(get_current_user)):
    sb = _supabase()
    try:
        profile = (
            sb.table("profiles").select("*").eq("id", current_user["id"]).single().execute()
        )
        return profile.data or current_user
    except Exception:
        return current_user


@router.get("/google")
async def google_oauth():
    callback = f"{settings.FRONTEND_URL}/auth/callback"
    url = f"{settings.SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to={callback}"
    return RedirectResponse(url)


@router.get("/linkedin")
async def linkedin_oauth():
    callback = f"{settings.FRONTEND_URL}/auth/callback"
    url = f"{settings.SUPABASE_URL}/auth/v1/authorize?provider=linkedin_oidc&redirect_to={callback}"
    return RedirectResponse(url)


@router.post("/oauth-exchange", response_model=TokenResponse)
async def oauth_exchange(body: OAuthExchange):
    sb = _supabase()
    try:
        result = sb.auth.get_user(body.access_token)
        u = result.user
        if not u:
            raise HTTPException(status_code=401, detail="Invalid OAuth token")
        full_name = u.user_metadata.get("full_name") or u.user_metadata.get("name", "")
        try:
            sb.table("profiles").upsert({
                "id": u.id,
                "email": u.email,
                "full_name": full_name,
            }).execute()
        except Exception:
            pass
        token = _create_token(u.id, u.email)
        return TokenResponse(
            access_token=token,
            token_type="bearer",
            user={"id": u.id, "email": u.email, "full_name": full_name},
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail="OAuth token verification failed")
