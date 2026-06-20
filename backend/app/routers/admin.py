from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user, require_role, get_password_hash
from app import schemas

router = APIRouter()


def log_operation(conn, user_id, user_name, action, target_type, target_id, detail):
    conn.execute(
        """INSERT INTO operation_logs (user_id, user_name, action, target_type, target_id, detail)
           VALUES (?, ?, ?, ?, ?, ?)""",
        [user_id, user_name, action, target_type, target_id, detail]
    )


# ========== 产品型号 ==========

@router.get("/product-models", response_model=List[schemas.ProductModelResponse])
def list_product_models(
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider")),
    skip: int = 0,
    limit: int = 100
):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM product_models ORDER BY created_at DESC LIMIT ? OFFSET ?",
            [limit, skip]
        ).fetchall()
        return [
            {"id": r[0], "model_code": r[1], "model_name": r[2], "category": r[3],
             "warranty_months": r[4], "description": r[5], "created_at": r[6]}
            for r in rows
        ]


@router.post("/product-models", response_model=schemas.ProductModelResponse)
def create_product_model(
    data: schemas.ProductModelCreate,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute(
            "SELECT id FROM product_models WHERE model_code = ?", [data.model_code]
        ).fetchone()
        if existing:
            raise HTTPException(status_code=400, detail="型号编码已存在")
        
        result = conn.execute(
            """INSERT INTO product_models (model_code, model_name, category, warranty_months, description)
               VALUES (?, ?, ?, ?, ?) RETURNING *""",
            [data.model_code, data.model_name, data.category, data.warranty_months, data.description]
        ).fetchone()
        
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "创建产品型号", "product_model", result[0],
                      f"创建型号: {data.model_code} - {data.model_name}")
        conn.commit()
        
        return {"id": result[0], "model_code": result[1], "model_name": result[2],
                "category": result[3], "warranty_months": result[4],
                "description": result[5], "created_at": result[6]}


@router.put("/product-models/{model_id}", response_model=schemas.ProductModelResponse)
def update_product_model(
    model_id: int,
    data: schemas.ProductModelUpdate,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT * FROM product_models WHERE id = ?", [model_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="产品型号不存在")
        
        result = conn.execute(
            """UPDATE product_models SET model_code=?, model_name=?, category=?, warranty_months=?, description=?
               WHERE id=? RETURNING *""",
            [data.model_code, data.model_name, data.category, data.warranty_months, data.description, model_id]
        ).fetchone()
        
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "更新产品型号", "product_model", model_id,
                      f"更新型号: {data.model_code} - {data.model_name}")
        conn.commit()
        
        return {"id": result[0], "model_code": result[1], "model_name": result[2],
                "category": result[3], "warranty_months": result[4],
                "description": result[5], "created_at": result[6]}


@router.delete("/product-models/{model_id}")
def delete_product_model(
    model_id: int,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id, model_code, model_name FROM product_models WHERE id = ?", [model_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="产品型号不存在")
        
        conn.execute("DELETE FROM product_models WHERE id = ?", [model_id])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "删除产品型号", "product_model", model_id,
                      f"删除型号: {existing[1]} - {existing[2]}")
        conn.commit()
        return {"message": "删除成功"}


# ========== 保修规则 ==========

@router.get("/warranty-rules", response_model=List[schemas.WarrantyRuleResponse])
def list_warranty_rules(
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider")),
    skip: int = 0,
    limit: int = 100
):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM warranty_rules ORDER BY created_at DESC LIMIT ? OFFSET ?",
            [limit, skip]
        ).fetchall()
        return [
            {"id": r[0], "rule_name": r[1], "product_model_id": r[2], "warranty_months": r[3],
             "conditions": r[4], "is_active": r[5], "created_at": r[6]}
            for r in rows
        ]


@router.post("/warranty-rules", response_model=schemas.WarrantyRuleResponse)
def create_warranty_rule(
    data: schemas.WarrantyRuleCreate,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        result = conn.execute(
            """INSERT INTO warranty_rules (rule_name, product_model_id, warranty_months, conditions, is_active)
               VALUES (?, ?, ?, ?, ?) RETURNING *""",
            [data.rule_name, data.product_model_id, data.warranty_months, data.conditions, data.is_active]
        ).fetchone()
        
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "创建保修规则", "warranty_rule", result[0], f"创建规则: {data.rule_name}")
        conn.commit()
        
        return {"id": result[0], "rule_name": result[1], "product_model_id": result[2],
                "warranty_months": result[3], "conditions": result[4],
                "is_active": result[5], "created_at": result[6]}


