"""Block service — названия работ номера.

Работа это папка-грань из выгрузки, и её слаг намертво связан с отметкой
«пройдено» и адресом внутри номера, поэтому переименовать её нельзя. Название
живёт отдельной строкой: редактор заводит его из админки, а работы без строки
подписываются значением по умолчанию на фронте (ни одного «выдуманного»
названия сервис не придумывает).
"""

from collections.abc import Sequence

from app.core.exceptions import NotFoundError, ValidationError
from app.models.block import ContentBlock
from app.repositories.block import ContentBlockRepository
from app.repositories.task import ContentTaskRepository
from sfc_schemas.content import BlockTitle


class BlockService:
    """Business layer for block titles."""

    def __init__(self, repo: ContentBlockRepository, tasks: ContentTaskRepository) -> None:
        self._repo = repo
        self._tasks = tasks

    async def list_for_number(self, number: str) -> list[BlockTitle]:
        """Названия работ номера; работы без названия в список не попадают."""
        blocks: Sequence[ContentBlock] = await self._repo.list_for_number(number)
        return [BlockTitle(gran_slug=b.gran_slug, title=b.title) for b in blocks]

    async def set_title(self, number: str, gran_slug: str, title: str) -> list[BlockTitle]:
        """Назвать работу (или стереть название пустой строкой).

        Слаг сверяется с реальными работами номера: опечатка иначе заводила бы
        название в никуда — его бы никто никогда не увидел, а автор считал бы
        работу подписанной. Тот же приём, что у разбора работы и у объявления,
        которое проверяет курс в каталоге.
        """
        if gran_slug not in await self._tasks.blocks_of(number):
            raise ValidationError(f"в номере {number} нет работы «{gran_slug}»")

        clean = title.strip()
        block = await self._repo.get(number, gran_slug)
        if not clean:
            # Пустое название — не пустая подпись, а возврат к значению по
            # умолчанию: строку просто убираем.
            if block is not None:
                await self._repo.delete(block)
            return await self.list_for_number(number)

        if block is None:
            await self._repo.add(ContentBlock(number=number, gran_slug=gran_slug, title=clean))
        else:
            block.title = clean
        return await self.list_for_number(number)

    async def delete(self, number: str, gran_slug: str) -> None:
        """Убрать название работы. 404, если его и не было."""
        block = await self._repo.get(number, gran_slug)
        if block is None:
            raise NotFoundError(f"у работы «{gran_slug}» номера {number} нет названия")
        await self._repo.delete(block)
