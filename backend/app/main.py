import random
import string
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, inspect, text
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.database import Base, SessionLocal, engine, get_db
from app.models import (
    Category,
    MenuItem,
    ModifierGroup,
    ModifierOption,
    Order,
    OrderItem,
    Payment,
    User,
)
from app.schemas import (
    AuthResponse,
    CategoryOut,
    DynamicMenuResponse,
    LoginRequest,
    MenuItemOut,
    ModifierGroupOut,
    ModifierOptionOut,
    OrderCreateRequest,
    OrderItemOut,
    OrderOut,
    PaymentMethodInfo,
    PaymentOut,
    RegisterRequest,
    UpdatePromoPreferencesRequest,
    UserResponse,
)
from app.security import create_access_token, decode_access_token, hash_password, verify_password
from app.seed import seed_database


PAYMENT_METHODS: list[PaymentMethodInfo] = [
    PaymentMethodInfo(
        code="qris",
        name="QRIS",
        category="QR Instant",
        fee_idr=0,
        eta_label="Instant",
        description="Scan with BCA Mobile, Livin', GoPay, OVO, DANA, or any Indonesian bank app",
    ),
    PaymentMethodInfo(
        code="gopay",
        name="GoPay",
        category="E-Wallet",
        fee_idr=0,
        eta_label="Instant",
        description="Confirm directly in your Gojek or GoPay app",
    ),
    PaymentMethodInfo(
        code="ovo",
        name="OVO",
        category="E-Wallet",
        fee_idr=0,
        eta_label="Instant",
        description="Push notification sent to your registered OVO phone number",
    ),
    PaymentMethodInfo(
        code="dana",
        name="DANA",
        category="E-Wallet",
        fee_idr=0,
        eta_label="Instant",
        description="Pay from DANA balance without switching cards",
    ),
    PaymentMethodInfo(
        code="shopeepay",
        name="ShopeePay",
        category="E-Wallet",
        fee_idr=0,
        eta_label="Instant",
        description="Fast checkout via ShopeePay QR or app deep link",
    ),
    PaymentMethodInfo(
        code="bca_va",
        name="BCA Virtual Account",
        category="Bank Transfer",
        fee_idr=0,
        eta_label="1–2 min",
        description="Transfer via myBCA, BCA mobile, or KlikBCA using a dedicated VA number",
    ),
]


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    # Lightweight additive column check for existing local dev DBs
    inspector = inspect(engine)
    if "users" in inspector.get_table_names():
        cols = {c["name"] for c in inspector.get_columns("users")}
        with engine.begin() as conn:
            if "email_opt_in" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN email_opt_in BOOLEAN NOT NULL DEFAULT TRUE"))
            if "whatsapp_opt_in" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN whatsapp_opt_in BOOLEAN NOT NULL DEFAULT TRUE"))
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


settings = get_settings()
app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_optional_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    payload = decode_access_token(token)
    if not payload or not payload.get("sub"):
        return None
    return db.query(User).filter(User.id == payload["sub"]).first()


def _serialize_user(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        loyalty_points=user.loyalty_points,
        email_opt_in=user.email_opt_in,
        whatsapp_opt_in=user.whatsapp_opt_in,
    )


def _serialize_payment(payment: Payment) -> PaymentOut:
    return PaymentOut(
        id=payment.id,
        order_id=payment.order_id,
        method=payment.method,
        provider_ref=payment.provider_ref,
        amount_idr=payment.amount_idr,
        status=payment.status,
        payment_payload=payment.payment_payload_json,
        expires_at=payment.expires_at,
        paid_at=payment.paid_at,
    )


