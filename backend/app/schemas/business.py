"""Pydantic schemas for Business Account monitoring, competitors, X-Ray, and reports."""

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class BrandImportRequest(BaseModel):
    brand: str = Field(min_length=1, max_length=100)
    record_type: Literal["tweet", "comment", "review"] = "tweet"
    content: str = Field(min_length=1, max_length=25000)
    author: str | None = Field(default=None, max_length=60)

    @model_validator(mode="after")
    def clean_fields(self):
        self.brand = self.brand.strip()
        self.content = self.content.strip()
        if not self.brand:
            raise ValueError("Brand name is required.")
        if not self.content:
            raise ValueError("Content cannot be empty.")
        if self.author is not None:
            self.author = self.author.strip() or None
        return self


class CompetitorImportRequest(BaseModel):
    brand_name: str = Field(min_length=1, max_length=100)
    content: str = Field(min_length=1, max_length=25000)
    record_type: Literal["tweet", "comment", "review"] = "tweet"

    @model_validator(mode="after")
    def clean_fields(self):
        self.brand_name = self.brand_name.strip()
        self.content = self.content.strip()
        if not self.brand_name:
            raise ValueError("Competitor brand name is required.")
        if not self.content:
            raise ValueError("Competitor content cannot be empty.")
        return self


class OpinionXRayAnalyzeRequest(BaseModel):
    content: str = Field(min_length=1, max_length=25000)
    brand_name: str | None = Field(default=None, max_length=100)
    include_in_brand_analytics: bool = False

    @model_validator(mode="after")
    def clean_fields(self):
        self.content = self.content.strip()
        if not self.content:
            raise ValueError("Content cannot be empty.")
        if self.brand_name is not None:
            self.brand_name = self.brand_name.strip() or None
        return self


class ReportActionRequest(BaseModel):
    brand: str | None = Field(default=None, max_length=100)
    period: Literal["7d", "30d", "90d", "all"] = "7d"
