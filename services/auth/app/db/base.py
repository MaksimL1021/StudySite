"""Declarative base shared by all ORM models in this service."""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Base class for SQLAlchemy 2.0 declarative models."""
