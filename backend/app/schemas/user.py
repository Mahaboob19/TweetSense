"""Pydantic schemas for user profile, password, and preferences updates."""

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ProfileUpdateSchema(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    company_name: str | None = Field(default=None, min_length=2, max_length=150)
    industry: str | None = Field(default=None, min_length=2, max_length=100)
    contact_number: str | None = Field(default=None, max_length=25)

    @model_validator(mode="after")
    def clean_fields(self):
        self.full_name = self.full_name.strip()
        if len(self.full_name) < 2:
            raise ValueError("Full name must contain at least 2 characters.")
        if self.company_name is not None:
            self.company_name = self.company_name.strip()
        if self.industry is not None:
            self.industry = self.industry.strip()
        if self.contact_number is not None:
            self.contact_number = self.contact_number.strip() or None
        return self


class PasswordChangeSchema(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)
    confirm_password: str = Field(min_length=8, max_length=128)

    @model_validator(mode="after")
    def validate_passwords(self):
        if self.new_password != self.confirm_password:
            raise ValueError("New passwords do not match.")
        if self.current_password == self.new_password:
            raise ValueError("New password must be different from the current password.")
        return self


class NotificationPreferencesSchema(BaseModel):
    brandMentions: bool = True
    negativeSpike: bool = True
    trendingTopics: bool = True
    reputationWarnings: bool = True
    aiInsights: bool = True


class PreferencesUpdateSchema(BaseModel):
    language: Literal["en", "te", "hi", "kn"] = "en"
    theme: Literal["light", "dark"] = "light"
    negativeThreshold: int = Field(default=15, ge=1, le=100)
    notifications: NotificationPreferencesSchema = Field(
        default_factory=NotificationPreferencesSchema
    )
