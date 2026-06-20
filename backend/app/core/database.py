import duckdb
import os
from contextlib import contextmanager
from .config import settings


def init_db():
    os.makedirs(os.path.dirname(settings.DUCKDB_PATH), exist_ok=True)
    conn = duckdb.connect(settings.DUCKDB_PATH)
    
    conn.execute("CREATE SEQUENCE IF NOT EXISTS seq_users START 1")
    conn.execute("CREATE SEQUENCE IF NOT EXISTS seq_product_models START 1")
    conn.execute("CREATE SEQUENCE IF NOT EXISTS seq_warranty_rules START 1")
    conn.execute("CREATE SEQUENCE IF NOT EXISTS seq_service_providers START 1")
    conn.execute("CREATE SEQUENCE IF NOT EXISTS seq_issue_types START 1")
    conn.execute("CREATE SEQUENCE IF NOT EXISTS seq_warranty_cards START 1")
    conn.execute("CREATE SEQUENCE IF NOT EXISTS seq_follow_up_records START 1")
    conn.execute("CREATE SEQUENCE IF NOT EXISTS seq_service_results START 1")
    conn.execute("CREATE SEQUENCE IF NOT EXISTS seq_operation_logs START 1")
    
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY DEFAULT nextval('seq_users'),
            username VARCHAR UNIQUE NOT NULL,
            hashed_password VARCHAR NOT NULL,
            full_name VARCHAR NOT NULL,
            role VARCHAR NOT NULL,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.execute("""
        CREATE TABLE IF NOT EXISTS product_models (
            id INTEGER PRIMARY KEY DEFAULT nextval('seq_product_models'),
            model_code VARCHAR UNIQUE NOT NULL,
            model_name VARCHAR NOT NULL,
            category VARCHAR,
            warranty_months INTEGER DEFAULT 12,
            description TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.execute("""
        CREATE TABLE IF NOT EXISTS warranty_rules (
            id INTEGER PRIMARY KEY DEFAULT nextval('seq_warranty_rules'),
            rule_name VARCHAR NOT NULL,
            product_model_id INTEGER REFERENCES product_models(id),
            warranty_months INTEGER NOT NULL,
            conditions TEXT,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.execute("""
        CREATE TABLE IF NOT EXISTS service_providers (
            id INTEGER PRIMARY KEY DEFAULT nextval('seq_service_providers'),
            provider_name VARCHAR NOT NULL,
            contact_person VARCHAR,
            phone VARCHAR,
            address VARCHAR,
            region VARCHAR,
            rating DECIMAL(3,2) DEFAULT 5.0,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.execute("""
        CREATE TABLE IF NOT EXISTS issue_types (
            id INTEGER PRIMARY KEY DEFAULT nextval('seq_issue_types'),
            issue_name VARCHAR NOT NULL,
            issue_code VARCHAR UNIQUE NOT NULL,
            handling_hours INTEGER DEFAULT 24,
            description TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.execute("""
        CREATE TABLE IF NOT EXISTS warranty_cards (
            id INTEGER PRIMARY KEY DEFAULT nextval('seq_warranty_cards'),
            serial_number VARCHAR NOT NULL,
            product_model_id INTEGER REFERENCES product_models(id),
            user_name VARCHAR NOT NULL,
            user_phone VARCHAR NOT NULL,
            user_address VARCHAR,
            purchase_date DATE,
            warranty_expiry DATE,
            status VARCHAR DEFAULT '待登记',
            issue_type_id INTEGER REFERENCES issue_types(id),
            issue_description TEXT,
            service_provider_id INTEGER REFERENCES service_providers(id),
            assigned_by INTEGER REFERENCES users(id),
            assigned_at TIMESTAMP,
            due_at TIMESTAMP,
            created_by INTEGER REFERENCES users(id),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.execute("""
        CREATE TABLE IF NOT EXISTS follow_up_records (
            id INTEGER PRIMARY KEY DEFAULT nextval('seq_follow_up_records'),
            warranty_card_id INTEGER REFERENCES warranty_cards(id),
            action_type VARCHAR NOT NULL,
            content TEXT NOT NULL,
            operator_id INTEGER REFERENCES users(id),
            operator_role VARCHAR,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.execute("""
        CREATE TABLE IF NOT EXISTS service_results (
            id INTEGER PRIMARY KEY DEFAULT nextval('seq_service_results'),
            warranty_card_id INTEGER REFERENCES warranty_cards(id),
            detection_result TEXT,
            handling_action TEXT,
            parts_consumed TEXT,
            completion_note TEXT,
            service_provider_id INTEGER REFERENCES service_providers(id),
            operator_id INTEGER REFERENCES users(id),
            completed_at TIMESTAMP,
            user_confirmed BOOLEAN DEFAULT false,
            user_confirm_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.execute("""
        CREATE TABLE IF NOT EXISTS operation_logs (
            id INTEGER PRIMARY KEY DEFAULT nextval('seq_operation_logs'),
            user_id INTEGER REFERENCES users(id),
            user_name VARCHAR,
            action VARCHAR NOT NULL,
            target_type VARCHAR,
            target_id INTEGER,
            detail TEXT,
            ip_address VARCHAR,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    conn.close()


@contextmanager
def get_db():
    conn = duckdb.connect(settings.DUCKDB_PATH)
    try:
        yield conn
    finally:
        conn.close()
