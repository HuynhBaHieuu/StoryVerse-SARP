from fastapi import FastAPI
from pydantic import BaseModel, Field

from app.spoiler import KeywordSpoilerModel, SpoilerModel, SpoilerPrediction

app = FastAPI(title="StoryVerse AI service", version="0.1.0")
model: SpoilerModel = KeywordSpoilerModel()


class PredictRequest(BaseModel):
    text: str = Field(min_length=1, max_length=10_000)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "model": model.name}


@app.post("/spoiler/predict")
def predict(body: PredictRequest) -> SpoilerPrediction:
    return model.predict(body.text)
