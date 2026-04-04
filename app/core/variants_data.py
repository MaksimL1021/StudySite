"""Compatibility re-export for variants seed data.

Source of truth moved to app.application.variants.seed_data.
"""

from app.application.variants.seed_data import AUTHOR_VARIANTS, REAL_VARIANTS, YANDEX_VARIANTS

__all__ = ["REAL_VARIANTS", "YANDEX_VARIANTS", "AUTHOR_VARIANTS"]
