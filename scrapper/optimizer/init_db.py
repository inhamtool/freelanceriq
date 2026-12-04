"""Create optimizer PostgreSQL tables. Run: python -m optimizer.init_db"""

from optimizer.connection import init_database


def main() -> None:
    init_database()
    print("Optimizer database tables created successfully.")


if __name__ == "__main__":
    main()
