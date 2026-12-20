WINTERPULSE BACKEND UPGRADE

Copy these files into your existing backend folder, preserving the folder structure:
- main.py -> backend/main.py
- data/infrastructure.json -> backend/data/infrastructure.json
- services/impact_analyzer.py -> backend/services/impact_analyzer.py
- services/recovery_engine.py -> backend/services/recovery_engine.py
- services/__init__.py -> backend/services/__init__.py

The model uses dependency groups. For example, Hospital requires either Electricity Grid OR Backup Generator. The generator itself requires Emergency Fuel Supply. This is more realistic than marking every downstream node failed immediately after a grid outage.

From E:\react\WinterPulse\backend with your venv activated:
1. Stop the old server with Ctrl+C.
2. Run: python -m uvicorn main:app --reload
3. Open http://127.0.0.1:8000/docs
4. Test GET /infrastructure, GET /analyze/grid, GET /recover/grid.

All costs and times are simulated planning estimates, not actual operational quotes. The model is illustrative and not connected to live utility data.
