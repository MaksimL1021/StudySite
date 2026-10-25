"""ContentTask ORM — одна задача номера, за которой стоит картинка-объект в S3.

Первичный ключ = ключ объекта в бакете (`numbers/<номер>/<грань>/<подномер>.png`).
Он уже уникален и стабилен, поэтому повторный импорт из выгрузки идемпотентен, а
многостраничные задачи (несколько картинок на подномер) не конфликтуют. Ответ в
ключе не хранится намеренно (не должен утечь ученику).
"""

from datetime import datetime

from sqlalchemy import DateTime, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ContentTask(Base):
    """Задача номера: ключ картинки + группировка (номер/грань/подномер)."""

    __tablename__ = "content_tasks"

    # Ключ объекта в бакете — он же id задачи.
    id: Mapped[str] = mapped_column(String(256), primary_key=True)
    number: Mapped[str] = mapped_column(String(16), index=True)
    # Слаг папки-грани из выгрузки (кириллица/регистр нормализованы). Каноническая
    # грань — в ``face`` (проставляется позже, при канонизации).
    gran_slug: Mapped[str] = mapped_column(String(96))
    subnumber: Mapped[int] = mapped_column(Integer)
    face: Mapped[str | None] = mapped_column(String(8), nullable=True)
    # Ответ задачи (из имени файла выгрузки, либо построчно из документа с ответами
    # для табличных задач вроде №25/27, где ответ - несколько строк, а не одно число).
    # NULL — пока не известен. Это страница разбора: ответ показывается по кнопке,
    # поэтому отдаётся клиенту.
    answer: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Текст условия (markdown), если задача ТОЛЬКО текстовая — тогда фронт рисует
    # текст, а не картинку. NULL — в задании есть рисунок/схема → показываем картинку.
    body_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Ключ картинки-иллюстрации в бакете для «гибридных» задач: условие идёт текстом
    # (body_text), а непереводимый в текст фрагмент (граф-схема, чертёж) остаётся
    # рисунком и показывается ПОД текстом. NULL — иллюстрации нет.
    figure_key: Mapped[str | None] = mapped_column(String(256), nullable=True)
    # Ключ приложенного файла с входными данными в бакете (задачи №3/9/17/18/22/
    # /24/26/27 и т.п., которые нужно решать программой по внешнему файлу).
    # NULL — скачивать нечего.
    file_key: Mapped[str | None] = mapped_column(String(256), nullable=True)
    # Второй приложенный файл (задачи, где вариантов входных данных два - «А» и «Б»,
    # например №27). NULL — второго файла нет, кнопка скачивания одна.
    file_key_b: Mapped[str | None] = mapped_column(String(256), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
