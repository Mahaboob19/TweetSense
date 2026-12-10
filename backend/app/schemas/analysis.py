"""Pydantic schemas for sentiment analysis requests and responses."""

from pydantic import BaseModel, Field, model_validator


class SingleAnalysisRequest(BaseModel):
    content: str = Field(min_length=1, max_length=25000)
    title: str | None = Field(default=None, max_length=120)
    source: str = Field(default="Manual Submission", max_length=60)
    include_in_brand_analytics: bool = False
    brand_name: str | None = Field(default=None, max_length=100)

    @model_validator(mode="after")
    def validate_non_blank(self):
        if not self.content.strip():
            raise ValueError("Content cannot be empty.")
        self.content = self.content.strip()
        return self


class LongAnalysisRequest(BaseModel):
    content: str = Field(min_length=1, max_length=25000)
    title: str | None = Field(default=None, max_length=120)
    source: str = Field(default="Manual Submission", max_length=60)
    include_in_brand_analytics: bool = False
    brand_name: str | None = Field(default=None, max_length=100)

    @model_validator(mode="after")
    def validate_non_blank(self):
        if not self.content.strip():
            raise ValueError("Content cannot be empty.")
        self.content = self.content.strip()
        return self


class MultipleAnalysisRequest(BaseModel):
    content: str | None = Field(default=None, max_length=25000)
    comments: list[str] | None = None
    title: str | None = Field(default=None, max_length=120)
    source: str = Field(default="Manual Submission", max_length=60)
    include_in_brand_analytics: bool = False
    brand_name: str | None = Field(default=None, max_length=100)

    @model_validator(mode="after")
    def validate_input(self):
        has_content = bool(self.content and self.content.strip())
        has_comments = bool(self.comments and any(c.strip() for c in self.comments))
        if not has_content and not has_comments:
            raise ValueError("Provide comments text or a non-empty comments list.")
        return self
