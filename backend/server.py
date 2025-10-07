from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import os
import logging
import bcrypt
import jwt
from datetime import datetime, timedelta, timezone
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
import json
import asyncio
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-this')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Security
security = HTTPBearer()

# Create the main app
app = FastAPI(title="Loan Sanction Assistant API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# User Models
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Token(BaseModel):
    access_token: str
    token_type: str

# Chat Models
class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    role: str  # 'user' or 'assistant'
    content: str
    agent_type: Optional[str] = None  # 'sales', 'verification', 'underwriting', 'pdf_generator'
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LoanApplication(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    status: str = "pending"  # pending, approved, rejected
    workflow_step: str = "sales"  # sales, verification, underwriting, pdf_generation
    application_data: dict = {}
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatRequest(BaseModel):
    message: str
    agent_type: Optional[str] = "sales"

class ChatResponse(BaseModel):
    message: str
    agent_type: str
    workflow_step: str
    application_status: Optional[str] = None

# Helper Functions
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Could not validate credentials")
        
        user = await db.users.find_one({"id": user_id})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Could not validate credentials")

# Initialize LLM Chat
def get_llm_chat(agent_type: str, session_id: str):
    system_messages = {
        "sales": "You are a friendly sales agent for AI-Powered Loan Sanction Assistant. Help users understand loan options and collect basic information like loan amount, purpose, income details. Be conversational and helpful.",
        "verification": "You are a loan verification agent. Your job is to verify user documents and information. Ask for salary slips, KYC documents, and validate the information provided.",
        "underwriting": "You are an underwriting agent. Analyze the loan application, assess risk, and make approval/rejection decisions based on income, credit history, and other factors.",
        "pdf_generator": "You are a document generation agent. Create loan sanction letters, rejection letters, or other necessary documents based on the application status."
    }
    
    return LlmChat(
        api_key=os.environ.get('EMERGENT_LLM_KEY'),
        session_id=session_id,
        system_message=system_messages.get(agent_type, system_messages["sales"])
    ).with_model("openai", "gpt-5")

# Authentication Routes
@api_router.post("/auth/register", response_model=Token)
async def register(user_create: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_create.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    hashed_password = hash_password(user_create.password)
    user_dict = {
        "id": str(uuid.uuid4()),
        "name": user_create.name,
        "email": user_create.email,
        "password": hashed_password,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.users.insert_one(user_dict)
    
    # Create access token
    access_token = create_access_token(data={"sub": user_dict["id"]})
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.post("/auth/login", response_model=Token)
async def login(user_login: UserLogin):
    user = await db.users.find_one({"email": user_login.email})
    if not user or not verify_password(user_login.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user["id"]})
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.get("/auth/me", response_model=User)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user

# Chat Routes
@api_router.post("/chat", response_model=ChatResponse)
async def chat_with_agent(
    chat_request: ChatRequest,
    current_user: User = Depends(get_current_user)
):
    # Get or create loan application
    application = await db.loan_applications.find_one({"user_id": current_user.id, "status": "pending"})
    if not application:
        application_dict = {
            "id": str(uuid.uuid4()),
            "user_id": current_user.id,
            "status": "pending",
            "workflow_step": "sales",
            "application_data": {},
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        await db.loan_applications.insert_one(application_dict)
        application = application_dict
    
    # Save user message
    user_message = {
        "id": str(uuid.uuid4()),
        "user_id": current_user.id,
        "role": "user",
        "content": chat_request.message,
        "agent_type": chat_request.agent_type,
        "timestamp": datetime.now(timezone.utc)
    }
    await db.chat_messages.insert_one(user_message)
    
    # Get LLM response
    llm_chat = get_llm_chat(chat_request.agent_type, f"{current_user.id}_{application['id']}")
    
    # Create user message for LLM
    user_msg = UserMessage(text=chat_request.message)
    
    try:
        # Get AI response
        ai_response = await llm_chat.send_message(user_msg)
        
        # Determine next workflow step based on agent and conversation
        next_step = application["workflow_step"]
        application_status = application["status"]
        
        # Simple workflow logic
        if chat_request.agent_type == "sales" and "approve" in chat_request.message.lower():
            next_step = "verification"
        elif chat_request.agent_type == "verification" and "documents verified" in ai_response.lower():
            next_step = "underwriting"
        elif chat_request.agent_type == "underwriting":
            if "approved" in ai_response.lower():
                application_status = "approved"
                next_step = "pdf_generation"
            elif "rejected" in ai_response.lower():
                application_status = "rejected"
                next_step = "pdf_generation"
        
        # Update application
        await db.loan_applications.update_one(
            {"id": application["id"]},
            {"$set": {
                "workflow_step": next_step,
                "status": application_status,
                "updated_at": datetime.now(timezone.utc)
            }}
        )
        
        # Save assistant message
        assistant_message = {
            "id": str(uuid.uuid4()),
            "user_id": current_user.id,
            "role": "assistant",
            "content": ai_response,
            "agent_type": chat_request.agent_type,
            "timestamp": datetime.now(timezone.utc)
        }
        await db.chat_messages.insert_one(assistant_message)
        
        return ChatResponse(
            message=ai_response,
            agent_type=chat_request.agent_type,
            workflow_step=next_step,
            application_status=application_status
        )
        
    except Exception as e:
        # Fallback response if LLM fails
        fallback_responses = {
            "sales": "Thank you for your interest in our loan services. Could you please tell me more about the loan amount you're looking for and the purpose?",
            "verification": "I'll need to verify your documents. Please upload your salary slip and KYC documents.",
            "underwriting": "I'm analyzing your application. Based on the information provided, I'll make a decision shortly.",
            "pdf_generator": "I'm preparing your loan documents. They will be ready shortly."
        }
        
        fallback_message = fallback_responses.get(chat_request.agent_type, "I'm here to help with your loan application.")
        
        # Save fallback message
        assistant_message = {
            "id": str(uuid.uuid4()),
            "user_id": current_user.id,
            "role": "assistant",
            "content": fallback_message,
            "agent_type": chat_request.agent_type,
            "timestamp": datetime.now(timezone.utc)
        }
        await db.chat_messages.insert_one(assistant_message)
        
        return ChatResponse(
            message=fallback_message,
            agent_type=chat_request.agent_type,
            workflow_step=application["workflow_step"],
            application_status=application["status"]
        )

@api_router.get("/chat/history")
async def get_chat_history(current_user: User = Depends(get_current_user)):
    messages = await db.chat_messages.find(
        {"user_id": current_user.id}
    ).sort("timestamp", 1).to_list(length=100)
    
    return [ChatMessage(**msg) for msg in messages]

@api_router.get("/loan/application")
async def get_loan_application(current_user: User = Depends(get_current_user)):
    application = await db.loan_applications.find_one({"user_id": current_user.id})
    if not application:
        return None
    return LoanApplication(**application)

@api_router.post("/upload/document")
async def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    # Simple file upload (in production, use cloud storage)
    upload_dir = Path("uploads")
    upload_dir.mkdir(exist_ok=True)
    
    file_path = upload_dir / f"{current_user.id}_{file.filename}"
    
    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)
    
    # Save file info to database
    file_record = {
        "id": str(uuid.uuid4()),
        "user_id": current_user.id,
        "filename": file.filename,
        "file_path": str(file_path),
        "uploaded_at": datetime.now(timezone.utc)
    }
    await db.uploaded_files.insert_one(file_record)
    
    return {"message": "File uploaded successfully", "file_id": file_record["id"]}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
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