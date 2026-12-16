from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
import uvicorn

app = FastAPI()

# Mount folder static untuk CSS dan aset pendukung
app.mount("/static", StaticFiles(directory="static"), name="static")
app.mount("/Asset", StaticFiles(directory="Asset"), name="assets")

@app.get("/")
async def read_root():
    return FileResponse("index.html")


if __name__ == "__main__":
    print("🚀 Server berjalan! Buka browser di: http://127.0.0.1:8000")
    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=True)
