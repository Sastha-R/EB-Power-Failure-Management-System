from typing import Annotated

from fastapi import APIRouter, Depends, File, Query, Response, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies.auth_dependency import (
    get_current_customer,
    required_admin,
    required_lineman,
)
from app.api.dependencies.complaint_dependency import get_complaint_service
from app.database.database import get_db
from app.models.customer import Customer
from app.models.employee import Employee
from app.schemas.assignment_schema import AssignmentCreate
from app.schemas.complaint_schema import (
    ComplaintCreate,
    ComplaintResponse,
    ComplaintUpdate,
)
from app.services.implementations.complaint_service import ComplaintService

complaint_router: APIRouter = APIRouter(prefix="/complaints", tags=["Complaints"])


@complaint_router.post("/", status_code=status.HTTP_201_CREATED)
async def create_complaint(
    complaint_data: ComplaintCreate,
    current_customer: Annotated[Customer, Depends(get_current_customer)],
    db: Annotated[AsyncSession, Depends(get_db)],
    complaint_service: Annotated[ComplaintService, Depends(get_complaint_service)],
):
    return await complaint_service.create_complaint(
        db, current_customer.id, complaint_data
    )


@complaint_router.get("/my")
async def get_my_complaints(
    current_customer: Annotated[Customer, Depends(get_current_customer)],
    db: Annotated[AsyncSession, Depends(get_db)],
    complaint_service: Annotated[ComplaintService, Depends(get_complaint_service)],
):
    return await complaint_service.get_customer_complaints(db, current_customer.id)


@complaint_router.get("/")
async def get_all_complaints(
    current_admin: Annotated[Employee, Depends(required_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
    complaint_service: Annotated[ComplaintService, Depends(get_complaint_service)],
    response: Response,
    status_filter: str | None = Query(
        default=None,
        alias="status",
        pattern="^(PENDING|ASSIGNED|REPAIR_COMPLETED|CLOSED)$",
    ),
    priority: str | None = Query(default=None, min_length=1, max_length=20),
    area: str | None = Query(default=None, min_length=1, max_length=100),
    assigned_to: int | None = Query(default=None, ge=1),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
):
    complaints, total = await complaint_service.get_all_complaints(
        db, status_filter, priority, area, assigned_to, skip, limit
    )
    response.headers["X-Total-Count"] = str(total)
    return complaints


@complaint_router.post("/assign")
async def assign_complaint(
    assignment_data: AssignmentCreate,
    current_admin: Annotated[Employee, Depends(required_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
    complaint_service: Annotated[ComplaintService, Depends(get_complaint_service)],
):
    return await complaint_service.assign_complaint(
        db, current_admin.id, assignment_data
    )


@complaint_router.get("/assigned")
async def get_assigned_complaints(
    current_employee: Annotated[Employee, Depends(required_lineman)],
    db: Annotated[AsyncSession, Depends(get_db)],
    complaint_service: Annotated[ComplaintService, Depends(get_complaint_service)],
):
    return await complaint_service.get_assigned_complaints(db, current_employee.id)


@complaint_router.patch("/{complaint_id}/close")
async def close_complaint(
    complaint_id: int,
    current_admin: Annotated[Employee, Depends(required_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
    complaint_service: Annotated[ComplaintService, Depends(get_complaint_service)],
):
    return await complaint_service.close_complaint(db, complaint_id)


@complaint_router.post("/{complaint_id}/image")
async def upload_complaint_image(
    complaint_id: int,
    image: Annotated[UploadFile, File()],
    current_customer: Annotated[Customer, Depends(get_current_customer)],
    db: Annotated[AsyncSession, Depends(get_db)],
    complaint_service: Annotated[ComplaintService, Depends(get_complaint_service)],
):
    return await complaint_service.upload_complaint_image(
        db,
        complaint_id,
        current_customer.id,
        image,
    )


@complaint_router.patch(
    "/{complaint_id}",
    response_model=ComplaintResponse,
)
async def update_complaint(
    complaint_id: int,
    complaint_data: ComplaintUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_customer: Annotated[Customer, Depends(get_current_customer)],
    complaint_service: Annotated[ComplaintService, Depends(get_complaint_service)],
) -> ComplaintResponse:
    return await complaint_service.update_complaint(
        db,
        complaint_id,
        current_customer.id,
        complaint_data,
    )
