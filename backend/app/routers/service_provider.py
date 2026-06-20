from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app import schemas
from app.routers.customer_service import build_warranty_card_response

router = APIRouter()


def log_operation(conn, user_id, user_name, action, target_type, target_id, detail):
    conn.execute(
        """INSERT INTO operation_logs (user_id, user_name, action, target_type, target_id, detail)
           VALUES (?, ?, ?, ?, ?, ?)""",
        [user_id, user_name, action, target_type, target_id, detail]
    )


def add_follow_up(conn, card_id, action_type, content, operator_id, operator_role):
    conn.execute(
        """INSERT INTO follow_up_records (warranty_card_id, action_type, content, operator_id, operator_role)
           VALUES (?, ?, ?, ?, ?)""",
        [card_id, action_type, content, operator_id, operator_role]
    )


def get_provider_id(conn, current_user):
    provider = conn.execute(
        "SELECT id FROM service_providers WHERE provider_name LIKE ?",
        [f"%{current_user['full_name']}%"]
    ).fetchone()
    return provider[0] if provider else None


@router.get("/my-cards", response_model=List[schemas.WarrantyCardResponse])
def list_my_cards(
    current_user: dict = Depends(require_role("service_provider", "admin")),
    skip: int = 0,
    limit: int = 100,
    status: Optional[str] = None
):
    with get_db() as conn:
        provider_id = None
        if current_user["role"] == "service_provider":
            provider_id = get_provider_id(conn, current_user)
            if not provider_id:
                return []
        
        query = "SELECT * FROM warranty_cards WHERE service_provider_id = ?"
        params = [provider_id] if provider_id else []
        
        if current_user["role"] == "admin":
            query = "SELECT * FROM warranty_cards WHERE 1=1"
            params = []
        
        if status:
            query += " AND status = ?"
            params.append(status)
        
        query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
        params.extend([limit, skip])
        
        rows = conn.execute(query, params).fetchall()
        return build_warranty_card_response(rows, conn)


@router.post("/submit-result")
def submit_service_result(
    data: schemas.ServiceResultCreate,
    current_user: dict = Depends(require_role("service_provider", "admin"))
):
    with get_db() as conn:
        card = conn.execute("SELECT * FROM warranty_cards WHERE id = ?", [data.warranty_card_id]).fetchone()
        if not card:
            raise HTTPException(status_code=404, detail="保修卡不存在")
        
        provider_id = None
        if current_user["role"] == "service_provider":
            provider_id = get_provider_id(conn, current_user)
            if not provider_id or card[11] != provider_id:
                raise HTTPException(status_code=403, detail="无权处理此保修卡")
        else:
            provider_id = card[11]
        
        now = datetime.now()
        
        conn.execute(
            """INSERT INTO service_results 
               (warranty_card_id, detection_result, handling_action, parts_consumed, 
                completion_note, service_provider_id, operator_id, completed_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            [data.warranty_card_id, data.detection_result, data.handling_action,
             data.parts_consumed, data.completion_note, provider_id,
             current_user["id"], now]
        )
        
        conn.execute(
            "UPDATE warranty_cards SET status = '待用户确认', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [data.warranty_card_id]
        )
        
        add_follow_up(conn, data.warranty_card_id, "提交服务结果",
                      f"检测结果: {data.detection_result}\n处理动作: {data.handling_action}\n配件消耗: {data.parts_consumed or '无'}\n完成说明: {data.completion_note or '无'}",
                      current_user["id"], current_user["role"])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "提交服务结果", "warranty_card", data.warranty_card_id,
                      f"检测结果: {data.detection_result[:50]}")
        conn.commit()
        
        return {"message": "服务结果已提交"}
