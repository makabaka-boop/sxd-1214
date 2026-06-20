from fastapi import APIRouter, Depends
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta, date

from app.core.database import get_db
from app.core.security import require_role

router = APIRouter()


@router.get("/overview")
def get_overview(
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider"))
):
    with get_db() as conn:
        total_cards = conn.execute("SELECT COUNT(*) FROM warranty_cards").fetchone()[0]
        status_stats = conn.execute(
            "SELECT status, COUNT(*) FROM warranty_cards GROUP BY status"
        ).fetchall()
        
        today_start = datetime.combine(date.today(), datetime.min.time())
        today_cards = conn.execute(
            "SELECT COUNT(*) FROM warranty_cards WHERE created_at >= ?",
            [today_start]
        ).fetchone()[0]
        
        now = datetime.now()
        overdue_cards = conn.execute(
            """SELECT COUNT(*) FROM warranty_cards 
               WHERE due_at IS NOT NULL AND due_at < ? 
               AND status NOT IN ('已完成', '已关闭')""",
            [now]
        ).fetchone()[0]
        
        status_map = {s[0]: s[1] for s in status_stats}
        
        return {
            "total_cards": total_cards,
            "today_new": today_cards,
            "overdue_count": overdue_cards,
            "pending_register": status_map.get("待登记", 0),
            "pending_assign": status_map.get("待分派", 0),
            "processing": status_map.get("处理中", 0),
            "pending_confirm": status_map.get("待用户确认", 0),
            "completed": status_map.get("已完成", 0),
            "closed": status_map.get("已关闭", 0)
        }


@router.get("/issue-trend")
def get_issue_trend(
    days: int = 30,
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider"))
):
    with get_db() as conn:
        start_date = datetime.now() - timedelta(days=days)
        rows = conn.execute(
            """SELECT CAST(wc.created_at AS DATE) as date, it.issue_name, COUNT(*) as cnt
               FROM warranty_cards wc
               LEFT JOIN issue_types it ON wc.issue_type_id = it.id
               WHERE wc.created_at >= ?
               GROUP BY CAST(wc.created_at AS DATE), it.issue_name
               ORDER BY date DESC, cnt DESC""",
            [start_date]
        ).fetchall()
        
        dates = set()
        issue_data = {}
        for r in rows:
            date_str = str(r[0]) if r[0] else ""
            issue_name = r[1] or "未分类"
            count = r[2]
            dates.add(date_str)
            if issue_name not in issue_data:
                issue_data[issue_name] = {}
            issue_data[issue_name][date_str] = count
        
        sorted_dates = sorted(list(dates))
        result = []
        for issue, data in issue_data.items():
            counts = [data.get(d, 0) for d in sorted_dates]
            result.append({"issue_type": issue, "dates": sorted_dates, "counts": counts})
        
        return result


@router.get("/overdue-items")
def get_overdue_items(
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider"))
):
    with get_db() as conn:
        now = datetime.now()
        rows = conn.execute(
            """SELECT wc.id, wc.serial_number, wc.status, wc.due_at, wc.created_at,
                       pm.model_name, sp.provider_name, it.issue_name
               FROM warranty_cards wc
               LEFT JOIN product_models pm ON wc.product_model_id = pm.id
               LEFT JOIN service_providers sp ON wc.service_provider_id = sp.id
               LEFT JOIN issue_types it ON wc.issue_type_id = it.id
               WHERE wc.due_at IS NOT NULL AND wc.due_at < ? 
               AND wc.status NOT IN ('已完成', '已关闭')
               ORDER BY wc.due_at ASC""",
            [now]
        ).fetchall()
        
        return [
            {
                "id": r[0],
                "serial_number": r[1],
                "status": r[2],
                "due_at": str(r[3]) if r[3] else None,
                "created_at": str(r[4]) if r[4] else None,
                "product_model": r[5],
                "service_provider": r[6],
                "issue_type": r[7],
                "overdue_hours": round((now - r[3]).total_seconds() / 3600, 1) if r[3] else 0
            }
            for r in rows
        ]