@router.put("/warranty-rules/{rule_id}", response_model=schemas.WarrantyRuleResponse)
def update_warranty_rule(
    rule_id: int,
    data: schemas.WarrantyRuleUpdate,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id FROM warranty_rules WHERE id = ?", [rule_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="保修规则不存在")
        
        result = conn.execute(
            """UPDATE warranty_rules SET rule_name=?, product_model_id=?, warranty_months=?, conditions=?, is_active=?
               WHERE id=? RETURNING *""",
            [data.rule_name, data.product_model_id, data.warranty_months, data.conditions, data.is_active, rule_id]
        ).fetchone()
        
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "更新保修规则", "warranty_rule", rule_id, f"更新规则: {data.rule_name}")
        conn.commit()
        
        return {"id": result[0], "rule_name": result[1], "product_model_id": result[2],
                "warranty_months": result[3], "conditions": result[4],
                "is_active": result[5], "created_at": result[6]}


@router.delete("/warranty-rules/{rule_id}")
def delete_warranty_rule(
    rule_id: int,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id, rule_name FROM warranty_rules WHERE id = ?", [rule_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="保修规则不存在")
        
        conn.execute("DELETE FROM warranty_rules WHERE id = ?", [rule_id])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "删除保修规则", "warranty_rule", rule_id, f"删除规则: {existing[1]}")
        conn.commit()
        return {"message": "删除成功"}


# ========== 服务网点 ==========

@router.get("/service-providers", response_model=List[schemas.ServiceProviderResponse])
def list_service_providers(
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider")),
    skip: int = 0,
    limit: int = 100,
    active_only: Optional[bool] = None
):
    with get_db() as conn:
        query = "SELECT * FROM service_providers"
        params = []
        if active_only is not None:
            query += " WHERE is_active = ?"
            params.append(active_only)
        query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
        params.extend([limit, skip])
        
        rows = conn.execute(query, params).fetchall()
        return [
            {"id": r[0], "provider_name": r[1], "contact_person": r[2], "phone": r[3],
             "address": r[4], "region": r[5], "rating": float(r[6]) if r[6] else 5.0,
             "is_active": r[7], "created_at": r[8]}
            for r in rows
        ]


@router.post("/service-providers", response_model=schemas.ServiceProviderResponse)
def create_service_provider(
    data: schemas.ServiceProviderCreate,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        result = conn.execute(
            """INSERT INTO service_providers (provider_name, contact_person, phone, address, region, is_active)
               VALUES (?, ?, ?, ?, ?, ?) RETURNING *""",
            [data.provider_name, data.contact_person, data.phone, data.address, data.region, data.is_active]
        ).fetchone()
        
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "创建服务网点", "service_provider", result[0], f"创建网点: {data.provider_name}")
        conn.commit()
        
        return {"id": result[0], "provider_name": result[1], "contact_person": result[2],
                "phone": result[3], "address": result[4], "region": result[5],
                "rating": float(result[6]) if result[6] else 5.0,
                "is_active": result[7], "created_at": result[8]}


@router.put("/service-providers/{provider_id}", response_model=schemas.ServiceProviderResponse)
def update_service_provider(
    provider_id: int,
    data: schemas.ServiceProviderUpdate,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id FROM service_providers WHERE id = ?", [provider_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="服务网点不存在")
        
        result = conn.execute(
            """UPDATE service_providers SET provider_name=?, contact_person=?, phone=?, address=?, region=?, is_active=?
               WHERE id=? RETURNING *""",
            [data.provider_name, data.contact_person, data.phone, data.address, data.region, data.is_active, provider_id]
        ).fetchone()
        
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "更新服务网点", "service_provider", provider_id, f"更新网点: {data.provider_name}")
        conn.commit()
        
        return {"id": result[0], "provider_name": result[1], "contact_person": result[2],
                "phone": result[3], "address": result[4], "region": result[5],
                "rating": float(result[6]) if result[6] else 5.0,
                "is_active": result[7], "created_at": result[8]}


@router.delete("/service-providers/{provider_id}")
def delete_service_provider(
    provider_id: int,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id, provider_name FROM service_providers WHERE id = ?", [provider_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="服务网点不存在")
        
        conn.execute("DELETE FROM service_providers WHERE id = ?", [provider_id])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "删除服务网点", "service_provider", provider_id, f"删除网点: {existing[1]}")
        conn.commit()
        return {"message": "删除成功"}


# ========== 问题类型 ==========

@router.get("/issue-types", response_model=List[schemas.IssueTypeResponse])
def list_issue_types(
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider")),
    skip: int = 0,
    limit: int = 100
):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM issue_types ORDER BY created_at DESC LIMIT ? OFFSET ?",
            [limit, skip]
        ).fetchall()
        return [
            {"id": r[0], "issue_name": r[1], "issue_code": r[2], "handling_hours": r[3],
             "description": r[4], "created_at": r[5]}
            for r in rows
        ]


