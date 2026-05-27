import os
from pathlib import Path

from flask import Flask
from flask_cors import CORS
from flask_migrate import upgrade

from .config import Config
from .extensions import db, migrate
from .models import Service
from .routes import api


def create_app(config_class: type[Config] = Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)

    allowed_origins = {
        origin.strip()
        for origin in app.config["CORS_ORIGINS"].split(",")
        if origin.strip()
    }
    allowed_origins.update(
        {
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        }
    )

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": sorted(allowed_origins),
                "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            }
        },
    )

    project_root = Path(__file__).resolve().parent.parent
    migrations_dir = project_root / "migrations"

    db.init_app(app)
    migrate.init_app(app, db, directory=str(migrations_dir))
    app.register_blueprint(api, url_prefix="/api")

    with app.app_context():
        if migrations_dir.exists() and os.getenv("DISABLE_AUTO_DB_UPGRADE") not in {"1", "true", "True"}:
            upgrade()
        ensure_default_services()

    return app


def ensure_default_services() -> None:
    if Service.query.count() > 0:
        return

    db.session.add_all(
        [
            Service(
                name="Lavagem Completa",
                description="Limpeza completa externa e interna",
                price=89.0,
                duration_minutes=45,
            ),
            Service(
                name="Lavagem Simples",
                description="Lavagem externa rápida",
                price=39.0,
                duration_minutes=25,
            ),
            Service(
                name="Higienização Interna",
                description="Limpeza interna detalhada",
                price=149.0,
                duration_minutes=90,
            ),
        ]
    )
    db.session.commit()
