from sqlalchemy.orm import Session

from app.models import Category, MenuItem, ModifierGroup, ModifierOption, User
from app.security import hash_password


def seed_database(db: Session) -> None:
    if db.query(Category).count() > 0:
        return

    categories_data = [
        ("signature", "Signature", "House recipes with local Indonesian palm sugar and pandan", 1),
        ("espresso", "Espresso bar", "Double-shot single origin espresso and steamed milk", 2),
        ("manual-brew", "Manual brew", "Filter pour-over and slow-steeped Indonesian beans", 3),
        ("non-coffee", "Non-coffee", "Ceremonial matcha, Aceh cacao, and spiced milk", 4),
        ("pastry", "Bakery", "Warm morning bakes paired with filter or espresso", 5),
    ]

    categories: dict[str, Category] = {}
    for slug, name, desc, order in categories_data:
        cat = Category(slug=slug, name=name, description=desc, sort_order=order)
        db.add(cat)
        db.flush()
        categories[slug] = cat

    items_data = [
        # Signature
        {
            "category": "signature",
            "slug": "kopi-susu-gula-aren",
            "name": "Es Kopi Susu Gula Aren",
            "description": "House double ristretto shaken with organic Garut palm sugar and velvety fresh milk.",
            "roast_note": "Caramel, roasted hazelnut, brown butter",
            "origin": "Garut & Gayo blend",
            "base_price_idr": 26000,
            "drink_type": "aren",
            "accent_hex": "#9a4822",
            "is_signature": True,
            "supports_temp": True,
            "supports_ice": True,
            "supports_sugar": True,
            "supports_milk": True,
            "sort_order": 1,
        },
        {
            "category": "signature",
            "slug": "kopi-pandan-kita",
            "name": "Kopi Pandan Kita",
            "description": "Fragrant fresh pandan leaf reduction layered under cold milk and espresso.",
            "roast_note": "Sweet pandan, vanilla cream, cocoa",
            "origin": "West Java & Bali",
            "base_price_idr": 30000,
            "drink_type": "pandan",
            "accent_hex": "#4a6b49",
            "is_signature": True,
            "supports_temp": True,
            "supports_ice": True,
            "supports_sugar": True,
            "supports_milk": True,
            "sort_order": 2,
        },
        {
            "category": "signature",
            "slug": "sea-salt-oat-latte",
            "name": "Sea Salt Oat Latte",
            "description": "Bali Kusamba sea salt cream poured over chilled espresso and creamy oat milk.",
            "roast_note": "Salted toffee, toasted oat, dark chocolate",
            "origin": "Kintamani, Bali",
            "base_price_idr": 34000,
            "drink_type": "latte",
            "accent_hex": "#8c5a32",
            "is_signature": True,
            "supports_temp": False,
            "supports_ice": True,
            "supports_sugar": True,
            "supports_milk": True,
            "sort_order": 3,
        },
        # Espresso bar
        {
            "category": "espresso",
            "slug": "americano-gayo",
            "name": "Americano Gayo",
            "description": "Clean double shot of Aceh Gayo pulled long over filtered water.",
            "roast_note": "Dark cacao, cedar, dried plum",
            "origin": "Takengon, Aceh",
            "base_price_idr": 22000,
            "drink_type": "americano",
            "accent_hex": "#3d281c",
            "is_signature": False,
            "supports_temp": True,
            "supports_ice": True,
            "supports_sugar": True,
            "supports_milk": False,
            "sort_order": 4,
        },
        {
            "category": "espresso",
            "slug": "caffe-latte",
            "name": "Caffe Latte",
            "description": "Balanced house espresso folded into silky micro-foamed milk.",
            "roast_note": "Milk chocolate, almond, soft citrus",
            "origin": "Flores Bajawa",
            "base_price_idr": 28000,
            "drink_type": "latte",
            "accent_hex": "#7c5236",
            "is_signature": False,
            "supports_temp": True,
            "supports_ice": True,
            "supports_sugar": True,
            "supports_milk": True,
            "sort_order": 5,
        },
        {
            "category": "espresso",
            "slug": "cappuccino-klasik",
            "name": "Cappuccino Klasik",
            "description": "Equal parts rich espresso, warm milk, and dense velvety foam.",
            "roast_note": "Roasted walnut, cocoa nibs",
            "origin": "Toraja Sapan",
            "base_price_idr": 28000,
            "drink_type": "latte",
            "accent_hex": "#6e472d",
            "is_signature": False,
            "supports_temp": True,
            "supports_ice": False,
            "supports_sugar": True,
            "supports_milk": True,
            "sort_order": 6,
        },
        # Manual brew
        {
            "category": "manual-brew",
            "slug": "v60-gayo-wine",
            "name": "V60 Aceh Gayo Wine",
            "description": "Hand-poured natural-process Gayo with bright berry aroma and clean finish.",
            "roast_note": "Ripe jackfruit, red berry, brown sugar",
            "origin": "Bener Meriah, Aceh",
            "base_price_idr": 36000,
            "drink_type": "filter",
            "accent_hex": "#7a3b2e",
            "is_signature": True,
            "supports_temp": True,
            "supports_ice": True,
            "supports_sugar": False,
            "supports_milk": False,
            "sort_order": 7,
        },
        {
            "category": "manual-brew",
            "slug": "cold-brew-toraja",
            "name": "16-Hour Cold Brew Toraja",
            "description": "Slow-steeped Sulawesi Toraja served over crystal ice for low acidity and syrup body.",
            "roast_note": "Molasses, dark cherry, spice",
            "origin": "North Toraja",
            "base_price_idr": 32000,
            "drink_type": "americano",
            "accent_hex": "#2f1e14",
            "is_signature": False,
            "supports_temp": False,
            "supports_ice": True,
            "supports_sugar": True,
            "supports_milk": False,
            "sort_order": 8,
        },
        # Non-coffee
        {
            "category": "non-coffee",
            "slug": "uji-matcha-latte",
            "name": "Uji Matcha Latte",
            "description": "First-harvest Kyoto ceremonial matcha hand-whisked with cold or steamed milk.",
            "roast_note": "Umami leaf, sweet cream, toasted nori",
            "origin": "Uji, Kyoto",
            "base_price_idr": 32000,
            "drink_type": "matcha",
            "accent_hex": "#4c6b42",
            "is_signature": False,
            "supports_temp": True,
            "supports_ice": True,
            "supports_sugar": True,
            "supports_milk": True,
            "sort_order": 9,
        },
        {
            "category": "non-coffee",
            "slug": "cokelat-aceh-klasik",
            "name": "Cokelat Aceh Klasik",
            "description": "Single-origin Pidie Jaya 70% dark cacao whisked smooth with warm milk.",
            "roast_note": "Fudge, roasted cacao, subtle cinnamon",
            "origin": "Pidie Jaya, Aceh",
            "base_price_idr": 29000,
            "drink_type": "chocolate",
            "accent_hex": "#543424",
            "is_signature": False,
            "supports_temp": True,
            "supports_ice": True,
            "supports_sugar": True,
            "supports_milk": True,
            "sort_order": 10,
        },
        # Bakery
        {
            "category": "pastry",
            "slug": "butter-croissant",
            "name": "Cultured Butter Croissant",
            "description": "Flaky 27-layer laminated pastry baked fresh every morning at 06.30.",
            "roast_note": "Browned butter, crisp honeycomb crumb",
            "origin": "In-house kitchen",
            "base_price_idr": 24000,
            "drink_type": "pastry",
            "accent_hex": "#b07b42",
            "is_signature": False,
            "supports_temp": False,
            "supports_ice": False,
            "supports_sugar": False,
            "supports_milk": False,
            "sort_order": 11,
        },
        {
            "category": "pastry",
            "slug": "aren-banana-bread",
            "name": "Gula Aren Banana Bread",
            "description": "Moist caramelized banana loaf finished with toasted walnuts and palm sugar glaze.",
            "roast_note": "Caramelized banana, toasted walnut",
            "origin": "In-house kitchen",
            "base_price_idr": 22000,
            "drink_type": "pastry",
            "accent_hex": "#8b5a2b",
            "is_signature": False,
            "supports_temp": False,
            "supports_ice": False,
            "supports_sugar": False,
            "supports_milk": False,
            "sort_order": 12,
        },
    ]

    for row in items_data:
        cat_slug = row.pop("category")
        db.add(MenuItem(category_id=categories[cat_slug].id, **row))

    groups_data = [
        (
            "size",
            "Cup size",
            "single",
            True,
            1,
            [
                ("regular", "Regular (12 oz)", 0, True, 1),
                ("large", "Large (16 oz)", 6000, False, 2),
            ],
        ),
        (
            "temperature",
            "Temperature",
            "single",
            True,
            2,
            [
                ("iced", "Iced", 0, True, 1),
                ("hot", "Hot", 0, False, 2),
            ],
        ),
        (
            "ice_level",
            "Ice level",
            "single",
            True,
            3,
            [
                ("no-ice", "No ice", 0, False, 1),
                ("less-ice", "Less ice", 0, False, 2),
                ("normal", "Normal ice", 0, True, 3),
                ("extra-ice", "Extra ice", 0, False, 4),
            ],
        ),
        (
            "sugar_level",
            "Sugar level",
            "single",
            True,
            4,
            [
                ("0", "0% unsweetened", 0, False, 1),
                ("25", "25% light", 0, False, 2),
                ("50", "50% half", 0, False, 3),
                ("normal", "100% normal", 0, True, 4),
            ],
        ),
        (
            "milk",
            "Milk choice",
            "single",
            False,
            5,
            [
                ("fresh-milk", "Fresh milk", 0, True, 1),
                ("oat-milk", "Oat milk", 8000, False, 2),
                ("almond-milk", "Almond milk", 8000, False, 3),
                ("soy-milk", "Soy milk", 5000, False, 4),
            ],
        ),
        (
            "addons",
            "Add-ons",
            "multiple",
            False,
            6,
            [
                ("extra-shot", "Extra espresso shot", 7000, False, 1),
                ("aren-syrup", "Extra gula aren", 4000, False, 2),
                ("sea-salt-cream", "Sea salt cream", 6000, False, 3),
                ("espresso-jelly", "Coffee jelly", 5000, False, 4),
            ],
        ),
    ]

    for slug, name, sel_type, req, order, options in groups_data:
        group = ModifierGroup(
            slug=slug,
            name=name,
            selection_type=sel_type,
            required=req,
            sort_order=order,
        )
        db.add(group)
        db.flush()
        for opt_slug, label, delta, is_def, opt_order in options:
            db.add(
                ModifierOption(
                    group_id=group.id,
                    slug=opt_slug,
                    label=label,
                    price_delta_idr=delta,
                    is_default=is_def,
                    sort_order=opt_order,
                )
            )

    # Demo member account for quick testing
    demo_user = User(
        email="raka@kopikita.id",
        full_name="Raka Pratama",
        phone="0812-3456-7890",
        password_hash=hash_password("kopikita123"),
        loyalty_points=240,
    )
    db.add(demo_user)
    db.commit()
