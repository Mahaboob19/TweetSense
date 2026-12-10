from typing import Annotated, Literal, Union

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    StringConstraints,
    model_validator,
)


Password = Annotated[
    str,
    StringConstraints(min_length=8, max_length=128),
]


class PersonalRegisterSchema(BaseModel):
    account_type: Literal["personal"]
    full_name: str = Field(min_length=2, max_length=100)
    username: str = Field(
        min_length=3,
        max_length=30,
        pattern=r"^[a-zA-Z0-9_]+$",
    )
    email: EmailStr
    password: Password
    confirm_password: str

    @model_validator(mode="after")
    def check_passwords(self):
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class BusinessRegisterSchema(BaseModel):
    account_type: Literal["business"]
    company_name: str = Field(min_length=2, max_length=150)
    industry: str = Field(min_length=2, max_length=100)
    contact_number: str | None = None
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: Password
    confirm_password: str

    @model_validator(mode="after")
    def check_passwords(self):
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


RegisterSchema = Annotated[
    Union[PersonalRegisterSchema, BusinessRegisterSchema],
    Field(discriminator="account_type"),
]

class LoginSchema(BaseModel):
    account_type: Literal["personal", "business"]
    identifier: str | None = None
    email: EmailStr | None = None
    password: str = Field(min_length=1, max_length=128)

    @model_validator(mode="after")
    def validate_login_fields(self):
        if self.account_type == "personal":
            if not self.identifier or not self.identifier.strip():
                raise ValueError(
                    "Email or username is required."
                )

        if self.account_type == "business":
            if not self.email:
                raise ValueError("Business email is required.")

        return self


class ForgotPasswordSchema(BaseModel):
    account_type: Literal["personal", "business"] = "personal"
    email: EmailStr


class ResetPasswordSchema(BaseModel):
    token: str = Field(min_length=16, max_length=256)
    new_password: Password
    confirm_password: str

    @model_validator(mode="after")
    def check_passwords(self):
        if self.new_password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self
