from unittest.mock import AsyncMock, MagicMock

import pytest

from app.repositories.implementations.complaint_repository import ComplaintRepository
from app.repositories.implementations.customer_repository import CustomerRepository
from app.repositories.implementations.employee_repository import EmployeeRepository
from app.repositories.implementations.repair_repository import RepairRepository


class Rows:
    def scalars(self):
        return self

    def all(self):
        return []


def compiled(statement) -> str:
    return str(statement.compile(compile_kwargs={"literal_binds": True})).lower()


@pytest.mark.asyncio
@pytest.mark.unit
async def test_complaint_filters_apply_before_pagination_and_count_filtered_rows():
    db = MagicMock()
    db.execute = AsyncMock(return_value=Rows())
    db.scalar = AsyncMock(return_value=24)

    rows, total = await ComplaintRepository().get_all_complaints(
        db,
        status="assigned",
        priority="high",
        area="north",
        assigned_to=9,
        skip=10,
        limit=10,
    )

    query = compiled(db.execute.await_args.args[0])
    count_query = compiled(db.scalar.await_args.args[0])
    assert rows == [] and total == 24
    assert "status = 'assigned'" in query and "priority = 'high'" in query
    assert "north" in query and "lineman_id = 9" in query
    assert " limit 10 offset 10" in query
    assert all(value in count_query for value in ("assigned", "high", "north", "9"))
    assert " limit " not in count_query and " offset " not in count_query


@pytest.mark.asyncio
@pytest.mark.unit
async def test_employee_filters_and_pagination_share_filtered_count():
    db = MagicMock()
    db.execute = AsyncMock(return_value=Rows())
    db.scalar = AsyncMock(return_value=2)

    rows, total = await EmployeeRepository().get_all_employees(
        db, 5, 5, search="ravi", is_active=False, role="LINEMAN"
    )

    query = compiled(db.execute.await_args.args[0])
    count_query = compiled(db.scalar.await_args.args[0])
    assert rows == [] and total == 2
    assert "ravi" in query and "is_active = false" in query
    assert "lineman" in query and " limit 5 offset 5" in query
    assert all(value in count_query for value in ("ravi", "false", "lineman"))


@pytest.mark.asyncio
@pytest.mark.unit
async def test_customer_filters_and_pagination_share_filtered_count():
    db = MagicMock()
    db.execute = AsyncMock(return_value=Rows())
    db.scalar = AsyncMock(return_value=3)

    rows, total = await CustomerRepository().get_all_customers(
        db, 10, 0, search="meena", area="west"
    )

    query = compiled(db.execute.await_args.args[0])
    count_query = compiled(db.scalar.await_args.args[0])
    assert rows == [] and total == 3
    assert "meena" in query and "west" in query
    assert " limit 10 offset 0" in query
    assert "meena" in count_query and "west" in count_query


@pytest.mark.asyncio
@pytest.mark.unit
async def test_repair_filters_and_pagination_share_filtered_count():
    db = MagicMock()
    db.execute = AsyncMock(return_value=Rows())
    db.scalar = AsyncMock(return_value=1)

    rows, total = await RepairRepository().get_all_repair_details(
        db, lineman_id=4, complaint_id=22, skip=10, limit=5
    )

    query = compiled(db.execute.await_args.args[0])
    count_query = compiled(db.scalar.await_args.args[0])
    assert rows == [] and total == 1
    assert "lineman_id = 4" in query and "complaint_id = 22" in query
    assert " limit 5 offset 10" in query
    assert "lineman_id = 4" in count_query and "complaint_id = 22" in count_query
