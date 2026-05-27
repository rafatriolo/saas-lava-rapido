from datetime import datetime, timedelta

from flask import Blueprint, jsonify, request

from .extensions import db
from .models import (
    Booking,
    CashTransaction,
    Customer,
    LoyaltyAccount,
    LoyaltyTransaction,
    NotificationLog,
    Service,
    StockItem,
    StockMovement,
    Vehicle,
    VehicleChecklist,
    WorkOrder,
)
from .validation import (
    normalize_phone,
    normalize_plate,
    is_valid_phone,
    validate_booking_payload,
    validate_customer_payload,
    validate_vehicle_payload,
)

api = Blueprint("api", __name__)


@api.get("/health")
def health():
    return jsonify({"status": "ok", "service": "lava-rapido-api"})


@api.get("/services")
def list_services():
    services = Service.query.order_by(Service.id.asc()).all()
    return jsonify(
        [
            {
                "id": service.id,
                "name": service.name,
                "description": service.description,
                "price": float(service.price),
                "duration_minutes": service.duration_minutes,
                "active": service.active,
            }
            for service in services
        ]
    )


@api.post("/services")
def create_service():
    payload = request.get_json(force=True)
    service = Service(
        name=payload["name"],
        description=payload.get("description"),
        price=payload["price"],
        duration_minutes=payload["duration_minutes"],
        active=payload.get("active", True),
    )
    db.session.add(service)
    db.session.commit()
    return jsonify({"id": service.id}), 201


@api.get("/customers")
def list_customers():
    customers = Customer.query.order_by(Customer.id.asc()).all()
    return jsonify(
        [
            {
                "id": customer.id,
                "name": customer.name,
                "phone": customer.phone,
                "plate": customer.plate,
                "vehicle_count": len(customer.vehicles),
                "latest_vehicle_plate": (
                    sorted(customer.vehicles, key=lambda vehicle: vehicle.id)[-1].plate
                    if customer.vehicles
                    else None
                ),
                "created_at": customer.created_at.isoformat(),
            }
            for customer in customers
        ]
    )


def serialize_customer(customer: Customer) -> dict:
    vehicles = sorted(customer.vehicles, key=lambda vehicle: vehicle.id)
    bookings = sorted(customer.bookings, key=lambda booking: booking.scheduled_at, reverse=True)
    latest_vehicle = vehicles[-1] if vehicles else None

    return {
        "id": customer.id,
        "name": customer.name,
        "phone": customer.phone,
        "plate": customer.plate,
        "vehicle_count": len(vehicles),
        "latest_vehicle_plate": latest_vehicle.plate if latest_vehicle else None,
        "created_at": customer.created_at.isoformat(),
        "vehicles": [
            {
                "id": vehicle.id,
                "plate": vehicle.plate,
                "model": vehicle.model,
                "color": vehicle.color,
                "created_at": vehicle.created_at.isoformat(),
            }
            for vehicle in vehicles
        ],
        "bookings": [
            {
                "id": booking.id,
                "scheduled_at": booking.scheduled_at.isoformat(),
                "status": booking.status,
                "service": booking.service.name if booking.service else None,
                "vehicle_plate": booking.vehicle.plate if booking.vehicle else None,
            }
            for booking in bookings[:5]
        ],
    }


@api.get("/customers/<int:customer_id>")
def get_customer(customer_id: int):
    customer = Customer.query.get_or_404(customer_id)
    return jsonify(serialize_customer(customer))


@api.put("/customers/<int:customer_id>")
def update_customer(customer_id: int):
    customer = Customer.query.get_or_404(customer_id)
    payload = request.get_json(force=True)

    errors = {}
    if not (payload.get("name") or "").strip():
        errors["name"] = "required"
    if not is_valid_phone(payload.get("phone", "")):
        errors["phone"] = "invalid"

    if errors:
        return jsonify({"errors": errors}), 400

    customer.name = payload["name"].strip()
    customer.phone = normalize_phone(payload["phone"])
    db.session.commit()

    return jsonify(serialize_customer(customer))


@api.delete("/customers/<int:customer_id>")
def delete_customer(customer_id: int):
    customer = Customer.query.get_or_404(customer_id)

    booking_ids = [booking.id for booking in Booking.query.filter_by(customer_id=customer.id).all()]
    loyalty_account = LoyaltyAccount.query.filter_by(customer_id=customer.id).first()

    if booking_ids:
        WorkOrder.query.filter(WorkOrder.booking_id.in_(booking_ids)).delete(synchronize_session=False)
        VehicleChecklist.query.filter(VehicleChecklist.booking_id.in_(booking_ids)).delete(synchronize_session=False)
        Booking.query.filter(Booking.id.in_(booking_ids)).delete(synchronize_session=False)

    if loyalty_account:
        LoyaltyTransaction.query.filter_by(loyalty_account_id=loyalty_account.id).delete(synchronize_session=False)
        db.session.delete(loyalty_account)

    Booking.query.filter_by(customer_id=customer.id).delete(synchronize_session=False)
    Vehicle.query.filter_by(customer_id=customer.id).delete(synchronize_session=False)
    VehicleChecklist.query.filter_by(customer_id=customer.id).delete(synchronize_session=False)
    NotificationLog.query.filter_by(customer_id=customer.id).delete(synchronize_session=False)
    db.session.delete(customer)
    db.session.commit()

    return jsonify({"status": "deleted"})


