import os
from pathlib import Path

from flask import Flask, render_template, send_from_directory
from flask_cors import CORS

BACKEND_DIR = Path(__file__).resolve().parent
STATIC_FOLDER = BACKEND_DIR / "static"
STATIC_FOLDER.mkdir(exist_ok=True)


def create_app():
    frontend_origins = [
        origin.strip()
        for origin in os.environ.get(
            "FRONTEND_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
        ).split(",")
        if origin.strip()
    ]

    application = Flask(
        __name__,
        template_folder=str(BACKEND_DIR / "templates"),
        static_folder=None,
    )
    CORS(
        application,
        resources={
            r"/*": {
                "origins": frontend_origins,
                "methods": ["GET", "POST", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization"],
            }
        },
    )

    @application.route("/")
    def index():
        return render_template("index.html")

    @application.route("/static/<path:filename>")
    def serve_static(filename):
        return send_from_directory(STATIC_FOLDER, filename)

    from routes.climate import bp as climate_blueprint
    from routes.indices import bp as indices_blueprint
    from routes.reports import bp as reports_blueprint

    application.register_blueprint(climate_blueprint)
    application.register_blueprint(indices_blueprint)
    application.register_blueprint(reports_blueprint)
    return application


app = create_app()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host="0.0.0.0", port=port, debug=debug)
