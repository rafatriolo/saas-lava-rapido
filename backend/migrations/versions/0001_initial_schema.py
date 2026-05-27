"""initial schema

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-05-27 00:00:00.000000

"""

from alembic import op
from sqlalchemy import inspect, text

# revision identifiers, used by Alembic.
revision = "0001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    inspector = inspect(bind)

    if not inspector.has_table("customers"):
        op.execute(
            """
            CREATE TABLE customers (
                id INTEGER NOT NULL AUTO_INCREMENT,
                name VARCHAR(120) NOT NULL,
                phone VARCHAR(30) NOT NULL,
                plate VARCHAR(20) NULL,
                created_at DATETIME NOT NULL,
                PRIMARY KEY (id)
            ) ENGINE=InnoDB
            """
        )
    else:
        customer_columns = {column["name"]: column for column in inspector.get_columns("customers")}
        plate_column = customer_columns.get("plate")
        if plate_column is not None and not plate_column["nullable"]:
            op.execute(
                text("ALTER TABLE customers MODIFY COLUMN plate VARCHAR(20) NULL")
            )

    if not inspector.has_table("services"):
        op.execute(
            """
            CREATE TABLE services (
                id INTEGER NOT NULL AUTO_INCREMENT,
                name VARCHAR(120) NOT NULL,
                description VARCHAR(255) NULL,
                price NUMERIC(10, 2) NOT NULL,
                duration_minutes INTEGER NOT NULL,
                active BOOLEAN NOT NULL DEFAULT TRUE,
                PRIMARY KEY (id)
            ) ENGINE=InnoDB
            """
        )

    if not inspector.has_table("vehicles"):
        op.execute(
            """
            CREATE TABLE vehicles (
                id INTEGER NOT NULL AUTO_INCREMENT,
                customer_id INTEGER NULL,
                plate VARCHAR(20) NOT NULL,
                model VARCHAR(120) NOT NULL,
                color VARCHAR(60) NULL,
                created_at DATETIME NOT NULL,
                PRIMARY KEY (id),
                CONSTRAINT fk_vehicles_customer_id_customers
                    FOREIGN KEY (customer_id) REFERENCES customers (id)
            ) ENGINE=InnoDB
            """
        )

    if not inspector.has_table("bookings"):
        op.execute(
            """
            CREATE TABLE bookings (
                id INTEGER NOT NULL AUTO_INCREMENT,
                customer_id INTEGER NOT NULL,
                vehicle_id INTEGER NULL,
                service_id INTEGER NOT NULL,
                scheduled_at DATETIME NOT NULL,
                status VARCHAR(32) NOT NULL DEFAULT 'scheduled',
                notes VARCHAR(255) NULL,
                created_at DATETIME NOT NULL,
                PRIMARY KEY (id),
                CONSTRAINT fk_bookings_customer_id_customers
                    FOREIGN KEY (customer_id) REFERENCES customers (id),
                CONSTRAINT fk_bookings_vehicle_id_vehicles
                    FOREIGN KEY (vehicle_id) REFERENCES vehicles (id),
                CONSTRAINT fk_bookings_service_id_services
                    FOREIGN KEY (service_id) REFERENCES services (id)
            ) ENGINE=InnoDB
            """
        )
    else:
        booking_columns = {column["name"]: column for column in inspector.get_columns("bookings")}
        if "vehicle_id" not in booking_columns:
            op.execute(
                text(
                    "ALTER TABLE bookings "
                    "ADD COLUMN vehicle_id INTEGER NULL AFTER customer_id"
                )
            )

        foreign_keys = inspector.get_foreign_keys("bookings")
        fk_vehicle = [
            fk
            for fk in foreign_keys
            if fk.get("constrained_columns") == ["vehicle_id"]
        ]
        if not fk_vehicle:
            op.create_foreign_key(
                "fk_bookings_vehicle_id_vehicles",
                "bookings",
                "vehicles",
                ["vehicle_id"],
                ["id"],
            )


def downgrade():
    pass
