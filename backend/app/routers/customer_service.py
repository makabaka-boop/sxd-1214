from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from datetime import datetime, timedelta

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app import schemas

router = APIRouter()


STATUS_FLOW = ["待登记", "待分派", "处理中", "待用户确认", "已完成", "已关闭"]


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


def build_warranty_card_response(rows, conn):
    results = []
    now = datetime.now()
    for r in rows:
        is_overdue = False
        due_at = r[14]
        if due_at and r[8] not in ["已完成", "已关闭"]:
            is_overdue = now > due_at
        
        product = conn.execute(
            "SELECT model_code, model_name FROM product_models WHERE id = ?", [r[2]]
        ).fetchone() if r[2] else None
        
        issue = conn.execute(
            "SELECT issue_name FROM issue_types WHERE id = ?", [r[9]]
        ).fetchone() if r[9] else None
        
        provider = conn.execute(
            "SELECT provider_name FROM service_providers WHERE id = ?", [r[11]]
        ).fetchone() if r[11] else None
        
        results.append({
            "id": r[0],
            "serial_number": r[1],
            "product_model_id": r[2],
            "product_model_code": product[0] if product else None,
            "product_model_name": product[1] if product else None,
            "user_name": r[3],
            "user_phone": r[4],
            "user_address": r[5],
            "purchase_date": r[6],
            "warranty_expiry": r[7],
            "status": r[8],
            "issue_type_id": r[9],
            "issue_type_name": issue[0] if issue else None,
            "issue_description": r[10],
            "service_provider_id": r[11],
            "service_provider_name": provider[0] if provider else None,
            "assigned_by": r[12],
            "assigned_at": r[13],
            "due_at": r[14],
            "is_overdue": is_overdue,
            "created_by": r[15],
            "created_at": r[16],
            "updated_at": r[17]
        })
    return results


@router.get("/warranty-cards", response_model=List[schemas.WarrantyCardResponse])
def list_warranty_cards(
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider")),
    skip: int = 0,
    limit: int = 100,
    status: Optional[str] = None,
    product_model_id: Optional[int] = None,
    service_provider_id: Optional[int] = None,
    issue_type_id: Optional[int] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    serial_number: Optional[str] = None,
    keyword: Optional[str] = None
):
    with get_db() as conn:
        query = "SELECT * FROM warranty_cards WHERE 1=1"
        params = []
        
        if status:
            query += " AND status = ?"
            params.append(status)
        if product_model_id:
            query += " AND product_model_id = ?"
            params.append(product_model_id)
        if service_provider_id:
            query += " AND service_provider_id = ?"
            params.append(service_provider_id)
        if issue_type_id:
            query += " AND issue_type_id = ?"
            params.append(issue_type_id)
        if start_date:
            query += " AND created_at >= ?"
            params.append(start_date)
        if end_date:
            query += " AND created_at <= ?"
            params.append(end_date + " 23:59:59")
        if serial_number:
            query += " AND serial_number LIKE ?"
            params.append(f"%{serial_number}%")
        if keyword:
            query += " AND (user_name LIKE ? OR user_phone LIKE ? OR issue_description LIKE ?)"
            params.extend([f"%{keyword}%", f"%{keyword}%", f"%{keyword}%"])
        
        if current_user["role"] == "service_provider":
            provider_user = conn.execute(
                "SELECT id FROM service_providers WHERE provider_name LIKE ?",
                [f"%{current_user['full_name']}%"]
            ).fetchone()
            if provider_user:
                query += " AND service_provider_id = ?"
                params.append(provider_user[0])
        
        query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
        params.extend([limit, skip])
        
        rows = conn.execute(query, params).fetchall()
        return build_warranty_card_response(rows, conn)


@router.get("/warranty-cards/{card_id}", response_model=schemas.WarrantyCardResponse)
def get_warranty_card(
    card_id: int,
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider"))
):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM warranty_cards WHERE id = ?", [card_id]).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="保修卡不存在")
        result = build_warranty_card_response([row], conn)
        return result[0]


@router.post("/warranty-cards", response_model=schemas.WarrantyCardResponse)
def create_warranty_card(
    data: schemas.WarrantyCardCreate,
    current_user: dict = Depends(require_role("admin", "customer_service"))
):
    with get_db() as conn:
        existing_active = conn.execute(
            """SELECT id FROM warranty_cards 
               WHERE serial_number = ? AND status NOT IN ('已完成', '已关闭')""",
            [data.serial_number]
        ).fetchone()
        if existing_active:
            raise HTTPException(
                status_code=400,
                detail=f"序列号 {data.serial_number} 已存在有效保修卡，不能重复创建"
            )
        
        result = conn.execute(
            """INSERT INTO warranty_cards 
               (serial_number, product_model_id, user_name, user_phone, user_address,
                purchase_date, warranty_expiry, status, issue_type_id, issue_description, created_by)
               VALUES (?, ?, ?, ?, ?, ?, ?, '待登记', ?, ?, ?) RETURNING *""",
            [data.serial_number, data.product_model_id, data.user_name, data.user_phone,
             data.user_address, data.purchase_date, data.warranty_expiry,
             data.issue_type_id, data.issue_description, current_user["id"]]
        ).fetchone()
        
        add_follow_up(conn, result[0], "创建保修卡",
                      f"创建保修卡，序列号: {data.serial_number}",
                      current_user["id"], current_user["role"])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "创建保修卡", "warranty_card", result[0],
                      f"序列号: {data.serial_number}")
        conn.commit()
        
        response = build_warranty_card_response([result], conn)
        return response[0]