def _serialize_order(order: Order) -> OrderOut:
    latest_payment = order.payments[-1] if order.payments else None
    return OrderOut(
        id=order.id,
        order_code=order.order_code,
        queue_number=order.queue_number,
        customer_name=order.customer_name,
        customer_phone=order.customer_phone,
        is_guest=order.is_guest,
        fulfillment_type=order.fulfillment_type,
        table_number=order.table_number,
        pickup_slot=order.pickup_slot,
        notes=order.notes,
        subtotal_idr=order.subtotal_idr,
        tax_idr=order.tax_idr,
        total_idr=order.total_idr,
        status=order.status,
        created_at=order.created_at,
        items=[
            OrderItemOut(
                id=oi.id,
                menu_item_id=oi.menu_item_id,
                item_name=oi.item_name,
                quantity=oi.quantity,
                unit_price_idr=oi.unit_price_idr,
                customizations=oi.customizations_json,
                line_total_idr=oi.line_total_idr,
            )
            for oi in order.items
        ],
        payment=_serialize_payment(latest_payment) if latest_payment else None,
    )


def _build_payment_payload(method: str, order_code: str, amount_idr: int, phone: str) -> tuple[str, dict]:
    suffix = "".join(random.choices(string.digits, k=8))
    if method == "qris":
        ref = f"QRIS-KK-{suffix}"
        # Realistic EMVCo-style QRIS payload string for display & QR rendering
        qris_string = (
            f"00020101021226610014ID.CO.KOPIKITA01189360052300001248120215ID1024312094812"
            f"520458145303360540{len(str(amount_idr)):02d}{amount_idr}5802ID5910KOPI KITA 6015JAKARTA SELATAN"
            f"62160512{order_code}6304A8F2"
        )
        return ref, {
            "merchant_name": "KOPI KITA — KEMANG",
            "nmid": "ID1024312094812",
            "qr_string": qris_string,
            "instruction": "Open any QRIS-enabled bank or e-wallet app and scan this code.",
        }
    if method == "bca_va":
        va_number = f"39012{suffix[:10]}"
        ref = f"BCAVA-{suffix}"
        return ref, {
            "bank_name": "Bank Central Asia (BCA)",
            "va_number": va_number,
            "account_name": "PT KOPI KITA NUSANTARA",
            "instruction": "Open myBCA or BCA mobile, select m-Transfer > BCA Virtual Account, and enter the number above.",
        }
    wallet_labels = {
        "gopay": ("GoPay", "Gojek / GoPay"),
        "ovo": ("OVO", "OVO"),
        "dana": ("DANA", "DANA"),
        "shopeepay": ("ShopeePay", "Shopee / ShopeePay"),
    }
    label, app_name = wallet_labels.get(method, (method.upper(), method.upper()))
    ref = f"{method.upper()}-{suffix}"
    return ref, {
        "wallet_name": label,
        "phone_target": phone or "0812-••••-7890",
        "deep_link": f"{method}://pay?merchant=kopikita&ref={ref}&amount={amount_idr}",
        "instruction": f"Approve the payment prompt in your {app_name} app within 15 minutes.",
    }


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    return {
        "status": "ok",
        "service": "kopi-kita-api",
        "dialect": engine.dialect.name,
        "menu_items": db.query(MenuItem).count(),
    }


@app.post("/api/auth/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        phone=payload.phone.strip(),
        password_hash=hash_password(payload.password),
        loyalty_points=50,
        email_opt_in=payload.email_opt_in,
        whatsapp_opt_in=payload.whatsapp_opt_in,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=_serialize_user(user))


