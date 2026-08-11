from app.database import Base, engine, SessionLocal
from app.models import Product, MasterBeneficiary, MasterDealer, MasterOfficer


def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # Seed Products if missing
        if not db.query(Product).first():
            print("Seeding AnnaSetu initial database products...")

            products = [
                Product(
                    code="RICE",
                    name="Subsidized Fortified Rice",
                    category="Grain",
                    unit="kg",
                    subsidized_price=3.0,
                    monthly_quota_per_head=5.0
                ),
                Product(
                    code="WHEAT",
                    name="Subsidized Whole Wheat",
                    category="Grain",
                    unit="kg",
                    subsidized_price=2.0,
                    monthly_quota_per_head=5.0
                ),
                Product(
                    code="SUGAR",
                    name="Refined Sugar",
                    category="Essential",
                    unit="kg",
                    subsidized_price=13.50,
                    monthly_quota_per_head=1.0
                ),
                Product(
                    code="OIL",
                    name="Refined Sunflower Oil",
                    category="Oil",
                    unit="liter",
                    subsidized_price=60.0,
                    monthly_quota_per_head=1.0
                ),
                Product(
                    code="PULSES",
                    name="Chana Dal / Pulses",
                    category="Grain",
                    unit="kg",
                    subsidized_price=35.0,
                    monthly_quota_per_head=2.0
                )
            ]

            db.add_all(products)
            db.commit()

        print("AnnaSetu database products seeded successfully!")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")

    finally:
        db.close()


if __name__ == "__main__":
    seed_database()