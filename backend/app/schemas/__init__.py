from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime, date


class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict


class TokenData(BaseModel):
    username: Optional[str] = None


class UserLogin(BaseModel):
    username: str
    password: str


class UserBase(BaseModel):
    username: str
    full_name: str
    role: str


class UserCreate(UserBase):
    password: str


class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ProductModelBase(BaseModel):
    model_code: str
    model_name: str
    category: Optional[str] = None
    warranty_months: int = 12
    description: Optional[str] = None


class ProductModelCreate(ProductModelBase):
    pass


class ProductModelUpdate(ProductModelBase):
    pass


class ProductModelResponse(ProductModelBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class WarrantyRuleBase(BaseModel):
    rule_name: str
    product_model_id: Optional[int] = None
    warranty_months: int
    conditions: Optional[str] = None
    is_active: bool = True


class WarrantyRuleCreate(WarrantyRuleBase):
    pass


class WarrantyRuleUpdate(WarrantyRuleBase):
    pass


class WarrantyRuleResponse(WarrantyRuleBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ServiceProviderBase(BaseModel):
    provider_name: str
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    region: Optional[str] = None
    is_active: bool = True


class ServiceProviderCreate(ServiceProviderBase):
    pass


class ServiceProviderUpdate(ServiceProviderBase):
    pass


class ServiceProviderResponse(ServiceProviderBase):
    id: int
    rating: Optional[float] = 5.0
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class IssueTypeBase(BaseModel):
    issue_name: str
    issue_code: str
    handling_hours: int = 24
    description: Optional[str] = None


class IssueTypeCreate(IssueTypeBase):
    pass


class IssueTypeUpdate(IssueTypeBase):
    pass


class IssueTypeResponse(IssueTypeBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class WarrantyCardBase(BaseModel):
    serial_number: str
    product_model_id: int
    user_name: str
    user_phone: str
    user_address: Optional[str] = None
    purchase_date: Optional[date] = None
    warranty_expiry: Optional[date] = None
    issue_type_id: Optional[int] = None
    issue_description: Optional[str] = None


class WarrantyCardCreate(WarrantyCardBase):
    pass


class WarrantyCardUpdate(BaseModel):
    status: Optional[str] = None
    service_provider_id: Optional[int] = None
    issue_type_id: Optional[int] = None
    issue_description: Optional[str] = None
    user_name: Optional[str] = None
    user_phone: Optional[str] = None
    user_address: Optional[str] = None


class WarrantyCardResponse(BaseModel):
    id: int
    serial_number: str
    product_model_id: int
    product_model_name: Optional[str] = None
    product_model_code: Optional[str] = None
    user_name: str
    user_phone: str
    user_address: Optional[str] = None
    purchase_date: Optional[date] = None
    warranty_expiry: Optional[date] = None
    status: str
    issue_type_id: Optional[int] = None
    issue_type_name: Optional[str] = None
    issue_description: Optional[str] = None
    service_provider_id: Optional[int] = None
    service_provider_name: Optional[str] = None
    assigned_by: Optional[int] = None
    assigned_at: Optional[datetime] = None
    due_at: Optional[datetime] = None
    is_overdue: Optional[bool] = False
    created_by: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AssignProvider(BaseModel):
    service_provider_id: int


class FollowUpRecordBase(BaseModel):
    warranty_card_id: int
    action_type: str
    content: str


class FollowUpRecordCreate(FollowUpRecordBase):
    pass


class FollowUpRecordResponse(BaseModel):
    id: int
    warranty_card_id: int
    action_type: str
    content: str
    operator_id: Optional[int] = None
    operator_name: Optional[str] = None
    operator_role: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ServiceResultBase(BaseModel):
    warranty_card_id: int
    detection_result: str
    handling_action: str
    parts_consumed: Optional[str] = None
    completion_note: Optional[str] = None


class ServiceResultCreate(ServiceResultBase):
    pass


class ServiceResultResponse(BaseModel):
    id: int
    warranty_card_id: int
    detection_result: Optional[str] = None
    handling_action: Optional[str] = None
    parts_consumed: Optional[str] = None
    completion_note: Optional[str] = None
    service_provider_id: Optional[int] = None
    service_provider_name: Optional[str] = None
    operator_id: Optional[int] = None
    completed_at: Optional[datetime] = None
    user_confirmed: bool = False
    user_confirm_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserConfirm(BaseModel):
    confirmed: bool


class OperationLogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    user_name: Optional[str] = None
    action: str
    target_type: Optional[str] = None
    target_id: Optional[int] = None
    detail: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
