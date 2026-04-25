from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    database_url: str
    admin_secret_key: str
    rate_limit_max: int = 1
    rate_limit_window: int = 86400
    allowed_countries: str = "GH"
    ipinfo_token: str = ""
    cors_origins: str = "http://localhost:3000"
    environment: str = "development"

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",")]

    @property
    def allowed_countries_list(self) -> list[str]:
        return [c.strip().upper() for c in self.allowed_countries.split(",")]

    # class Config:
    #     env_file = ".env"


@lru_cache
def get_settings() -> Settings:
    return Settings()
