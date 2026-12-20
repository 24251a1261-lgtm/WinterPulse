
# WinterPulse – Infrastructure Resilience & Recovery Simulator

**Understand cascading infrastructure failures. Evaluate risks. Plan smarter recovery.**

WinterPulse is an interactive infrastructure resilience simulation platform that models dependencies between critical infrastructure components and analyzes how individual or multiple failures can disrupt interconnected essential services.

## Problem Statement

Critical infrastructure systems are interconnected. A failure in one component, such as an electricity grid, can affect multiple dependent services, including hospitals, water treatment, emergency communications, food storage, and residential heating.

Understanding these cascading effects and identifying effective recovery priorities is challenging.

WinterPulse addresses this problem through configurable infrastructure dependency modeling, cascading impact analysis, risk assessment, and simulated recovery planning.

## Key Features

### 1. Infrastructure Dependency Modeling
- Models 12 interconnected infrastructure components.
- Represents dependencies between essential services.
- Supports alternative providers and multiple dependency requirements.

### 2. Failure Simulation
- Individual component failure analysis.
- Multiple component failure simulation.
- Staggered failure forecasting.
- Direct and indirect impact identification.

### 3. Recovery Planning
- Interactive recovery simulator.
- Recovery action recommendations.
- Estimated risk reduction and recovery time.
- Resource allocation and budget planning.

### 4. Risk Analytics
- Infrastructure resilience scoring.
- Scenario comparison and prioritization.
- Probability-based illustrative forecasting.
- Investment prioritization.

### 5. Incident Management
- Persistent incident records using SQLite.
- Incident status tracking.
- Incident intelligence and command center.

### 6. Reports and Object Storage
- Printable scenario reports.
- JSON scenario export.
- CSV incident history export.
- JSON and CSV report uploads to S3-compatible object storage.
- LocalStack integration for local AWS S3 development and testing.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| UI and Visualization | CSS, Lucide React, Recharts |
| Backend | Python, FastAPI |
| Database | SQLite |
| Object Storage | Amazon S3-compatible storage, LocalStack |
| AWS SDK | Boto3 |
| API | REST |
| Development | Git, GitHub, Docker |

## Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[FastAPI REST API]
    C --> D[Infrastructure Model]
    C --> E[Impact Analyzer]
    C --> F[Recovery Engine]
    C --> G[Risk Analytics]
    C --> H[Incident Store]
    H --> I[SQLite Database]
    C --> K[Report Upload Service]
    K --> L[Boto3]
    L --> M[LocalStack S3]
    E --> J[Simulation Results]
    F --> J
    G --> J
    J --> C
    C --> B
```

## Infrastructure Components

The simulation models the following components:

1. Electricity Grid
2. Backup Generator
3. Emergency Fuel Supply
4. Hospital
5. Emergency Care
6. Residential Heating
7. Medicine Cold Storage
8. Pharmacy Supply
9. Food Cold Storage
10. Water Treatment
11. Emergency Communications
12. Emergency Shelter

## Local Setup

### Prerequisites

- Python 3.11 or later
- Node.js and npm
- Git
- Docker Desktop (for LocalStack S3 integration)

### 1. Clone the repository

```bash
git clone https://github.com/24251a1261-lgtm/WinterPulse.git
cd WinterPulse
```

### 2. Start the backend

```bash
cd backend
python -m venv venv
```

Windows:

```cmd
venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

Backend:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend:

`http://localhost:5173`

### 4. Production build

```bash
cd frontend
npm run build
```

The production build is generated in the `frontend/dist` directory.

## AWS-Compatible Object Storage

WinterPulse integrates with LocalStack to simulate Amazon S3 locally.

The integration supports:

- Uploading operational reports in JSON format.
- Uploading incident history in CSV format.
- Storing reports in the `winterpulse-reports` bucket.
- Backend integration using Python Boto3.
- S3-compatible object storage operations through a local Docker container.

### LocalStack Configuration

Start LocalStack using Docker with your locally configured authentication token.

Create the S3 bucket:

```cmd
docker exec winterpulse-localstack awslocal s3 mb s3://winterpulse-reports
```

The backend uses the following configuration:

- Endpoint: `http://localhost:4566`
- Bucket: `winterpulse-reports`
- Region: `us-east-1`

The report upload API is:

`POST /reports/upload`

This integration currently runs locally through LocalStack. It demonstrates AWS S3-compatible storage integration but does not represent a production AWS cloud deployment.

## API Endpoints

| Endpoint | Purpose |
|---|---|
| `GET /` | API health |
| `GET /infrastructure` | Infrastructure configuration |
| `GET /analyze/{failed_id}` | Analyze a component failure |
| `POST /analyze/multiple` | Analyze multiple failures |
| `POST /analyze/staggered` | Analyze staggered failures |
| `GET /recover/{failed_id}` | Generate recovery recommendations |
| `GET /simulate/{failed_id}` | Simulate recovery |
| `GET /incidents` | Retrieve incidents |
| `POST /incidents` | Create incident |
| `PATCH /incidents/{incident_id}` | Update incident |
| `DELETE /incidents/{incident_id}` | Delete incident |
| `POST /reports/upload` | Upload JSON and CSV reports to S3-compatible storage |

## Simulation Methodology and Limitations

WinterPulse uses a configurable infrastructure dependency model, criticality weights, recovery options, and a 72-hour planning horizon to estimate cascading impacts and recovery outcomes.

Important limitations:

- Results are model-based simulations, not live infrastructure measurements.
- Recovery times and costs are illustrative planning assumptions.
- Forecast probabilities are illustrative and are not trained predictive models.
- The resilience score is a comparative model indicator, not a certified engineering standard.
- Actual emergency response requires validation using real infrastructure data and expert assessment.

## Deployment Status

- React frontend production build tested successfully.
- FastAPI backend tested locally.
- SQLite incident persistence verified.
- LocalStack S3 integration tested successfully.
- JSON and CSV report uploads verified.

The application currently runs in a local development environment. AWS cloud deployment has not yet been completed.

## Future Scope

- Integration with real-time infrastructure data.
- Geospatial visualization of infrastructure dependencies.
- Advanced machine learning-based failure forecasting.
- Production AWS cloud deployment and scalable data storage.
- More detailed recovery optimization.

## Author

**Developed independently as an individual project.**

## License

This project is currently available for evaluation and demonstration. A formal license can be added separately.

## Application Screenshots

### 1. Overview Dashboard
![WinterPulse Overview](docs/screenshots/overview.png)

### 2. Failure Simulation
![Failure Simulation](docs/screenshots/failure-simulation.png)

### 3. Recovery Planning
![Recovery Planning](docs/screenshots/recovery-planning.png)

### 4. Risk Analytics
![Risk Analytics](docs/screenshots/risk-analytics.png)
