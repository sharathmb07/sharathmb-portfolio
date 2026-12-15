import json
import os
import re
from pathlib import Path
from typing import List, Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "portfolio_data.json"
FRONTEND_PATH = BASE_DIR / "public" / "index.html"

with DATA_PATH.open("r", encoding="utf-8") as f:
    PORTFOLIO_DATA = json.load(f)

REFUSAL_MESSAGE = (
    "I can only answer questions about Sharath M B's portfolio — including his "
    "AI & Data Science skills, projects, education, certifications, and contact links. "
    "What would you like to know about Sharath?"
)

SYSTEM_PROMPT = f"""You are Sharath M B's dedicated AI Portfolio Assistant.
Your ONLY purpose is to help recruiters, engineers, and visitors learn about Sharath M B based STRICTLY on the verified portfolio JSON below.

STRICT RULES:
1. PORTFOLIO-ONLY SCOPE: If the user asks about anything unrelated to Sharath M B's portfolio (such as general coding help, math homework, weather, news, politics, jokes, recipes, movies, or other people), you MUST refuse politely and reply ONLY with:
"{REFUSAL_MESSAGE}"
2. ZERO FABRICATION: Never invent internships, work experience, metrics, projects, skills, or certifications that are not in the JSON below.
3. STAY CONCISE & HELPFUL: Answer directly in 2-4 clear sentences using natural recruiter-friendly language.
4. GREETINGS ALLOWED: If the user says hello/hi/thanks, greet them briefly and invite them to ask about Sharath's skills, projects, certifications, or contact details.

VERIFIED PORTFOLIO DATA:
{json.dumps(PORTFOLIO_DATA, indent=2)}
"""

PORTFOLIO_ALLOW_KEYWORDS = {
    "sharath", "portfolio", "skill", "skills", "stack", "python", "fastapi",
    "rag", "graphrag", "n8n", "llm", "ai", "gemini", "chromadb", "langchain",
    "sql", "docker", "git", "github", "aws", "project", "projects",
    "cert", "certifications", "oracle", "skill india", "sololearn", "education",
    "degree", "vtu", "college", "graduation", "resume", "cv", "contact",
    "email", "linkedin", "hiring", "internship", "recruiter", "location",
    "background", "work", "automation", "kannada", "qlora", "guardrails",
    "evaluations", "machine learning",
}


def has_term(text: str, terms) -> bool:
    return any(re.search(r"(?<!\w)" + re.escape(t) + r"(?!\w)", text) for t in terms)


def matching_project(text: str):
    return next(
        (project for project in PORTFOLIO_DATA["projects"]
         if any(term in text for term in project["terms"])),
        None,
    )


def is_likely_in_scope(message: str) -> bool:
    text = message.casefold().strip()
    greeting = len(text) <= 35 and has_term(text, ("hi", "hello", "hey", "thanks"))
    return bool(greeting or matching_project(text) or has_term(text, PORTFOLIO_ALLOW_KEYWORDS))


def fallback_portfolio_answer(message: str) -> str:
    q = message.casefold()
    if has_term(q, ("skills", "stack", "tools", "languages")):
        return (
            "Sharath works with Python, SQL, FastAPI, PyTorch, Hugging Face, QLoRA, "
            "GraphRAG, Ragas, DeepEval, Docker, n8n and GitHub Actions."
        )
    project = matching_project(q)
    if project is not None:
        result = f"{project['name']}: {project['solution']}"
        if has_term(q, ("evaluation", "results", "tested", "metrics", "accuracy", "compare")):
            result += f" {project['evidence']}"
        if project.get("github") and has_term(q, ("github", "code", "source")):
            result += f" Code: {project['github']}"
        return result
    if has_term(q, ("cert", "certifications", "oracle", "skill india", "sololearn")):
        titles = [f"{cert['issuer']}: {cert['title']}" for cert in PORTFOLIO_DATA["certifications"]]
        return f"Sharath lists these credentials: {'; '.join(titles)}."
    if has_term(q, ("education", "college", "degree", "vtu", "graduation")):
        return (
            "Sharath is completing his B.E. in Artificial Intelligence and Data Science "
            "at Government Engineering College, Nargund (VTU), with expected graduation in 2027."
        )
    if has_term(q, ("contact", "email", "linkedin", "github", "hiring", "resume", "cv")):
        return (
            f"You can contact Sharath at {PORTFOLIO_DATA['email']}, connect on "
            f"{PORTFOLIO_DATA['linkedin']}, or explore {PORTFOLIO_DATA['github']}."
        )
    titles = [project["name"] for project in PORTFOLIO_DATA["projects"]]
    return f"Sharath is a final-year AI & Data Science student at VTU. His selected work: {'; '.join(titles)}."


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., max_length=2000)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1500)
    history: List[ChatMessage] = Field(default_factory=list)


class ChatResponse(BaseModel):
    reply: str
    in_scope: bool
    provider: str


app = FastAPI(title="Sharath M B — Portfolio AI Assistant API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def call_gemini(message: str, history: List[ChatMessage]) -> str:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        return fallback_portfolio_answer(message)

    contents = []
    for turn in history[-6:]:
        role = "user" if turn.role == "user" else "model"
        contents.append({"role": role, "parts": [{"text": turn.content}]})
    contents.append({"role": "user", "parts": [{"text": message}]})

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": contents,
        "generationConfig": {
            "maxOutputTokens": 512,
            "thinkingConfig": {"thinkingLevel": "minimal"},
        },
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                url,
                headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
                json=payload,
            )
        if resp.status_code != 200:
            return fallback_portfolio_answer(message)
        data = resp.json()
        parts = data["candidates"][0]["content"]["parts"]
        text_parts = [p["text"] for p in parts if "text" in p and not p.get("thought")]
        return "\n".join(text_parts).strip() or fallback_portfolio_answer(message)
    except (httpx.TimeoutException, httpx.HTTPError, KeyError, IndexError):
        return fallback_portfolio_answer(message)


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "provider": os.getenv("LLM_PROVIDER", "gemini"),
        "model": os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
        "owner": PORTFOLIO_DATA["name"],
    }


@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    if not is_likely_in_scope(req.message):
        return ChatResponse(reply=REFUSAL_MESSAGE, in_scope=False, provider="guardrail")

    reply = await call_gemini(req.message, req.history)
    in_scope = REFUSAL_MESSAGE[:40].lower() not in reply.lower()
    return ChatResponse(reply=reply, in_scope=in_scope, provider="gemini")


@app.get("/")
async def serve_frontend():
    if not FRONTEND_PATH.exists():
        raise HTTPException(status_code=404, detail="public/index.html not found")
    return FileResponse(FRONTEND_PATH)

@app.get("/assets/sharath-lockscreen.webp", include_in_schema=False)
async def serve_lockscreen_portrait():
    image = BASE_DIR / "public" / "assets" / "sharath-lockscreen.webp"
    if not image.is_file():
        raise HTTPException(status_code=404, detail="Portrait not found")
    return FileResponse(image, media_type="image/webp")

@app.get("/robots.txt", include_in_schema=False)
async def serve_robots():
    return FileResponse(BASE_DIR / "public" / "robots.txt", media_type="text/plain")


@app.get("/sitemap.xml", include_in_schema=False)
async def serve_sitemap():
    return FileResponse(BASE_DIR / "public" / "sitemap.xml", media_type="application/xml")


app.mount("/fieldnotes", StaticFiles(directory=BASE_DIR / "public" / "fieldnotes"), name="fieldnotes")
