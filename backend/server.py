from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Loan Application Models
class LoanApplication(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    # Personal Information
    first_name: str
    last_name: str
    email: str
    phone: str
    date_of_birth: str
    ssn: str
    # Employment Information
    employment_status: str
    employer_name: str
    job_title: str
    employment_length: str
    annual_income: float
    # Financial Information
    monthly_income: float
    monthly_expenses: float
    existing_debt: float
    rent_or_mortgage: float
    # Loan Details
    loan_amount: float
    loan_purpose: str
    # Bank Account for Funding
    bank_name: str
    account_number: str
    routing_number: str
    # Application Status
    status: str = "submitted"  # submitted, processing, approved, denied, funded
    created_at: datetime = Field(default_factory=datetime.utcnow)
    # Underwriting Results
    credit_score: Optional[int] = None
    debt_to_income_ratio: Optional[float] = None
    approval_decision: Optional[str] = None
    approved_amount: Optional[float] = None
    interest_rate: Optional[float] = None
    loan_term_months: Optional[int] = None

class LoanApplicationCreate(BaseModel):
    # Personal Information
    first_name: str
    last_name: str
    email: str
    phone: str
    date_of_birth: str
    ssn: str
    # Employment Information
    employment_status: str
    employer_name: str
    job_title: str
    employment_length: str
    annual_income: float
    # Financial Information
    monthly_income: float
    monthly_expenses: float
    existing_debt: float
    rent_or_mortgage: float
    # Loan Details
    loan_amount: float
    loan_purpose: str
    # Bank Account for Funding
    bank_name: str
    account_number: str
    routing_number: str

class CreditBureauResponse(BaseModel):
    credit_score: int
    credit_history_length: int
    payment_history: str
    credit_utilization: float
    recent_inquiries: int

class UnderwritingResult(BaseModel):
    application_id: str
    credit_score: int
    debt_to_income_ratio: float
    approval_decision: str
    approved_amount: Optional[float] = None
    interest_rate: Optional[float] = None
    loan_term_months: Optional[int] = None
    denial_reason: Optional[str] = None

# Mock Credit Bureau Service
def mock_experian_credit_check(ssn: str, first_name: str, last_name: str) -> CreditBureauResponse:
    """Mock Experian API call - generates realistic credit data"""
    # Generate consistent but varied credit scores based on name/ssn
    seed = hash(f"{ssn}{first_name}{last_name}") % 1000
    random.seed(seed)
    
    # Generate credit score (300-850 range)
    base_score = random.randint(580, 820)
    credit_score = min(850, max(300, base_score))
    
    # Generate other credit factors
    credit_history_length = random.randint(1, 25)
    payment_history = random.choice(["Excellent", "Good", "Fair", "Poor"])
    credit_utilization = round(random.uniform(0.1, 0.9), 2)
    recent_inquiries = random.randint(0, 8)
    
    return CreditBureauResponse(
        credit_score=credit_score,
        credit_history_length=credit_history_length,
        payment_history=payment_history,
        credit_utilization=credit_utilization,
        recent_inquiries=recent_inquiries
    )

# Underwriting Engine
def perform_underwriting(application: LoanApplication, credit_data: CreditBureauResponse) -> UnderwritingResult:
    """Perform loan underwriting based on application and credit data"""
    
    # Calculate Debt-to-Income Ratio
    total_monthly_debt = application.existing_debt + application.rent_or_mortgage
    dti_ratio = total_monthly_debt / application.monthly_income if application.monthly_income > 0 else 1.0
    
    # Approval Logic (DTI < 0.5 as requested)
    approval_decision = "approved" if dti_ratio < 0.5 and credit_data.credit_score >= 600 else "denied"
    
    approved_amount = None
    interest_rate = None
    loan_term_months = None
    denial_reason = None
    
    if approval_decision == "approved":
        # Calculate approved amount (can be less than requested based on risk)
        if credit_data.credit_score >= 750:
            approved_amount = application.loan_amount
            interest_rate = 8.99
        elif credit_data.credit_score >= 700:
            approved_amount = min(application.loan_amount, application.annual_income * 0.3)
            interest_rate = 12.99
        else:
            approved_amount = min(application.loan_amount, application.annual_income * 0.2)
            interest_rate = 16.99
            
        loan_term_months = 60  # 5 years default
    else:
        if dti_ratio >= 0.5:
            denial_reason = "Debt-to-income ratio too high"
        elif credit_data.credit_score < 600:
            denial_reason = "Credit score below minimum requirement"
    
    return UnderwritingResult(
        application_id=application.id,
        credit_score=credit_data.credit_score,
        debt_to_income_ratio=round(dti_ratio, 3),
        approval_decision=approval_decision,
        approved_amount=approved_amount,
        interest_rate=interest_rate,
        loan_term_months=loan_term_months,
        denial_reason=denial_reason
    )

# Mock Funding Service
async def mock_funding_process(application_id: str, amount: float, bank_account: str) -> dict:
    """Mock ACH transfer to borrower's bank account"""
    # Simulate funding delay
    funding_date = datetime.utcnow() + timedelta(days=1)
    
    return {
        "transaction_id": str(uuid.uuid4()),
        "amount": amount,
        "bank_account": bank_account[-4:],  # Only show last 4 digits
        "estimated_arrival": funding_date.isoformat(),
        "status": "initiated"
    }

# API Routes
@api_router.get("/")
async def root():
    return {"message": "Loan Processing API"}

@api_router.post("/loan-application", response_model=LoanApplication)
async def submit_loan_application(application_data: LoanApplicationCreate):
    """Submit a new loan application"""
    try:
        application = LoanApplication(**application_data.dict())
        
        # Save to database
        await db.loan_applications.insert_one(application.dict())
        
        return application
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/process-application/{application_id}")
async def process_loan_application(application_id: str):
    """Process loan application through underwriting"""
    try:
        # Get application from database
        app_data = await db.loan_applications.find_one({"id": application_id})
        if not app_data:
            raise HTTPException(status_code=404, detail="Application not found")
        
        application = LoanApplication(**app_data)
        
        # Update status to processing
        await db.loan_applications.update_one(
            {"id": application_id},
            {"$set": {"status": "processing"}}
        )
        
        # Mock credit bureau check
        credit_data = mock_experian_credit_check(
            application.ssn, 
            application.first_name, 
            application.last_name
        )
        
        # Perform underwriting
        underwriting_result = perform_underwriting(application, credit_data)
        
        # Update application with underwriting results
        update_data = {
            "status": underwriting_result.approval_decision,
            "credit_score": underwriting_result.credit_score,
            "debt_to_income_ratio": underwriting_result.debt_to_income_ratio,
            "approval_decision": underwriting_result.approval_decision,
        }
        
        if underwriting_result.approval_decision == "approved":
            update_data.update({
                "approved_amount": underwriting_result.approved_amount,
                "interest_rate": underwriting_result.interest_rate,
                "loan_term_months": underwriting_result.loan_term_months
            })
        
        await db.loan_applications.update_one(
            {"id": application_id},
            {"$set": update_data}
        )
        
        return underwriting_result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/fund-loan/{application_id}")
async def fund_approved_loan(application_id: str):
    """Process funding for approved loan"""
    try:
        # Get application from database
        app_data = await db.loan_applications.find_one({"id": application_id})
        if not app_data:
            raise HTTPException(status_code=404, detail="Application not found")
        
        application = LoanApplication(**app_data)
        
        if application.approval_decision != "approved":
            raise HTTPException(status_code=400, detail="Loan not approved for funding")
        
        # Mock funding process
        funding_result = await mock_funding_process(
            application_id,
            application.approved_amount,
            application.account_number
        )
        
        # Update application status to funded
        await db.loan_applications.update_one(
            {"id": application_id},
            {"$set": {"status": "funded"}}
        )
        
        return funding_result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/loan-application/{application_id}", response_model=LoanApplication)
async def get_loan_application(application_id: str):
    """Get loan application details"""
    app_data = await db.loan_applications.find_one({"id": application_id})
    if not app_data:
        raise HTTPException(status_code=404, detail="Application not found")
    
    return LoanApplication(**app_data)

@api_router.get("/loan-applications", response_model=List[LoanApplication])
async def get_all_loan_applications():
    """Get all loan applications"""
    applications = await db.loan_applications.find().to_list(1000)
    return [LoanApplication(**app) for app in applications]

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
