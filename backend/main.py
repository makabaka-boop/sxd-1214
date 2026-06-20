import os
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.config import settings
from app.core.database import init_db, get_db
from app.core.security import get_password_hash
from app.routers import auth, admin, customer_service, service_provider, statistics

app = FastAPI(title="电子保修卡与售后跟进平台", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def seed_data():
    with get_db() as conn:
        users_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        if users_count == 0:
            admin_hash = get_password_hash("admin123")
            cs_hash = get_password_hash("cs123456")
            sp_hash = get_password_hash("sp123456")
            
            conn.execute(
                """INSERT INTO users (username, hashed_password, full_name, role) VALUES
                   ('admin', ?, '系统管理员', 'admin'),
                   ('cs001', ?, '客服小王', 'customer_service'),
                   ('cs002', ?, '客服小李', 'customer_service'),
                   ('sp001', ?, '北京服务中心', 'service_provider'),
                   ('sp002', ?, '上海服务中心', 'service_provider'),
                   ('sp003', ?, '广州服务中心', 'service_provider')""",
                [admin_hash, cs_hash, cs_hash, sp_hash, sp_hash, sp_hash]
            )
            print("已创建初始用户账号")
        
        models_count = conn.execute("SELECT COUNT(*) FROM product_models").fetchone()[0]
        if models_count == 0:
            conn.execute(
                """INSERT INTO product_models (model_code, model_name, category, warranty_months, description) VALUES
                   ('KFR-35GW', '变频壁挂空调1.5匹', '空调', 36, '家用变频冷暖空调'),
                   ('BCD-520W', '对开门冰箱520L', '冰箱', 24, '大容量风冷无霜冰箱'),
                   ('MG100V11D', '滚筒洗衣机10KG', '洗衣机', 24, '变频滚筒洗衣机'),
                   ('C21-RT2166', '电磁炉2100W', '小家电', 12, '家用多功能电磁炉'),
                   ('MB-FB40E', '电饭煲4L', '小家电', 12, '智能IH电饭煲')"""
            )
            print("已创建初始产品型号")
        
        issues_count = conn.execute("SELECT COUNT(*) FROM issue_types").fetchone()[0]
        if issues_count == 0:
            conn.execute(
                """INSERT INTO issue_types (issue_name, issue_code, handling_hours, description) VALUES
                   ('无法开机', 'PWR-001', 24, '设备通电后无法正常启动'),
                   ('制冷/制热异常', 'TEMP-001', 48, '温度调节功能异常'),
                   ('噪音过大', 'NOISE-001', 24, '运行时产生异常噪音'),
                   ('漏水', 'LEAK-001', 24, '设备出现液体泄漏'),
                   ('显示异常', 'DISP-001', 12, '显示屏故障或显示错误'),
                   ('按键失灵', 'KEY-001', 12, '物理按键无响应'),
                   ('其他问题', 'OTHER-001', 48, '未分类的其他问题')"""
            )
            print("已创建初始问题类型")
        
        providers_count = conn.execute("SELECT COUNT(*) FROM service_providers").fetchone()[0]
        if providers_count == 0:
            conn.execute(
                """INSERT INTO service_providers (provider_name, contact_person, phone, address, region, rating) VALUES
                   ('北京服务中心', '张经理', '13800000001', '北京市朝阳区建国路88号', '华北', 4.8),
                   ('上海服务中心', '李经理', '13800000002', '上海市浦东新区陆家嘴环路100号', '华东', 4.7),
                   ('广州服务中心', '王经理', '13800000003', '广州市天河区珠江新城5号', '华南', 4.6),
                   ('深圳服务中心', '赵经理', '13800000004', '深圳市南山区科技园10栋', '华南', 4.9),
                   ('成都服务中心', '刘经理', '13800000005', '成都市高新区天府大道200号', '西南', 4.5)"""
            )
            print("已创建初始服务网点")
        
        rules_count = conn.execute("SELECT COUNT(*) FROM warranty_rules").fetchone()[0]
        if rules_count == 0:
            conn.execute(
                """INSERT INTO warranty_rules (rule_name, product_model_id, warranty_months, conditions, is_active) VALUES
                   ('大家电整机保修', NULL, 24, '大家电产品整机保修24个月，主要部件保修36个月', true),
                   ('小家电标准保修', NULL, 12, '小家电产品整机保修12个月', true),
                   ('空调特别保修', 1, 36, '空调产品整机保修3年，压缩机保修5年', true)"""
            )
            print("已创建初始保修规则")
        
        cards_count = conn.execute("SELECT COUNT(*) FROM warranty_cards").fetchone()[0]
        if cards_count == 0:
            now = datetime.now()
            base_time = now - timedelta(days=15)
            conn.execute(
                """INSERT INTO warranty_cards 
                   (serial_number, product_model_id, user_name, user_phone, user_address, 
                    purchase_date, warranty_expiry, status, issue_type_id, issue_description, 
                    service_provider_id, assigned_by, assigned_at, due_at, created_by, created_at, updated_at)
                   VALUES 
                   (?, 1, ?, ?, ?, ?, ?, ?, 1, ?, 
                    1, 2, ?, ?, 2, ?, ?),
                   (?, 2, ?, ?, ?, ?, ?, ?, 2, ?, 
                    2, 3, ?, ?, 3, ?, ?),
                   (?, 3, ?, ?, ?, ?, ?, ?, 3, ?, 
                    NULL, NULL, NULL, NULL, 2, ?, ?),
                   (?, 4, ?, ?, ?, ?, ?, ?, NULL, ?, 
                    NULL, NULL, NULL, NULL, 3, ?, ?),
                   (?, 5, ?, ?, ?, ?, ?, ?, 5, ?, 
                    3, 2, ?, ?, 2, ?, ?)""",
                [
                    'SN202401001', '张三', '13900000001', '北京市海淀区中关村1号', 
                    (now - timedelta(days=200)).date(), (now + timedelta(days=365*3-200)).date(),
                    '处理中', '空调开机没反应，按遥控器也没动静',
                    now - timedelta(days=3), now - timedelta(days=3) + timedelta(hours=24),
                    now - timedelta(days=10), now - timedelta(days=3),
                    
                    'SN202401002', '李四', '13900000002', '上海市浦东新区张江高科技园区',
                    (now - timedelta(days=150)).date(), (now + timedelta(days=365*2-150)).date(),
                    '待用户确认', '冰箱制冷效果不好，冷冻室温度不够低',
                    now - timedelta(days=5), now - timedelta(days=5) + timedelta(hours=48),
                    now - timedelta(days=8), now - timedelta(days=2),
                    
                    'SN202401003', '王五', '13900000003', '广州市天河区体育西路',
                    (now - timedelta(days=100)).date(), (now + timedelta(days=365*2-100)).date(),
                    '待分派', '洗衣机脱水的时候噪音特别大，还有震动',
                    now - timedelta(days=5), now - timedelta(days=5),
                    
                    'SN202401004', '赵六', '13900000004', '深圳市南山区科技园',
                    (now - timedelta(days=50)).date(), (now + timedelta(days=365-50)).date(),
                    '待登记', '客户说电磁炉有时加热不均匀',
                    now - timedelta(days=3), now - timedelta(days=3),
                    
                    'SN202401005', '钱七', '13900000005', '成都市武侯区人民南路',
                    (now - timedelta(days=300)).date(), (now + timedelta(days=365-300)).date(),
                    '已完成', '电饭煲显示屏闪烁，按键有时失灵',
                    now - timedelta(days=10), now - timedelta(days=10) + timedelta(hours=12),
                    now - timedelta(days=12), now - timedelta(days=8)
                ]
            )
            print("已创建示例保修卡数据")
        
        results_count = conn.execute("SELECT COUNT(*) FROM service_results").fetchone()[0]
        if results_count == 0:
            conn.execute(
                """INSERT INTO service_results 
                   (warranty_card_id, detection_result, handling_action, parts_consumed, completion_note, 
                    service_provider_id, operator_id, completed_at, user_confirmed, user_confirm_at)
                   VALUES 
                   (2, ?, ?, ?, ?, 2, 5, ?, true, ?),
                   (5, ?, ?, ?, ?, 3, 6, ?, true, ?)""",
                [
                    '检测发现制冷剂泄漏，导致制冷不足', '找到泄漏点并补焊，重新加注制冷剂R600a', 
                    '制冷剂R600a 100g', '维修完成，测试制冷正常，已向用户说明使用注意事项',
                    datetime.now() - timedelta(days=2), datetime.now() - timedelta(days=1),
                    
                    '检测发现控制面板排线接触不良，显示驱动芯片有虚焊', '重新焊接排线和驱动芯片，清洁控制面板', 
                    '无', '维修后测试所有功能正常，显示清晰按键灵敏',
                    datetime.now() - timedelta(days=8), datetime.now() - timedelta(days=7)
                ]
            )
            print("已创建示例服务结果数据")
        
        followups_count = conn.execute("SELECT COUNT(*) FROM follow_up_records").fetchone()[0]
        if followups_count == 0:
            conn.execute(
                """INSERT INTO follow_up_records 
                   (warranty_card_id, action_type, content, operator_id, operator_role, created_at)
                   VALUES 
                   (1, '创建保修卡', '客户来电报修空调无法开机，创建保修卡', 2, 'customer_service', ?),
                   (1, '分派服务网点', '分派给北京服务中心，要求24小时内处理', 2, 'customer_service', ?),
                   (2, '创建保修卡', '客户反馈冰箱制冷效果差', 3, 'customer_service', ?),
                   (2, '分派服务网点', '分派给上海服务中心处理', 3, 'customer_service', ?),
                   (2, '提交服务结果', '检测发现制冷剂泄漏，已补焊并加注制冷剂', 5, 'service_provider', ?),
                   (2, '用户确认', '用户确认维修完成，制冷效果恢复正常', 3, 'customer_service', ?),
                   (3, '创建保修卡', '客户反馈洗衣机脱水噪音大', 2, 'customer_service', ?),
                   (4, '创建保修卡', '客户反馈电磁炉加热不均匀，待进一步确认', 3, 'customer_service', ?),
                   (5, '创建保修卡', '客户反馈电饭煲显示异常', 2, 'customer_service', ?),
                   (5, '分派服务网点', '分派给成都服务中心处理', 2, 'customer_service', ?),
                   (5, '提交服务结果', '重新焊接控制面板，功能恢复正常', 6, 'service_provider', ?),
                   (5, '用户确认', '用户确认维修完成，使用正常', 2, 'customer_service', ?)""",
                [
                    datetime.now() - timedelta(days=10),
                    datetime.now() - timedelta(days=3),
                    datetime.now() - timedelta(days=8),
                    datetime.now() - timedelta(days=5),
                    datetime.now() - timedelta(days=2),
                    datetime.now() - timedelta(days=1),
                    datetime.now() - timedelta(days=5),
                    datetime.now() - timedelta(days=3),
                    datetime.now() - timedelta(days=12),
                    datetime.now() - timedelta(days=10),
                    datetime.now() - timedelta(days=8),
                    datetime.now() - timedelta(days=7)
                ]
            )
            print("已创建示例跟进记录数据")
        
        conn.commit()


@app.on_event("startup")
def startup_event():
    init_db()
    seed_data()


@app.get("/")
def root():
    return {"message": "电子保修卡与售后跟进平台 API", "version": "1.0.0"}


@app.get("/health")
def health_check():
    return {"status": "ok"}


app.include_router(auth.router, prefix=f"{settings.API_V1_STR}/auth", tags=["认证"])
app.include_router(admin.router, prefix=f"{settings.API_V1_STR}/admin", tags=["管理员功能"])
app.include_router(customer_service.router, prefix=f"{settings.API_V1_STR}/cs", tags=["客服功能"])
app.include_router(service_provider.router, prefix=f"{settings.API_V1_STR}/provider", tags=["服务商功能"])
app.include_router(statistics.router, prefix=f"{settings.API_V1_STR}/stats", tags=["统计分析"])


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8160)