@router.post("/issue-types", response_model=schemas.IssueTypeResponse)
def create_issue_type(
    data: schemas.IssueTypeCreate,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id FROM issue_types WHERE issue_code = ?", [data.issue_code]).fetchone()
        if existing:
            raise HTTPException(status_code=400, detail="问题编码已存在")
        
        result = conn.execute(
            """INSERT INTO issue_types (issue_name, issue_code, handling_hours, description)
               VALUES (?, ?, ?, ?) RETURNING *""",
            [data.issue_name, data.issue_code, data.handling_hours, data.description]
        ).fetchone()
        
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "创建问题类型", "issue_type", result[0], f"创建问题: {data.issue_name}")
        conn.commit()
        
        return {"id": result[0], "issue_name": result[1], "issue_code": result[2],
                "handling_hours": result[3], "description": result[4], "created_at": result[5]}


@router.put("/issue-types/{issue_id}", response_model=schemas.IssueTypeResponse)
def update_issue_type(
    issue_id: int,
    data: schemas.IssueTypeUpdate,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id FROM issue_types WHERE id = ?", [issue_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="问题类型不存在")
        
        result = conn.execute(
            """UPDATE issue_types SET issue_name=?, issue_code=?, handling_hours=?, description=?
               WHERE id=? RETURNING *""",
            [data.issue_name, data.issue_code, data.handling_hours, data.description, issue_id]
        ).fetchone()
        
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "更新问题类型", "issue_type", issue_id, f"更新问题: {data.issue_name}")
        conn.commit()
        
        return {"id": result[0], "issue_name": result[1], "issue_code": result[2],
                "handling_hours": result[3], "description": result[4], "created_at": result[5]}


@router.delete("/issue-types/{issue_id}")
def delete_issue_type(
    issue_id: int,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id, issue_name FROM issue_types WHERE id = ?", [issue_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="问题类型不存在")
        
        conn.execute("DELETE FROM issue_types WHERE id = ?", [issue_id])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "删除问题类型", "issue_type", issue_id, f"删除问题: {existing[1]}")
        conn.commit()
        return {"message": "删除成功"}


# ========== 用户管理 ==========

@router.get("/users", response_model=List[schemas.UserResponse])
def list_users(
    current_user: dict = Depends(require_role("admin")),
    skip: int = 0,
    limit: int = 100,
    role: Optional[str] = None
):
    with get_db() as conn:
        query = "SELECT id, username, full_name, role, is_active, created_at FROM users"
        params = []
        if role:
            query += " WHERE role = ?"
            params.append(role)
        query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
        params.extend([limit, skip])
        
        rows = conn.execute(query, params).fetchall()
        return [
            {"id": r[0], "username": r[1], "full_name": r[2], "role": r[3],
             "is_active": r[4], "created_at": r[5]}
            for r in rows
        ]


@router.post("/users", response_model=schemas.UserResponse)
def create_user(
    data: schemas.UserCreate,
    current_user: dict = Depends(require_role("admin"))
):
    if data.role not in ["admin", "customer_service", "service_provider"]:
        raise HTTPException(status_code=400, detail="无效的角色类型")
    
    with get_db() as conn:
        existing = conn.execute("SELECT id FROM users WHERE username = ?", [data.username]).fetchone()
        if existing:
            raise HTTPException(status_code=400, detail="用户名已存在")
        
        hashed_pw = get_password_hash(data.password)
        result = conn.execute(
            """INSERT INTO users (username, hashed_password, full_name, role)
               VALUES (?, ?, ?, ?) RETURNING id, username, full_name, role, is_active, created_at""",
            [data.username, hashed_pw, data.full_name, data.role]
        ).fetchone()
        
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "创建用户", "user", result[0], f"创建用户: {data.username} - {data.role}")
        conn.commit()
        
        return {"id": result[0], "username": result[1], "full_name": result[2],
                "role": result[3], "is_active": result[4], "created_at": result[5]}


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    current_user: dict = Depends(require_role("admin"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id, username FROM users WHERE id = ?", [user_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="用户不存在")
        
        conn.execute("DELETE FROM users WHERE id = ?", [user_id])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "删除用户", "user", user_id, f"删除用户: {existing[1]}")
        conn.commit()
        return {"message": "删除成功"}


# ========== 操作日志 ==========

@router.get("/operation-logs", response_model=List[schemas.OperationLogResponse])
def list_operation_logs(
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider")),
    skip: int = 0,
    limit: int = 100,
    user_id: Optional[int] = None,
    action: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
):
    with get_db() as conn:
        query = "SELECT * FROM operation_logs WHERE 1=1"
        params = []
        
        if user_id:
            query += " AND user_id = ?"
            params.append(user_id)
        if action:
            query += " AND action LIKE ?"
            params.append(f"%{action}%")
        if start_date:
            query += " AND created_at >= ?"
            params.append(start_date)
        if end_date:
            query += " AND created_at <= ?"
            params.append(end_date + " 23:59:59")
        
        query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
        params.extend([limit, skip])
        
        rows = conn.execute(query, params).fetchall()
        return [
            {"id": r[0], "user_id": r[1], "user_name": r[2], "action": r[3],
             "target_type": r[4], "target_id": r[5], "detail": r[6],
             "ip_address": r[7], "created_at": r[8]}
            for r in rows
        ]
