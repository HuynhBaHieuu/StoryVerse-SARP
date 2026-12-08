from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_detects_vietnamese_spoiler_with_diacritics():
    res = client.post(
        "/spoiler/predict",
        json={"text": "Twist tập 9: kẻ đứng sau chính là anh trai Vy, người tưởng đã chết."},
    )
    body = res.json()
    assert res.status_code == 200
    assert body["is_spoiler"] is True
    assert "ke dung sau" in body["matched"]


def test_plain_impression_is_not_spoiler():
    res = client.post("/spoiler/predict", json={"text": "Hình ảnh đẹp, nhạc nền rất hay."})
    assert res.json()["is_spoiler"] is False


def test_rejects_empty_text():
    assert client.post("/spoiler/predict", json={"text": ""}).status_code == 422
