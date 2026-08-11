import time
import requests

from app.database import SessionLocal
from app.models import Shop

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"

def geocode_shop(shop):
    queries = [
        f"{shop.shop_name}, {shop.district}, {shop.state}, India",
        f"{shop.district}, {shop.state}, India"
    ]

    headers = {
        "User-Agent": "AnnaSetu-FPS-Locator/1.0"
    }

    for query in queries:
        response = requests.get(
            NOMINATIM_URL,
            params={
                "q": query,
                "format": "jsonv2",
                "addressdetails": 1,
                "limit": 1
            },
            headers=headers,
            timeout=15
        )

        response.raise_for_status()

        results = response.json()

        if results:
            result = results[0]
            address = result.get("address", {})

            return {
                "latitude": float(result["lat"]),
                "longitude": float(result["lon"]),
                "address": result.get("display_name"),
                "pincode": address.get("postcode")
            }

        time.sleep(1)

    return None


def main():
    db = SessionLocal()

    try:
        shop = (
            db.query(Shop)
            .filter(Shop.fps_id == "4786/1")
            .first()
        )

        if not shop:
            print("Shop 4786/1 not found.")
            return

        print("Shop found:")
        print(shop.fps_id)
        print(shop.shop_name)
        print(shop.district)
        print(shop.state)
        print()

        result = geocode_shop(shop)

        if not result:
            print("No location found.")
            return

        print("Location result:")
        print(f"Latitude:  {result['latitude']}")
        print(f"Longitude: {result['longitude']}")
        print(f"Address:   {result['address']}")
        print(f"Pincode:   {result['pincode']}")

        shop.latitude = result["latitude"]
        shop.longitude = result["longitude"]
        shop.address = result["address"]
        shop.pincode = result["pincode"]

        db.commit()

        print()
        print("Shop 4786/1 updated successfully.")

    except Exception as error:
        db.rollback()
        print(f"Error: {error}")

    finally:
        db.close()


if __name__ == "__main__":
    main()