@api.post("/customers")
def create_customer():
    payload = request.get_json(force=True)
    errors = validate_customer_payload(payload)
    if errors:
        return jsonify({"errors": errors}), 400

    customer = Customer(
        name=payload["name"].strip(),
        phone=normalize_phone(payload["phone"]),
        plate=None,
    )
    db.session.add(customer)
    db.session.commit()
    return jsonify({"id": customer.id}), 201


@api.get("/vehicles")
def list_vehicles():
    vehicles = Vehicle.query.order_by(Vehicle.id.asc()).all()
    return jsonify(
        [
            {
                "id": vehicle.id,
                "customer_id": vehicle.customer_id,
                "customer": vehicle.customer.name if vehicle.customer else None,
                "plate": vehicle.plate,
                "model": vehicle.model,
                "color": vehicle.color,
                "created_at": vehicle.created_at.isoformat(),
            }
            for vehicle in vehicles
        ]
    )


@api.post("/vehicles")
def create_vehicle():
    payload = request.get_json(force=True)
    errors = validate_vehicle_payload(payload)
    if errors:
        return jsonify({"errors": errors}), 400

    customer_id = payload.get("customer_id")
    if customer_id in ("", None):
        customer_id = None
    else:
        try:
            customer_id = int(customer_id)
        except (TypeError, ValueError):
            return jsonify({"errors": {"customer_id": "invalid"}}), 400

    if customer_id is not None:
        customer = Customer.query.get(customer_id)
        if not customer:
            return jsonify({"errors": {"customer_id": "invalid"}}), 400

    vehicle = Vehicle(
        customer_id=customer_id,
        plate=normalize_plate(payload["plate"]),
        model=payload["model"].strip(),
        color=(payload.get("color") or None),
    )
    db.session.add(vehicle)
    db.session.commit()
    return jsonify({"id": vehicle.id}), 201


@api.get("/checklists")
def list_checklists():
    checklists = VehicleChecklist.query.order_by(VehicleChecklist.created_at.desc()).all()
    return jsonify(
        [
            {
                "id": checklist.id,
                "booking_id": checklist.booking_id,
                "vehicle": checklist.vehicle.plate if checklist.vehicle else None,
                "customer": checklist.customer.name if checklist.customer else None,
                "inspector_name": checklist.inspector_name,
                "exterior_damage": checklist.exterior_damage,
                "interior_items": checklist.interior_items,
                "fuel_level": checklist.fuel_level,
                "notes": checklist.notes,
                "created_at": checklist.created_at.isoformat(),
            }
            for checklist in checklists
        ]
    )


@api.post("/checklists")
def create_checklist():
    payload = request.get_json(force=True)
    checklist = VehicleChecklist(
        booking_id=payload.get("booking_id"),
        vehicle_id=payload.get("vehicle_id"),
        customer_id=payload.get("customer_id"),
        inspector_name=(payload.get("inspector_name") or "Equipe").strip(),
        exterior_damage=payload.get("exterior_damage"),
        interior_items=payload.get("interior_items"),
        fuel_level=payload.get("fuel_level"),
        notes=payload.get("notes"),
    )
    db.session.add(checklist)
    db.session.commit()
    return jsonify({"id": checklist.id}), 201


@api.get("/work-orders")
def list_work_orders():
    work_orders = WorkOrder.query.order_by(WorkOrder.created_at.desc()).all()
    return jsonify(
        [
            {
                "id": work_order.id,
                "booking_id": work_order.booking_id,
                "customer": work_order.booking.customer.name if work_order.booking and work_order.booking.customer else None,
                "vehicle": work_order.booking.vehicle.plate if work_order.booking and work_order.booking.vehicle else None,
                "service": work_order.booking.service.name if work_order.booking and work_order.booking.service else None,
                "assigned_to": work_order.assigned_to,
                "status": work_order.status,
                "priority": work_order.priority,
                "notes": work_order.notes,
                "created_at": work_order.created_at.isoformat(),
            }
            for work_order in work_orders
        ]
    )


