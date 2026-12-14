from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.complaint_assignment import ComplaintAssignment
from app.models.repair_detail import RepairDetail
from app.repositories.interfaces.repair_repository_interface import (
    RepairRepositoryInterface,
)


class RepairRepository(RepairRepositoryInterface):
    async def get_assignment(
        self, db: AsyncSession, complaint_id: int, lineman_id: int
    ) -> ComplaintAssignment | None:
        result = await db.execute(
            select(ComplaintAssignment).where(
                ComplaintAssignment.complaint_id == complaint_id,
                ComplaintAssignment.lineman_id == lineman_id,
            )
        )

        return result.scalar_one_or_none()

    async def get_repair_by_complaint_id(
        self, db: AsyncSession, complaint_id: int
    ) -> RepairDetail | None:
        result = await db.execute(
            select(RepairDetail).where(RepairDetail.complaint_id == complaint_id)
        )

        return result.scalar_one_or_none()

    async def create_repair(
        self, db: AsyncSession, repair_data: dict[str, object]
    ) -> RepairDetail:
        repair: RepairDetail = RepairDetail(**repair_data)

        db.add(repair)
        await db.flush()

        return repair

    async def update_repair_image(
        self, db: AsyncSession, repair: RepairDetail, image_path: str
    ) -> RepairDetail:
        repair.repair_image_path = image_path

        await db.commit()
        await db.refresh(repair)

        return repair

    async def get_all_repair_details(
        self,
        db: AsyncSession,
        lineman_id: int | None = None,
        complaint_id: int | None = None,
        skip: int = 0,
        limit: int = 10,
    ) -> tuple[list[RepairDetail], int]:
        filters = []
        if lineman_id is not None:
            filters.append(RepairDetail.lineman_id == lineman_id)
        if complaint_id is not None:
            filters.append(RepairDetail.complaint_id == complaint_id)

        statement = (
            select(RepairDetail)
            .where(*filters)
            .order_by(desc(RepairDetail.repair_completed_at))
        )
        count_statement = select(func.count(RepairDetail.id)).where(*filters)
        result = await db.execute(statement.offset(skip).limit(limit))
        total = await db.scalar(count_statement)
        return result.scalars().all(), int(total or 0)
