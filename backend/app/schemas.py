"""Pydantic schemas and input validation for member & admin authentication."""

from __future__ import annotations

import re
from typing import Literal
from pydantic import BaseModel, EmailStr, Field, field_validator

DepartmentType = str
YearType = Literal["1st Year", "2nd Year", "3rd Year", "4th Year"]
TrackType = Literal[
    "Web & Cloud",
    "AI & Machine Learning",
    "Design & Content",
    "Open Source",
    "Mobile & App Dev",
]
MemberStatusType = Literal["active", "pending", "inactive"]
RoleType = Literal["member", "admin"]


class MemberRegisterRequest(BaseModel):
    """Payload submitted when a student registers to join GDGC MSIT."""

    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    phone: str = Field(..., min_length=10, max_length=20)
    student_id: str = Field(..., min_length=3, max_length=40)
    department: DepartmentType = Field(..., min_length=2, max_length=60)
    year: YearType
    track: TrackType
    profile_url: str = Field(default="", max_length=250)
    motivation: str = Field(default="", max_length=500)

    @field_validator("full_name", "student_id", "department", "motivation", mode="before")
    @classmethod
    def strip_text(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        cleaned = value.strip()
        digits = re.sub(r"[\s+\-()]", "", cleaned)
        if not digits.isdigit() or not (10 <= len(digits) <= 15):
            raise ValueError("Phone number must contain 10 to 15 digits.")
        return cleaned

    @field_validator("profile_url", mode="before")
    @classmethod
    def validate_profile_url(cls, value: object) -> str:
        if value is None:
            return ""
        if not isinstance(value, str):
            raise ValueError("Profile URL must be a string.")
        cleaned = value.strip()
        if cleaned and not (cleaned.startswith("https://") or cleaned.startswith("http://")):
            raise ValueError("Profile URL must start with http:// or https://.")
        return cleaned


class LoginRequest(BaseModel):
    """Credentials for member or admin sign-in."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return value.strip().lower() if isinstance(value, str) else value


class MemberProfile(BaseModel):
    """Safe member record returned to the member or authorized admins."""

    uid: str
    full_name: str
    email: EmailStr
    phone: str
    student_id: str
    department: str
    year: YearType
    track: TrackType
    profile_url: str = ""
    motivation: str = ""
    role: Literal["member"] = "member"
    status: MemberStatusType = "active"
    created_at: str


class AdminProfile(BaseModel):
    """Authenticated administrator identity."""

    uid: str
    email: EmailStr
    full_name: str = "Chapter Admin"
    role: Literal["admin"] = "admin"


class AuthResponse(BaseModel):
    """Token and user identity returned after successful authentication."""

    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int = 3600
    role: RoleType
    backend_mode: str
    user: MemberProfile | AdminProfile


class AdminMemberStats(BaseModel):
    """Aggregated counts for the admin dashboard."""

    total: int
    by_track: dict[str, int]
    by_year: dict[str, int]
    by_department: dict[str, int]
    by_status: dict[str, int]


class AdminMemberListResponse(BaseModel):
    """Full list of registered members and summary stats for admins."""

    total: int
    members: list[MemberProfile]
    stats: AdminMemberStats
    backend_mode: str


class MemberStatusUpdateRequest(BaseModel):
    """Admin request to update a member's status."""

    status: MemberStatusType


class HealthResponse(BaseModel):
    """Service health and active storage backend metadata."""

    status: Literal["ok"] = "ok"
    backend_mode: str
    firebase_configured: bool