@api.post("/work-orders")
def create_work_order():
    payload = request.get_json(force=True)
    work_order = WorkOrder(
        booking_id=payload.get("booking_id"),
        assigned_to=(payload.get("assigned_to") or "Lavador").strip(),
        status=payload.get("status", "open"),
        priority=payload.get("priority", "normal"),
        notes=payload.get("notes"),
    )
    db.session.add(work_order)
    db.session.commit()
    return jsonify({"id": work_order.id}), 201


@api.get("/cash-transactions")
def list_cash_transactions():
    transactions = CashTransaction.query.order_by(CashTransaction.created_at.desc()).all()
    return jsonify(
        [
            {
                "id": transaction.id,
                "kind": transaction.kind,
                "amount": float(transaction.amount),
                "category": transaction.category,
                "employee_name": transaction.employee_name,
                "notes": transaction.notes,
                "created_at": transaction.created_at.isoformat(),
            }
            for transaction in transactions
        ]
    )


@api.post("/cash-transactions")
def create_cash_transaction():
    payload = request.get_json(force=True)
    transaction = CashTransaction(
        kind=payload["kind"],
        amount=payload["amount"],
        category=payload["category"],
        employee_name=payload.get("employee_name"),
        notes=payload.get("notes"),
    )
    db.session.add(transaction)
    db.session.commit()
    return jsonify({"id": transaction.id}), 201


@api.get("/stock-items")
def list_stock_items():
    items = StockItem.query.order_by(StockItem.name.asc()).all()
    return jsonify(
        [
            {
                "id": item.id,
                "name": item.name,
                "unit": item.unit,
                "quantity": float(item.quantity),
                "minimum_quantity": float(item.minimum_quantity),
                "active": item.active,
                "created_at": item.created_at.isoformat(),
            }
            for item in items
        ]
    )


@api.post("/stock-items")
def create_stock_item():
    payload = request.get_json(force=True)
    item = StockItem(
        name=payload["name"],
        unit=payload.get("unit", "un"),
        quantity=payload.get("quantity", 0),
        minimum_quantity=payload.get("minimum_quantity", 0),
        active=payload.get("active", True),
    )
    db.session.add(item)
    db.session.commit()
    return jsonify({"id": item.id}), 201


@api.get("/stock-movements")
def list_stock_movements():
    movements = StockMovement.query.order_by(StockMovement.created_at.desc()).all()
    return jsonify(
        [
            {
                "id": movement.id,
                "stock_item": movement.stock_item.name if movement.stock_item else None,
                "direction": movement.direction,
                "quantity": float(movement.quantity),
                "note": movement.note,
                "created_at": movement.created_at.isoformat(),
            }
            for movement in movements
        ]
    )


@api.post("/stock-movements")
def create_stock_movement():
    payload = request.get_json(force=True)
    movement = StockMovement(
        stock_item_id=payload["stock_item_id"],
        direction=payload["direction"],
        quantity=payload["quantity"],
        note=payload.get("note"),
    )
    db.session.add(movement)
    db.session.commit()
    return jsonify({"id": movement.id}), 201


@api.get("/loyalty-accounts")
def list_loyalty_accounts():
    accounts = LoyaltyAccount.query.order_by(LoyaltyAccount.updated_at.desc()).all()
    return jsonify(
        [
            {
                "id": account.id,
                "customer_id": account.customer_id,
                "customer": account.customer.name if account.customer else None,
                "visits_count": account.visits_count,
                "free_washes": account.free_washes,
                "cashback_balance": float(account.cashback_balance),
                "updated_at": account.updated_at.isoformat(),
            }
            for account in accounts
        ]
    )


@api.post("/loyalty-accounts")
def create_loyalty_account():
    payload = request.get_json(force=True)
    account = LoyaltyAccount(
        customer_id=payload["customer_id"],
        visits_count=payload.get("visits_count", 0),
        free_washes=payload.get("free_washes", 0),
        cashback_balance=payload.get("cashback_balance", 0),
    )
    db.session.add(account)
    db.session.commit()
    return jsonify({"id": account.id}), 201


@api.get("/notifications")
def list_notifications():
    notifications = NotificationLog.query.order_by(NotificationLog.sent_at.desc()).all()
    return jsonify(
        [
            {
                "id": notification.id,
                "customer": notification.customer.name if notification.customer else None,
                "channel": notification.channel,
                "status": notification.status,
                "message": notification.message,
                "sent_at": notification.sent_at.isoformat(),
            }
            for notification in notifications
        ]
    )


@api.post("/notifications")
def create_notification():
    payload = request.get_json(force=True)
    notification = NotificationLog(
        customer_id=payload["customer_id"],
        channel=payload["channel"],
        status=payload.get("status", "queued"),
        message=payload["message"],
    )
    db.session.add(notification)
    db.session.commit()
    return jsonify({"id": notification.id}), 201