@app.post("/api/auth/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=_serialize_user(user))


@app.get("/api/auth/me", response_model=UserResponse)
def me(user: User | None = Depends(get_optional_user)):
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return _serialize_user(user)


@app.patch("/api/auth/preferences", response_model=UserResponse)
def update_promo_preferences(
    payload: UpdatePromoPreferencesRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    if payload.phone is not None:
        user.phone = payload.phone.strip()
    if payload.email_opt_in is not None:
        user.email_opt_in = payload.email_opt_in
    if payload.whatsapp_opt_in is not None:
        user.whatsapp_opt_in = payload.whatsapp_opt_in
    db.commit()
    db.refresh(user)
    return _serialize_user(user)


@app.get("/api/menu", response_model=DynamicMenuResponse)
def get_menu(
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    cats = db.query(Category).order_by(Category.sort_order).all()
    counts = dict(
        db.query(MenuItem.category_id, func.count(MenuItem.id))
        .filter(MenuItem.is_available.is_(True))
        .group_by(MenuItem.category_id)
        .all()
    )

    query = (
        db.query(MenuItem)
        .options(joinedload(MenuItem.category))
        .filter(MenuItem.is_available.is_(True))
    )
    if category and category != "all":
        query = query.join(Category).filter(Category.slug == category)
    if search and search.strip():
        term = f"%{search.strip().lower()}%"
        query = query.filter(
            func.lower(MenuItem.name).like(term)
            | func.lower(MenuItem.description).like(term)
            | func.lower(MenuItem.origin).like(term)
        )

    items = query.order_by(MenuItem.sort_order).all()
    groups = (
        db.query(ModifierGroup)
        .options(joinedload(ModifierGroup.options))
        .order_by(ModifierGroup.sort_order)
        .all()
    )

    return DynamicMenuResponse(
        categories=[
            CategoryOut(
                id=c.id,
                slug=c.slug,
                name=c.name,
                description=c.description,
                item_count=counts.get(c.id, 0),
            )
            for c in cats
        ],
        items=[
            MenuItemOut(
                id=item.id,
                category_id=item.category_id,
                category_slug=item.category.slug,
                category_name=item.category.name,
                slug=item.slug,
                name=item.name,
                description=item.description,
                roast_note=item.roast_note,
                origin=item.origin,
                base_price_idr=item.base_price_idr,
                drink_type=item.drink_type,
                accent_hex=item.accent_hex,
                is_available=item.is_available,
                is_signature=item.is_signature,
                supports_temp=item.supports_temp,
                supports_ice=item.supports_ice,
                supports_sugar=item.supports_sugar,
                supports_milk=item.supports_milk,
            )
            for item in items
        ],
        modifier_groups=[
            ModifierGroupOut(
                id=g.id,
                slug=g.slug,
                name=g.name,
                selection_type=g.selection_type,
                required=g.required,
                options=[
                    ModifierOptionOut(
                        id=o.id,
                        slug=o.slug,
                        label=o.label,
                        price_delta_idr=o.price_delta_idr,
                        is_default=o.is_default,
                    )
                    for o in sorted(g.options, key=lambda x: x.sort_order)
                ],
            )
            for g in groups
        ],
    )


@app.get("/api/payments/methods", response_model=list[PaymentMethodInfo])
def list_payment_methods():
    return PAYMENT_METHODS


@app.post("/api/orders", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreateRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if payload.fulfillment_type == "dine_in" and not (payload.table_number and payload.table_number.strip()):
        raise HTTPException(status_code=422, detail="Table number is required for dine-in orders")

    # Build modifier delta lookup from DB so pricing is 100% server-authoritative
    options_by_group: dict[str, dict[str, ModifierOption]] = {}
    groups = db.query(ModifierGroup).options(joinedload(ModifierGroup.options)).all()
    for g in groups:
        options_by_group[g.slug] = {o.slug: o for o in g.options}

    subtotal = 0
    order_items_to_create: list[OrderItem] = []

    for req_item in payload.items:
        menu_item = db.query(MenuItem).filter(MenuItem.id == req_item.menu_item_id).first()
        if not menu_item or not menu_item.is_available:
            raise HTTPException(status_code=404, detail=f"Menu item {req_item.menu_item_id} is unavailable")

        unit_price = menu_item.base_price_idr
        cust = req_item.customizations

        # Apply size delta (non-pastry)
        if menu_item.drink_type != "pastry":
            size_opt = options_by_group.get("size", {}).get(cust.size)
            if size_opt:
                unit_price += size_opt.price_delta_idr

            if menu_item.supports_milk and cust.milk:
                milk_opt = options_by_group.get("milk", {}).get(cust.milk)
                if milk_opt:
                    unit_price += milk_opt.price_delta_idr

            for addon_slug in cust.addons:
                addon_opt = options_by_group.get("addons", {}).get(addon_slug)
                if addon_opt:
                    unit_price += addon_opt.price_delta_idr

        line_total = unit_price * req_item.quantity
        subtotal += line_total

        order_items_to_create.append(
            OrderItem(
                menu_item_id=menu_item.id,
                item_name=menu_item.name,
                quantity=req_item.quantity,
                unit_price_idr=unit_price,
                customizations_json=cust.model_dump(),
                line_total_idr=line_total,
            )
        )

    # Indonesia PB1 restaurant tax (10%)
    tax_idr = round(subtotal * 0.10)
    total_idr = subtotal + tax_idr

    existing_count = db.query(func.count(Order.id)).scalar() or 0
    queue_number = 41 + existing_count
    order_code = f"KK-{queue_number:04d}-{''.join(random.choices(string.ascii_uppercase, k=2))}"

    order = Order(
        order_code=order_code,
        queue_number=queue_number,
        user_id=user.id if user else None,
        customer_name=user.full_name if user else payload.customer_name.strip(),
        customer_phone=(user.phone or payload.customer_phone.strip()) if user else payload.customer_phone.strip(),
        is_guest=user is None,
        fulfillment_type=payload.fulfillment_type,
        table_number=payload.table_number.strip() if payload.table_number else None,
        pickup_slot=payload.pickup_slot or ("As soon as ready (10 min)" if payload.fulfillment_type == "take_away" else None),
        notes=payload.notes.strip(),
        subtotal_idr=subtotal,
        tax_idr=tax_idr,
        total_idr=total_idr,
        status="awaiting_payment",
    )
    db.add(order)
    db.flush()

    for oi in order_items_to_create:
        oi.order_id = order.id
        db.add(oi)

    provider_ref, payment_payload = _build_payment_payload(
        payload.payment_method,
        order_code,
        total_idr,
        order.customer_phone,
    )
    payment = Payment(
        order_id=order.id,
        method=payload.payment_method,
        provider_ref=provider_ref,
        amount_idr=total_idr,
        status="pending",
        payment_payload_json=payment_payload,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=15),
    )
    db.add(payment)
    db.commit()

    refreshed = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payments))
        .filter(Order.id == order.id)
        .first()
    )
    return _serialize_order(refreshed)


