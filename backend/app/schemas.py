from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=4, max_length=255)
    phone: str = Field(default="", max_length=32)
    password: str = Field(min_length=6, max_length=128)
    email_opt_in: bool = True
    whatsapp_opt_in: bool = True


class LoginRequest(BaseModel):
    email: str = Field(min_length=4, max_length=255)
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    phone: str
    loyalty_points: int
    email_opt_in: bool = True
    whatsapp_opt_in: bool = True


class UpdatePromoPreferencesRequest(BaseModel):
    phone: str | None = Field(default=None, max_length=32)
    email_opt_in: bool | None = None
    whatsapp_opt_in: bool | None = None


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class ModifierOptionOut(BaseModel):
    id: int
    slug: str
    label: str
    price_delta_idr: int
    is_default: bool


class ModifierGroupOut(BaseModel):
    id: int
    slug: str
    name: str
    selection_type: Literal["single", "multiple"]
    required: bool
    options: list[ModifierOptionOut]


class MenuItemOut(BaseModel):
    id: int
    category_id: int
    category_slug: str
    category_name: str
    slug: str
    name: str
    description: str
    roast_note: str
    origin: str
    base_price_idr: int
    drink_type: str
    accent_hex: str
    is_available: bool
    is_signature: bool
    supports_temp: bool
    supports_ice: bool
    supports_sugar: bool
    supports_milk: bool


class CategoryOut(BaseModel):
    id: int
    slug: str
    name: str
    description: str
    item_count: int


class DynamicMenuResponse(BaseModel):
    categories: list[CategoryOut]
    items: list[MenuItemOut]
    modifier_groups: list[ModifierGroupOut]


class OrderItemCustomizations(BaseModel):
    size: str = "regular"
    temperature: str | None = "iced"
    ice_level: str | None = "normal"
    sugar_level: str | None = "normal"
    milk: str | None = "fresh-milk"
    addons: list[str] = Field(default_factory=list)
    note: str = ""


class OrderItemCreate(BaseModel):
    menu_item_id: int
    quantity: int = Field(ge=1, le=20)
    customizations: OrderItemCustomizations


class OrderCreateRequest(BaseModel):
    customer_name: str = Field(min_length=1, max_length=120)
    customer_phone: str = Field(default="", max_length=32)
    is_guest: bool = True
    fulfillment_type: Literal["dine_in", "take_away"]
    table_number: str | None = Field(default=None, max_length=16)
    pickup_slot: str | None = Field(default=None, max_length=32)
    notes: str = Field(default="", max_length=300)
    payment_method: Literal["qris", "gopay", "ovo", "dana", "shopeepay", "bca_va"]
    items: list[OrderItemCreate] = Field(min_length=1)


class OrderItemOut(BaseModel):
    id: int
    menu_item_id: int | None
    item_name: str
    quantity: int
    unit_price_idr: int
    customizations: dict
    line_total_idr: int


class PaymentOut(BaseModel):
    id: str
    order_id: str
    method: str
    provider_ref: str
    amount_idr: int
    status: str
    payment_payload: dict
    expires_at: datetime
    paid_at: datetime | None


class OrderOut(BaseModel):
    id: str
    order_code: str
    queue_number: int
    customer_name: str
    customer_phone: str
    is_guest: bool
    fulfillment_type: Literal["dine_in", "take_away"]
    table_number: str | None
    pickup_slot: str | None
    notes: str
    subtotal_idr: int
    tax_idr: int
    total_idr: int
    status: str
    created_at: datetime
    items: list[OrderItemOut]
    payment: PaymentOut | None = None


class PaymentMethodInfo(BaseModel):
    code: str
    name: str
    category: str
    fee_idr: int
    eta_label: str
    description: str