@router.put("/warranty-cards/{card_id}", response_model=schemas.WarrantyCardResponse)
def update_warranty_card(
    card_id: int,
    data: schemas.WarrantyCardUpdate,
    current_user: dict = Depends(require_role("admin", "customer_service"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT * FROM warranty_cards WHERE id = ?", [card_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="保修卡不存在")
        
        update_fields = []
        params = []
        
        if data.status is not None:
            if data.status not in STATUS_FLOW:
                raise HTTPException(status_code=400, detail="无效的状态值")
            update_fields.append("status = ?")
            params.append(data.status)
        if data.service_provider_id is not None:
            update_fields.append("service_provider_id = ?")
            params.append(data.service_provider_id)
        if data.issue_type_id is not None:
            update_fields.append("issue_type_id = ?")
            params.append(data.issue_type_id)
        if data.issue_description is not None:
            update_fields.append("issue_description = ?")
            params.append(data.issue_description)
        if data.user_name is not None:
            update_fields.append("user_name = ?")
            params.append(data.user_name)
        if data.user_phone is not None:
            update_fields.append("user_phone = ?")
            params.append(data.user_phone)
        if data.user_address is not None:
            update_fields.append("user_address = ?")
            params.append(data.user_address)
        
        if not update_fields:
            raise HTTPException(status_code=400, detail="没有需要更新的字段")
        
        update_fields.append("updated_at = CURRENT_TIMESTAMP")
        params.append(card_id)
        
        result = conn.execute(
            f"UPDATE warranty_cards SET {', '.join(update_fields)} WHERE id = ? RETURNING *",
            params
        ).fetchone()
        
        add_follow_up(conn, card_id, "更新保修卡",
                      f"更新保修卡信息",
                      current_user["id"], current_user["role"])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "更新保修卡", "warranty_card", card_id, "更新保修卡信息")
        conn.commit()
        
        response = build_warranty_card_response([result], conn)
        return response[0]


@router.post("/warranty-cards/{card_id}/assign", response_model=schemas.WarrantyCardResponse)
def assign_service_provider(
    card_id: int,
    data: schemas.AssignProvider,
    current_user: dict = Depends(require_role("admin", "customer_service"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT * FROM warranty_cards WHERE id = ?", [card_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="保修卡不存在")
        
        provider = conn.execute(
            "SELECT * FROM service_providers WHERE id = ? AND is_active = true",
            [data.service_provider_id]
        ).fetchone()
        if not provider:
            raise HTTPException(status_code=400, detail="服务网点不存在或未启用")
        
        handling_hours = 24
        if existing[9]:
            issue_type = conn.execute(
                "SELECT handling_hours FROM issue_types WHERE id = ?", [existing[9]]
            ).fetchone()
            if issue_type:
                handling_hours = issue_type[0]
        
        now = datetime.now()
        due_at = now + timedelta(hours=handling_hours)
        
        result = conn.execute(
            """UPDATE warranty_cards SET 
               service_provider_id = ?, assigned_by = ?, assigned_at = ?, due_at = ?,
               status = '处理中', updated_at = CURRENT_TIMESTAMP
               WHERE id = ? RETURNING *""",
            [data.service_provider_id, current_user["id"], now, due_at, card_id]
        ).fetchone()
        
        add_follow_up(conn, card_id, "分派服务网点",
                      f"分派服务网点: {provider[1]}，处理时限: {handling_hours}小时",
                      current_user["id"], current_user["role"])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "分派服务网点", "warranty_card", card_id,
                      f"分派给: {provider[1]}")
        conn.commit()
        
        response = build_warranty_card_response([result], conn)
        return response[0]


@router.post("/warranty-cards/{card_id}/feedback")
def add_user_feedback(
    card_id: int,
    feedback_data: dict,
    current_user: dict = Depends(require_role("admin", "customer_service"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id, status FROM warranty_cards WHERE id = ?", [card_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="保修卡不存在")
        
        content = feedback_data.get("content", "")
        if not content:
            raise HTTPException(status_code=400, detail="反馈内容不能为空")
        
        if existing[1] == "待登记":
            conn.execute("UPDATE warranty_cards SET status = '待分派', updated_at = CURRENT_TIMESTAMP WHERE id = ?", [card_id])
        
        add_follow_up(conn, card_id, "登记用户反馈", content,
                      current_user["id"], current_user["role"])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "登记用户反馈", "warranty_card", card_id, content[:100])
        conn.commit()
        return {"message": "反馈已记录"}


@router.post("/warranty-cards/{card_id}/communication")
def record_communication(
    card_id: int,
    comm_data: dict,
    current_user: dict = Depends(require_role("admin", "customer_service"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id FROM warranty_cards WHERE id = ?", [card_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="保修卡不存在")
        
        content = comm_data.get("content", "")
        if not content:
            raise HTTPException(status_code=400, detail="沟通内容不能为空")
        
        add_follow_up(conn, card_id, "沟通记录", content,
                      current_user["id"], current_user["role"])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "记录沟通结果", "warranty_card", card_id, content[:100])
        conn.commit()
        return {"message": "沟通记录已保存"}


@router.post("/warranty-cards/{card_id}/confirm")
def confirm_completion(
    card_id: int,
    confirm_data: schemas.UserConfirm,
    current_user: dict = Depends(require_role("admin", "customer_service"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT * FROM warranty_cards WHERE id = ?", [card_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="保修卡不存在")
        
        now = datetime.now()
        
        if confirm_data.confirmed:
            conn.execute(
                "UPDATE warranty_cards SET status = '已完成', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                [card_id]
            )
            conn.execute(
                "UPDATE service_results SET user_confirmed = true, user_confirm_at = ? WHERE warranty_card_id = ?",
                [now, card_id]
            )
            add_follow_up(conn, card_id, "用户确认", "用户已确认完成，保修卡关闭",
                          current_user["id"], current_user["role"])
        else:
            conn.execute(
                "UPDATE warranty_cards SET status = '处理中', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
                [card_id]
            )
            add_follow_up(conn, card_id, "用户确认", "用户未确认，退回处理中",
                          current_user["id"], current_user["role"])
        
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "用户确认完成", "warranty_card", card_id,
                      f"确认结果: {'已确认' if confirm_data.confirmed else '未确认'}")
        conn.commit()
        return {"message": "确认结果已记录"}


@router.post("/warranty-cards/{card_id}/close")
def close_warranty_card(
    card_id: int,
    current_user: dict = Depends(require_role("admin", "customer_service"))
):
    with get_db() as conn:
        existing = conn.execute("SELECT id FROM warranty_cards WHERE id = ?", [card_id]).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="保修卡不存在")
        
        conn.execute(
            "UPDATE warranty_cards SET status = '已关闭', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [card_id]
        )
        add_follow_up(conn, card_id, "关闭保修卡", "保修卡已手动关闭",
                      current_user["id"], current_user["role"])
        log_operation(conn, current_user["id"], current_user["full_name"],
                      "关闭保修卡", "warranty_card", card_id, "手动关闭保修卡")
        conn.commit()
        return {"message": "保修卡已关闭"}


@router.get("/warranty-cards/{card_id}/follow-ups", response_model=List[schemas.FollowUpRecordResponse])
def list_follow_ups(
    card_id: int,
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider"))
):
    with get_db() as conn:
        rows = conn.execute(
            """SELECT f.*, u.full_name 
               FROM follow_up_records f 
               LEFT JOIN users u ON f.operator_id = u.id 
               WHERE f.warranty_card_id = ? 
               ORDER BY f.created_at DESC""",
            [card_id]
        ).fetchall()
        
        return [
            {"id": r[0], "warranty_card_id": r[1], "action_type": r[2], "content": r[3],
             "operator_id": r[4], "operator_name": r[7], "operator_role": r[5], "created_at": r[6]}
            for r in rows
        ]


@router.get("/warranty-cards/{card_id}/service-result", response_model=Optional[schemas.ServiceResultResponse])
def get_service_result(
    card_id: int,
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider"))
):
    with get_db() as conn:
        row = conn.execute(
            """SELECT sr.*, sp.provider_name 
               FROM service_results sr 
               LEFT JOIN service_providers sp ON sr.service_provider_id = sp.id 
               WHERE sr.warranty_card_id = ? 
               ORDER BY sr.created_at DESC LIMIT 1""",
            [card_id]
        ).fetchone()
        
        if not row:
            return None
        
        return {
            "id": row[0], "warranty_card_id": row[1],
            "detection_result": row[2], "handling_action": row[3],
            "parts_consumed": row[4], "completion_note": row[5],
            "service_provider_id": row[6], "service_provider_name": row[12],
            "operator_id": row[7], "completed_at": row[8],
            "user_confirmed": row[9] if row[9] else False,
            "user_confirm_at": row[10], "created_at": row[11]
        }
