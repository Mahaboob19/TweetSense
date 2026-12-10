"""Pydantic schemas for the TweetSense AI Assistant."""

from pydantic import BaseModel, Field, model_validator


class AssistantChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: str | None = None
    analysis_id: str | None = None

    @model_validator(mode="after")
    def clean_message(self):
        if not self.message.strip():
            raise ValueError("Message cannot be empty.")
        self.message = self.message.strip()
        return self
