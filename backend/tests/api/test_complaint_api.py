import pytest
from fastapi import FastAPI
from httpx import AsyncClient, Response
from types import SimpleNamespace

from app.api.dependencies.auth_dependency import (
    get_current_customer,
    required_admin,
    required_lineman,
)
from app.api.dependencies.complaint_dependency import get_complaint_service
from app.schemas.complaint_schema import ComplaintCreate, ComplaintUpdate


@pytest.mark.api
@pytest.mark.asyncio
async def test_customer_can_create_complaint(
    api_app: FastAPI, api_client: AsyncClient, sample_customer: SimpleNamespace
) -> None:
    class Service:
        async def create_complaint(
            self, db: object, customer_id: int, data: ComplaintCreate
        ) -> dict[str, object]:
            return {
                "id": 1,
                "customer_id": customer_id,
                "complaint_number": "CMP12345678",
                **data.model_dump(),
                "priority": data.priority.value,
                "contact_number": data.contact_number,
                "status": "PENDING",
                "image_path": None,
                "created_at": "2026-01-01T00:00:00Z",
                "updated_at": "2026-01-01T00:00:00Z",
            }

    api_app.dependency_overrides[get_current_customer] = lambda: sample_customer
    api_app.dependency_overrides[get_complaint_service] = Service
    response: Response = await api_client.post(
        "/complaints/",
        json={
            "door_no": "1",
            "street": "Main",
            "district": "Test",
            "pincode": "600001",
            "failure_type": "Outage",
            "description": "Power has been unavailable",
            "contact_number": "9876543210",
        },
    )
    assert response.status_code == 201
    assert response.json()["priority"] == "MEDIUM"
    assert response.json()["contact_number"] == "9876543210"


@pytest.mark.api
@pytest.mark.asyncio
async def test_complaint_creation_rejects_invalid_contact_number(
    api_app: FastAPI, api_client: AsyncClient, sample_customer: SimpleNamespace
) -> None:
    api_app.dependency_overrides[get_current_customer] = lambda: sample_customer
    response = await api_client.post(
        "/complaints/",
        json={
            "door_no": "1",
            "street": "Main",
            "district": "Test",
            "pincode": "600001",
            "failure_type": "Outage",
            "description": "Power has been unavailable",
            "contact_number": "12345",
        },
    )
    assert response.status_code == 422


@pytest.mark.api
@pytest.mark.asyncio
async def test_complaint_creation_rejects_unsupported_priority(
    api_app: FastAPI, api_client: AsyncClient, sample_customer: SimpleNamespace
) -> None:
    api_app.dependency_overrides[get_current_customer] = lambda: sample_customer
    response = await api_client.post(
        "/complaints/",
        json={
            "door_no": "1",
            "street": "Main",
            "district": "Test",
            "pincode": "600001",
            "failure_type": "Outage",
            "description": "Power has been unavailable",
            "priority": "URGENT",
            "contact_number": "9876543210",
        },
    )
    assert response.status_code == 422


@pytest.mark.api
@pytest.mark.asyncio
async def test_complaint_assignment_requires_admin(api_client: AsyncClient) -> None:
    response: Response = await api_client.post(
        "/complaints/assign", json={"complaint_id": 1, "lineman_id": 2}
    )
    assert response.status_code == 401


@pytest.mark.api
@pytest.mark.asyncio
async def test_customer_can_list_their_complaints(
    api_app: FastAPI, api_client: AsyncClient, sample_customer: SimpleNamespace
) -> None:
    class Service:
        async def get_customer_complaints(
            self, db: object, customer_id: int
        ) -> list[object]:
            assert customer_id == sample_customer.id
            return []

    api_app.dependency_overrides[get_current_customer] = lambda: sample_customer
    api_app.dependency_overrides[get_complaint_service] = Service
    response: Response = await api_client.get("/complaints/my")
    assert response.status_code == 200 and response.json() == []


