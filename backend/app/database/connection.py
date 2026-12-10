
import os

from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME")

client = None
database = None


def connect_to_mongodb():
    global client, database

    try:
        client = MongoClient(
            MONGO_URI,
            serverSelectionTimeoutMS=5000
        )

        # Verify the MongoDB connection
        client.admin.command("ping")

        database = client[DATABASE_NAME]

        print("MongoDB connected successfully!")
        print(f"Database: {DATABASE_NAME}")

    except (ConnectionFailure, ServerSelectionTimeoutError) as error:
        print(f"MongoDB connection failed: {error}")
        raise


def close_mongodb_connection():
    global client, database

    if client is not None:
        client.close()
        client = None
        database = None
        print("MongoDB connection closed.")


def get_database():
    if database is None:
        raise RuntimeError("MongoDB is not connected.")

    return database