@app.post("/api/payments/{payment_id}/confirm", response_model=OrderOut)
def confirm_payment(payment_id: str, db: Session = Depends(get_db)):
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment session not found")

    if payment.status != "paid":
        payment.status = "paid"
        payment.paid_at = datetime.now(timezone.utc)
        order = db.query(Order).filter(Order.id == payment.order_id).first()
        if order:
            order.status = "preparing"
            if order.user_id:
                user = db.query(User).filter(User.id == order.user_id).first()
                if user:
                    user.loyalty_points += max(10, order.total_idr // 2000)
        db.commit()

    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payments))
        .filter(Order.id == payment.order_id)
        .first()
    )
    return _serialize_order(order)


@app.get("/api/orders/me", response_model=list[OrderOut])
def my_orders(user: User | None = Depends(get_optional_user), db: Session = Depends(get_db)):
    if not user:
        raise HTTPException(status_code=401, detail="Sign in to view order history")
    orders = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payments))
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .limit(15)
        .all()
    )
    return [_serialize_order(o) for o in orders]


@app.get("/api/orders/{order_code}", response_model=OrderOut)
def get_order_by_code(order_code: str, db: Session = Depends(get_db)):
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payments))
        .filter(Order.order_code == order_code.upper())
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return _serialize_order(order)
