from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies.auth_dependency import required_admin
from app.api.dependencies.employee_dependency import get_employee_service
from app.database.database import get_db
from app.models.employee import Employee
from app.schemas.employee_schema import EmployeeCreate, EmployeeResponse
from app.services.implementations.employee_service import EmployeeService

employee_router: APIRouter = APIRouter(prefix="/employees", tags=["Employees"])


@employee_router.post(
    "/", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED
)
async def create_employee(
    employee_data: EmployeeCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    employee_service: Annotated[EmployeeService, Depends(get_employee_service)],
    current_admin: Annotated[Employee, Depends(required_admin)],
):
    return await employee_service.create_employee(db, employee_data)


@employee_router.get("/")
async def get_all_employees(
    db: Annotated[AsyncSession, Depends(get_db)],
    employee_service: Annotated[EmployeeService, Depends(get_employee_service)],
    current_admin: Annotated[Employee, Depends(required_admin)],
    response: Response,
    limit: int = Query(default=10, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    search: str | None = Query(default=None, min_length=1, max_length=50),
    is_active: bool | None = Query(default=None),
    role: str | None = Query(
        default=None, pattern="^(ADMIN|LINEMAN|admin|lineman)$"
    ),
):
    employees, total = await employee_service.get_all_employees(
        db,
        limit,
        offset,
        search,
        is_active,
        role,
    )
    response.headers["X-Total-Count"] = str(total)
    return employees


@employee_router.get("/{employee_id}", response_model=EmployeeResponse)
async def get_employee_by_id(
    employee_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    employee_service: Annotated[EmployeeService, Depends(get_employee_service)],
    current_admin: Annotated[Employee, Depends(required_admin)],
) -> EmployeeResponse:
    return await employee_service.get_employee_by_id(db, employee_id)


@employee_router.delete("/{employee_id}")
async def deactivate_employee(
    employee_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_employee: Annotated[Employee, Depends(required_admin)],
    employee_service: Annotated[EmployeeService, Depends(get_employee_service)],
):
    return await employee_service.deactivate_employee(db, employee_id)


@employee_router.patch("/{employee_id}/activate", response_model=EmployeeResponse)
async def activate_employee(
    employee_id: int,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_employee: Annotated[Employee, Depends(required_admin)],
    employee_service: Annotated[EmployeeService, Depends(get_employee_service)],
):
    return await employee_service.activate_employee(db, employee_id)
