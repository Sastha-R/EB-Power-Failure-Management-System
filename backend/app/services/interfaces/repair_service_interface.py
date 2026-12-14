from abc import ABC, abstractmethod

from fastapi import UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.repair_detail import RepairDetail
from app.schemas.repair_schema import RepairCreate


class RepairServiceInterface(ABC):
    @abstractmethod
    async def complete_repair(
        self,
        db: AsyncSession,
        complaint_id: int,
        lineman_id: int,
        repair_data: RepairCreate,
    ) -> RepairDetail:
        pass

    @abstractmethod
    async def upload_repair_image(
        self,
        db: AsyncSession,
        complaint_id: int,
        lineman_id: int,
        image: UploadFile,
    ) -> RepairDetail:
        pass

    @abstractmethod
    async def get_all_repair_details(
        self,
        db: AsyncSession,
        lineman_id: int | None = None,
        complaint_id: int | None = None,
        skip: int = 0,
        limit: int = 10,
    ) -> tuple[list[RepairDetail], int]:
        pass

    # @abstractmethod
    # async def update_complaint(
    #     self,
    #     db: AsyncSession,
    #     complaint_id: int,
    #     customer_id: int,
    #     complaint_data,
    # ):
    #     pass
