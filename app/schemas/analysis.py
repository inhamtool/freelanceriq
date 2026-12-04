"""
Pydantic schemas for RAG AI Gig Analysis responses.
"""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class RecommendationDetail(BaseModel):
    """Detailed recommendation item."""
    area: str = Field(..., description="Area of improvement (e.g., SEO, Title, Pricing)")
    impact: str = Field(..., description="Estimated impact level (High, Medium, Low)")
    details: str = Field(..., description="Specific recommendation breakdown")


class GigAnalysisResponse(BaseModel):
    """Structured response payload returned by the LLM RAG Pipeline."""
    overall_score: float = Field(..., ge=0, le=100, description="Overall score from 0 to 100")
    grade: Optional[str] = Field("B", description="Letter grade (A, B, C, D)")
    grade_label: Optional[str] = Field("Good gig with strong potential", description="Human readable grade summary")
    title_analysis: Optional[Dict[str, Any]] = Field(default_factory=dict)
    seo_analysis: Optional[Dict[str, Any]] = Field(default_factory=dict)
    pricing_analysis: Optional[Dict[str, Any]] = Field(default_factory=dict)
    packages_analysis: Optional[Dict[str, Any]] = Field(default_factory=dict)
    faq_analysis: Optional[Dict[str, Any]] = Field(default_factory=dict)
    description_analysis: Optional[Dict[str, Any]] = Field(default_factory=dict)
    seller_analysis: Optional[Dict[str, Any]] = Field(default_factory=dict)
    competitor_insights: Optional[Dict[str, Any]] = Field(default_factory=dict)
    recommendations: Optional[List[RecommendationDetail]] = Field(default_factory=list)
    strengths: List[str] = Field(default_factory=list)
    improvements: List[str] = Field(default_factory=list)
    insights: List[str] = Field(default_factory=list)
    action_plan: List[str] = Field(default_factory=list)
    priority_tasks: List[str] = Field(default_factory=list)


class AnalysisWrapperResponse(BaseModel):
    """API envelope containing scraped raw gig details and RAG analysis."""
    success: bool = True
    type: str = Field("gig", description="Type of entity ('gig' or 'profile')")
    data: Dict[str, Any] = Field(..., description="Scraped gig or profile raw details")
    analysis: Dict[str, Any] = Field(..., description="Structured RAG LLM recommendations")