@router.get("/model-risk")
def get_model_risk(
    threshold: int = 3,
    days: int = 30,
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider"))
):
    with get_db() as conn:
        start_date = datetime.now() - timedelta(days=days)
        rows = conn.execute(
            """SELECT pm.id, pm.model_code, pm.model_name, pm.category,
                       COUNT(wc.id) as issue_count,
                       COUNT(DISTINCT wc.issue_type_id) as issue_type_count
               FROM product_models pm
               LEFT JOIN warranty_cards wc ON pm.id = wc.product_model_id
                   AND wc.created_at >= ?
               GROUP BY pm.id, pm.model_code, pm.model_name, pm.category
               HAVING COUNT(wc.id) >= ?
               ORDER BY issue_count DESC""",
            [start_date, threshold]
        ).fetchall()
        
        return [
            {
                "model_id": r[0],
                "model_code": r[1],
                "model_name": r[2],
                "category": r[3],
                "issue_count": r[4],
                "issue_type_count": r[5],
                "risk_level": "高" if r[4] >= threshold * 3 else ("中" if r[4] >= threshold * 2 else "低")
            }
            for r in rows
        ]


@router.get("/provider-performance")
def get_provider_performance(
    days: int = 30,
    current_user: dict = Depends(require_role("admin", "customer_service", "service_provider"))
):
    with get_db() as conn:
        start_date = datetime.now() - timedelta(days=days)
        now = datetime.now()
        rows = conn.execute(
            """SELECT sp.id, sp.provider_name, sp.region, sp.rating,
                       COUNT(DISTINCT wc.id) as total_cards,
                       COUNT(DISTINCT CASE WHEN wc.status = '已完成' THEN wc.id END) as completed_cards,
                       COUNT(DISTINCT CASE WHEN sr.user_confirmed = true THEN wc.id END) as confirmed_cards,
                       COUNT(DISTINCT CASE WHEN wc.due_at IS NOT NULL AND wc.due_at < ? 
                           AND wc.status NOT IN ('已完成', '已关闭') THEN wc.id END) as overdue_cards
               FROM service_providers sp
               LEFT JOIN warranty_cards wc ON sp.id = wc.service_provider_id
                   AND wc.created_at >= ?
               LEFT JOIN service_results sr ON wc.id = sr.warranty_card_id
               WHERE sp.is_active = true
               GROUP BY sp.id, sp.provider_name, sp.region, sp.rating
               ORDER BY total_cards DESC""",
            [now, start_date]
        ).fetchall()
        
        result = []
        for r in rows:
            total = r[4] or 0
            completed = r[5] or 0
            confirmed = r[6] or 0
            overdue = r[7] or 0
            completion_rate = round((completed / total * 100), 2) if total > 0 else 0
            confirm_rate = round((confirmed / completed * 100), 2) if completed > 0 else 0
            
            quality_level = "优" if completion_rate >= 90 and confirm_rate >= 80 else \
                           ("良" if completion_rate >= 70 and confirm_rate >= 60 else \
                           ("中" if completion_rate >= 50 else "低"))
            
            result.append({
                "provider_id": r[0],
                "provider_name": r[1],
                "region": r[2],
                "rating": float(r[3]) if r[3] else 5.0,
                "total_cards": total,
                "completed_cards": completed,
                "confirmed_cards": confirmed,
                "overdue_cards": overdue,
                "completion_rate": completion_rate,
                "confirm_rate": confirm_rate,
                "quality_level": quality_level
            })
        
        return result


@router.get("/missing-confirmations")
def get_missing_confirmations(
    days: int = 7,
    current_user: dict = Depends(require_role("admin", "customer_service"))
):
    with get_db() as conn:
        threshold_time = datetime.now() - timedelta(days=days)
        rows = conn.execute(
            """SELECT wc.id, wc.serial_number, wc.status, wc.updated_at,
                       pm.model_name, wc.user_name, wc.user_phone,
                       sp.provider_name, sr.completed_at
               FROM warranty_cards wc
               LEFT JOIN product_models pm ON wc.product_model_id = pm.id
               LEFT JOIN service_providers sp ON wc.service_provider_id = sp.id
               LEFT JOIN service_results sr ON wc.id = sr.warranty_card_id
               WHERE wc.status = '待用户确认'
                   AND (sr.user_confirmed = false OR sr.user_confirmed IS NULL)
                   AND sr.completed_at <= ?
               ORDER BY sr.completed_at ASC""",
            [threshold_time]
        ).fetchall()
        
        return [
            {
                "id": r[0],
                "serial_number": r[1],
                "status": r[2],
                "updated_at": str(r[3]) if r[3] else None,
                "product_model": r[4],
                "user_name": r[5],
                "user_phone": r[6],
                "service_provider": r[7],
                "completed_at": str(r[8]) if r[8] else None,
                "pending_days": (datetime.now() - r[8]).days if r[8] else 0
            }
            for r in rows
        ]