@pytest.mark.api
@pytest.mark.asyncio
async def test_admin_can_list_all_complaints(
    api_app: FastAPI, api_client: AsyncClient, sample_admin: SimpleNamespace
) -> None:
    class Service:
        async def get_all_complaints(
            self, db: object, status: str | None, priority: str | None,
            area: str | None, assigned_to: int | None, skip: int, limit: int,
        ) -> tuple[list[object], int]:
            assert (status, priority, area, assigned_to, skip, limit) == (
                None, None, None, None, 0, 10
            )
            return [], 0

    api_app.dependency_overrides[required_admin] = lambda: sample_admin
    api_app.dependency_overrides[get_complaint_service] = Service
    response: Response = await api_client.get("/complaints/")
    assert response.status_code == 200 and response.json() == []
    assert response.headers["x-total-count"] == "0"


@pytest.mark.api
@pytest.mark.asyncio
async def test_admin_complaint_filters_and_pagination_are_forwarded(
    api_app: FastAPI, api_client: AsyncClient, sample_admin: SimpleNamespace
) -> None:
    class Service:
        async def get_all_complaints(
            self, db: object, status: str | None, priority: str | None,
            area: str | None, assigned_to: int | None, skip: int, limit: int,
        ) -> tuple[list[object], int]:
            assert (status, priority, area, assigned_to, skip, limit) == (
                "ASSIGNED", "HIGH", "South", 7, 20, 10
            )
            return [], 23

    api_app.dependency_overrides[required_admin] = lambda: sample_admin
    api_app.dependency_overrides[get_complaint_service] = Service
    response = await api_client.get(
        "/complaints/?status=ASSIGNED&priority=HIGH&area=South&assigned_to=7&skip=20&limit=10"
    )
    assert response.status_code == 200
    assert response.headers["x-total-count"] == "23"


@pytest.mark.api
@pytest.mark.asyncio
async def test_complaint_status_filter_rejects_unknown_status(
    api_app: FastAPI, api_client: AsyncClient, sample_admin: SimpleNamespace
) -> None:
    api_app.dependency_overrides[required_admin] = lambda: sample_admin
    response = await api_client.get("/complaints/?status=UNKNOWN")
    assert response.status_code == 422


@pytest.mark.api
@pytest.mark.asyncio
async def test_lineman_can_list_assigned_complaints(
    api_app: FastAPI, api_client: AsyncClient, sample_lineman: SimpleNamespace
) -> None:
    class Service:
        async def get_assigned_complaints(
            self, db: object, lineman_id: int
        ) -> list[object]:
            assert lineman_id == sample_lineman.id
            return []

    api_app.dependency_overrides[required_lineman] = lambda: sample_lineman
    api_app.dependency_overrides[get_complaint_service] = Service
    response: Response = await api_client.get("/complaints/assigned")
    assert response.status_code == 200 and response.json() == []


@pytest.mark.api
@pytest.mark.asyncio
async def test_admin_can_close_complaint(
    api_app: FastAPI, api_client: AsyncClient, sample_admin: SimpleNamespace
) -> None:
    class Service:
        async def close_complaint(
            self, db: object, complaint_id: int
        ) -> dict[str, int | str]:
            return {"id": complaint_id, "status": "CLOSED"}

    api_app.dependency_overrides[required_admin] = lambda: sample_admin
    api_app.dependency_overrides[get_complaint_service] = Service
    response: Response = await api_client.patch("/complaints/12/close")
    assert response.status_code == 200 and response.json()["status"] == "CLOSED"


@pytest.mark.api
@pytest.mark.asyncio
async def test_customer_can_update_pending_complaint(
    api_app: FastAPI, api_client: AsyncClient, sample_customer: SimpleNamespace
) -> None:
    class Service:
        async def update_complaint(
            self,
            db: object,
            complaint_id: int,
            customer_id: int,
            data: ComplaintUpdate,
        ) -> dict[str, object]:
            return {
                "id": complaint_id,
                "complaint_number": "CMP12345678",
                "customer_id": customer_id,
                "door_no": "1",
                "street": "Main",
                "district": "Test",
                "pincode": "600001",
                "failure_type": "Outage",
                "description": data.description,
                "priority": "NORMAL",
                "status": "PENDING",
                "image_path": None,
                "created_at": "2026-01-01T00:00:00Z",
                "updated_at": "2026-01-01T00:00:00Z",
            }

    api_app.dependency_overrides[get_current_customer] = lambda: sample_customer
    api_app.dependency_overrides[get_complaint_service] = Service
    response: Response = await api_client.patch(
        "/complaints/12", json={"description": "Power issue continues"}
    )
    assert response.status_code == 200
    assert response.json()["description"] == "Power issue continues"