@api.get("/reports/summary")
def reports_summary():
    total_revenue = db.session.query(db.func.coalesce(db.func.sum(CashTransaction.amount), 0)).scalar()
    low_stock = StockItem.query.filter(StockItem.quantity <= StockItem.minimum_quantity).count()
    open_work_orders = WorkOrder.query.filter(WorkOrder.status != "done").count()
    active_loyalty = LoyaltyAccount.query.count()

    return jsonify(
        {
            "metrics": {
                "total_revenue": float(total_revenue or 0),
                "low_stock": low_stock,
                "open_work_orders": open_work_orders,
                "active_loyalty": active_loyalty,
            }
        }
    )


@api.get("/bookings")
def list_bookings():
    bookings = Booking.query.order_by(Booking.scheduled_at.asc()).all()
    return jsonify(
        [
            {
                "id": booking.id,
                "customer": {
                    "id": booking.customer.id,
                    "name": booking.customer.name,
                    "phone": booking.customer.phone,
                },
                "vehicle": {
                    "id": booking.vehicle.id if booking.vehicle else None,
                    "plate": booking.vehicle.plate if booking.vehicle else None,
                    "model": booking.vehicle.model if booking.vehicle else None,
                    "color": booking.vehicle.color if booking.vehicle else None,
                },
                "service": {
                    "id": booking.service.id if booking.service else None,
                    "name": booking.service.name if booking.service else None,
                    "price": float(booking.service.price) if booking.service else None,
                },
                "scheduled_at": booking.scheduled_at.isoformat(),
                "status": booking.status,
                "notes": booking.notes,
            }
            for booking in bookings
        ]
    )


@api.post("/bookings")
def create_booking():
    payload = request.get_json(force=True)
    errors = validate_booking_payload(payload)
    if errors:
        return jsonify({"errors": errors}), 400

    customer = Customer(
        name=payload["customer"]["name"].strip(),
        phone=normalize_phone(payload["customer"]["phone"]),
        plate=normalize_plate(payload["vehicle"]["plate"]),
    )
    db.session.add(customer)
    db.session.flush()

    vehicle = Vehicle(
        customer_id=customer.id,
        plate=normalize_plate(payload["vehicle"]["plate"]),
        model=payload["vehicle"]["model"].strip(),
        color=(payload["vehicle"].get("color") or None),
    )
    db.session.add(vehicle)
    db.session.flush()

    scheduled_at = datetime.fromisoformat(payload["scheduled_at"])
    booking = Booking(
        customer_id=customer.id,
        vehicle_id=vehicle.id,
        service_id=payload["service_id"],
        scheduled_at=scheduled_at,
        status=payload.get("status", "scheduled"),
        notes=payload.get("notes"),
    )
    db.session.add(booking)
    db.session.commit()

    return jsonify({"id": booking.id}), 201


@api.get("/dashboard")
def dashboard():
    now = datetime.utcnow()
    bookings_today = Booking.query.filter(Booking.scheduled_at >= now.replace(hour=0, minute=0, second=0, microsecond=0)).count()
    upcoming = Booking.query.filter(Booking.scheduled_at >= now).order_by(Booking.scheduled_at.asc()).limit(5).all()

    return jsonify(
        {
            "metrics": {
                "bookings_today": bookings_today,
                "occupancy_rate": 84,
                "average_ticket": 96.0,
                "average_duration_minutes": 42,
            },
            "upcoming": [
                {
                    "id": booking.id,
                    "client": booking.customer.name,
                    "plate": booking.vehicle.plate if booking.vehicle else None,
                    "service": booking.service.name if booking.service else None,
                    "time": booking.scheduled_at.strftime("%H:%M"),
                    "status": booking.status,
                }
                for booking in upcoming
            ],
        }
    )


@api.post("/seed")
def seed():
    if Service.query.count() == 0:
        services = [
            Service(name="Lavagem Express", description="Limpeza rápida externa", price=39.0, duration_minutes=25),
            Service(name="Completo Premium", description="Lavagem, cera e acabamento", price=89.0, duration_minutes=45),
            Service(name="Detalhamento", description="Interior, exterior e proteção", price=149.0, duration_minutes=90),
        ]
        db.session.add_all(services)
        db.session.flush()

        customer = Customer(name="Carlos Mendes", phone="(11) 99999-9999", plate="BRA-4C21")
        db.session.add(customer)
        db.session.flush()

        vehicle = Vehicle(customer_id=customer.id, plate="BRA4C21", model="SUV", color="Preto")
        db.session.add(vehicle)
        db.session.flush()

        db.session.add(
            Booking(
                customer_id=customer.id,
                vehicle_id=vehicle.id,
                service_id=services[1].id,
                scheduled_at=datetime.utcnow() + timedelta(minutes=30),
                status="in_progress",
            )
        )
        db.session.commit()

    return jsonify({"status": "seeded"})
