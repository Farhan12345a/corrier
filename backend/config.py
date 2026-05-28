from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    ANTHROPIC_API_KEY: str = ""
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_KEY: str = ""
    REDDIT_CLIENT_ID: str = ""
    REDDIT_CLIENT_SECRET: str = ""
    REDDIT_USER_AGENT: str = "CareerForge/1.0"
    JSEARCH_API_KEY: str = ""
    CARTESIA_API_KEY: str = ""
    EVENTBRITE_API_KEY: str = ""
    JWT_SECRET: str = "changeme"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_DAYS: int = 30
    FRONTEND_URL: str = "http://localhost:1420"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
