"""FastAPI endpoints for preliminary engineering-tool examples."""

from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.calculations.beam_udl import calculate_simply_supported_udl


app = FastAPI(
    title="Engineering Tools API",
    description="Educational calculation examples; not for design sign-off.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class BeamUDLRequest(BaseModel):
    span_m: float = Field(
        gt=0,
        le=200,
        allow_inf_nan=False,
        description="Simply supported span L in metres (0 < L <= 200).",
    )
    udl_kn_per_m: float = Field(
        ge=0,
        le=10000,
        allow_inf_nan=False,
        description="Full-span uniformly distributed load w in kN/m (0 <= w <= 10000).",
    )
    elastic_modulus_gpa: float = Field(
        ge=0.1,
        le=1000,
        allow_inf_nan=False,
        description="Elastic modulus E in GPa (0.1 <= E <= 1000).",
    )
    second_moment_mm4: float = Field(
        ge=1000,
        le=1e15,
        allow_inf_nan=False,
        description="Second moment of area I in mm^4 (1000 <= I <= 1e15).",
    )


class BeamUDLResponse(BaseModel):
    reaction_each_support_kn: float
    maximum_shear_kn: float
    maximum_moment_knm: float
    midspan_deflection_mm: float
    span_deflection_ratio: Optional[float]


@app.get("/health")
def health() -> dict[str, str]:
    """Allow the local frontend or developer to confirm the API is running."""
    return {"status": "ok"}


@app.post("/api/calculate/beam-udl", response_model=BeamUDLResponse)
def calculate_beam_udl(inputs: BeamUDLRequest) -> BeamUDLResponse:
    """Calculate elastic response for a simply supported beam with full-span UDL."""
    try:
        results = calculate_simply_supported_udl(
            span_m=inputs.span_m,
            udl_kn_per_m=inputs.udl_kn_per_m,
            elastic_modulus_gpa=inputs.elastic_modulus_gpa,
            second_moment_mm4=inputs.second_moment_mm4,
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

    return BeamUDLResponse(**results)
