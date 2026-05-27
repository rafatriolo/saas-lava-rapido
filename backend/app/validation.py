import re


def normalize_plate(value: str) -> str:
    cleaned = re.sub(r'[^A-Z0-9]', '', (value or '').upper())
    return cleaned[:7]


def normalize_phone(value: str) -> str:
    return re.sub(r'\D', '', value or '')[:11]


def is_valid_plate(value: str) -> bool:
    return len(normalize_plate(value)) == 7


def is_valid_phone(value: str) -> bool:
    digits = normalize_phone(value)
    return len(digits) in (10, 11)


def validate_customer_payload(payload: dict) -> dict:
    errors = {}

    if not (payload.get('name') or '').strip():
        errors['name'] = 'required'
    if not is_valid_phone(payload.get('phone', '')):
        errors['phone'] = 'invalid'

    return errors


def validate_vehicle_payload(payload: dict) -> dict:
    errors = {}

    if not is_valid_plate(payload.get('plate', '')):
        errors['plate'] = 'invalid'
    if not (payload.get('model') or '').strip():
        errors['model'] = 'required'

    return errors


def validate_booking_payload(payload: dict) -> dict:
    errors = {}
    customer = payload.get('customer') or {}
    vehicle = payload.get('vehicle') or {}

    if not (customer.get('name') or '').strip():
        errors['customer.name'] = 'required'
    if not is_valid_phone(customer.get('phone', '')):
        errors['customer.phone'] = 'invalid'
    if not is_valid_plate(vehicle.get('plate', '')):
        errors['vehicle.plate'] = 'invalid'
    if not (vehicle.get('model') or '').strip():
        errors['vehicle.model'] = 'required'

    if not payload.get('scheduled_at'):
        errors['scheduled_at'] = 'required'

    if not payload.get('service_id'):
        errors['service_id'] = 'required'

    return errors
