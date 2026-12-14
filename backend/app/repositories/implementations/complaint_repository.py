from sqlalchemy import desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.complaint import Complaint
from app.models.complaint_assignment import ComplaintAssignment
from app.repositories.interfaces.complaint_repository_interface import (
    ComplaintRepositoryInterface,
)


class ComplaintRepository(ComplaintRepositoryInterface):
    async def create_complaint(
        self, db: AsyncSession, complaint_data: dict[str, object]
    ) -> Complaint:
        complaint: Complaint = Complaint(**complaint_data)

        db.add(complaint)

        await db.commit()
        await db.refresh(complaint)

        return complaint

    async def get_customer_complaints(
        self, db: AsyncSession, customer_id: int
    ) -> list[Complaint]:
        result = await db.execute(
            select(Complaint)
            .where(Complaint.customer_id == customer_id)
            .order_by(desc(Complaint.created_at))
        )

        return result.scalars().all()

    async def get_all_complaints(
        self,
        db: AsyncSession,
        status: str | None = None,
        priority: str | None = None,
        area: str | None = None,
        assigned_to: int | None = None,
        skip: int = 0,
        limit: int = 10,
    ) -> tuple[list[Complaint], int]:
        filters = []
        if status:
            filters.append(Complaint.status == status.upper())
        if priority:
            filters.append(Complaint.priority == priority.upper())
        if area:
            area_pattern = f"%{area.strip()}%"
            filters.append(
                or_(
                    Complaint.district.ilike(area_pattern),
                    Complaint.street.ilike(area_pattern),
                    Complaint.pincode.ilike(area_pattern),
                )
            )
        if assigned_to is not None:
            assigned_complaints = select(ComplaintAssignment.complaint_id).where(
                ComplaintAssignment.lineman_id == assigned_to
            )
            filters.append(Complaint.id.in_(assigned_complaints))

        statement = (
            select(Complaint)
            .where(*filters)
            .order_by(desc(Complaint.created_at))
        )
        count_statement = select(func.count(Complaint.id)).where(*filters)
        result = await db.execute(statement.offset(skip).limit(limit))
        total = await db.scalar(count_statement)
        return result.scalars().all(), int(total or 0)

    async def assign_complaint(
        self, db: AsyncSession, assignment_data: dict[str, object]
    ) -> ComplaintAssignment:
        assignment: ComplaintAssignment = ComplaintAssignment(**assignment_data)

        db.add(assignment)

        await db.commit()
        await db.refresh(assignment)

        return assignment

    async def get_complaint_by_id(
        self, db: AsyncSession, complaint_id: int
    ) -> Complaint | None:
        result = await db.execute(select(Complaint).where(Complaint.id == complaint_id))

        return result.scalar_one_or_none()

    async def get_assigned_complaints(
        self, db: AsyncSession, lineman_id: int
    ) -> list[Complaint]:
        result = await db.execute(
            select(Complaint)
            .join(ComplaintAssignment, Complaint.id == ComplaintAssignment.complaint_id)
            .where(ComplaintAssignment.lineman_id == lineman_id)
            .order_by(desc(Complaint.created_at))
        )

        return result.scalars().all()

    async def close_complaint(
        self, db: AsyncSession, complaint: Complaint
    ) -> Complaint:

        complaint.status = "CLOSED"

        await db.commit()
        await db.refresh(complaint)

        return complaint

    async def update_complaint_image(
        self, db: AsyncSession, complaint: Complaint, image_path: str
    ) -> Complaint:

        complaint.image_path = image_path

        await db.commit()
        await db.refresh(complaint)

        return complaint

    async def update_complaint(
        self,
        db: AsyncSession,
        complaint: Complaint,
        complaint_data: dict[str, object],
    ) -> Complaint:
        for key, value in complaint_data.items():
            setattr(complaint, key, value)

        await db.commit()
        await db.refresh(complaint)

        return complaint
