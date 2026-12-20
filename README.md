\# WinterPulse – Infrastructure Resilience \& Recovery Simulator



\*\*Understand cascading infrastructure failures. Evaluate risks. Plan smarter recovery.\*\*



WinterPulse is an interactive infrastructure resilience simulation platform that models dependencies between critical infrastructure components and analyzes how individual or multiple failures can disrupt interconnected essential services.



\## Problem Statement



Critical infrastructure systems are interconnected. A failure in one component, such as an electricity grid, can affect multiple dependent services, including hospitals, water treatment, emergency communications, food storage, and residential heating.



Understanding these cascading effects and identifying effective recovery priorities is challenging.



WinterPulse addresses this problem through configurable infrastructure dependency modeling, cascading impact analysis, risk assessment, and simulated recovery planning.



\## Key Features



\### 1. Infrastructure Dependency Modeling

\- Models 12 interconnected infrastructure components.

\- Represents dependencies between essential services.

\- Supports alternative providers and multiple dependency requirements.



\### 2. Failure Simulation

\- Individual component failure analysis.

\- Multiple component failure simulation.

\- Staggered failure forecasting.

\- Direct and indirect impact identification.



\### 3. Recovery Planning

\- Interactive recovery simulator.

\- Recovery action recommendations.

\- Estimated risk reduction and recovery time.

\- Resource allocation and budget planning.



\### 4. Risk Analytics

\- Infrastructure resilience scoring.

\- Scenario comparison and prioritization.

\- Probability-based illustrative forecasting.

\- Investment prioritization.



\### 5. Incident Management

\- Persistent incident records using SQLite.

\- Incident status tracking.

\- Incident intelligence and command center.



\### 6. Reports

\- Printable scenario reports.

\- JSON scenario export.

\- CSV incident history export.



\## Technology Stack



| Layer | Technologies |

|---|---|

| Frontend | React, Vite, JavaScript |

| UI and Visualization | CSS, Lucide React, Recharts |

| Backend | Python, FastAPI |

| Database | SQLite |

| API | REST |

| Development | Git, GitHub |



\## Architecture



```mermaid

flowchart TD

&#x20;   A\[User] --> B\[React Frontend]

&#x20;   B --> C\[FastAPI REST API]

&#x20;   C --> D\[Infrastructure Model]

&#x20;   C --> E\[Impact Analyzer]

&#x20;   C --> F\[Recovery Engine]

&#x20;   C --> G\[Risk Analytics]

&#x20;   C --> H\[Incident Store]

&#x20;   H --> I\[SQLite Database]

&#x20;   E --> J\[Simulation Results]

&#x20;   F --> J

&#x20;   G --> J

&#x20;   J --> C

&#x20;   C --> B

```



\## Infrastructure Components



The simulation models the following components:



1\. Electricity Grid

2\. Backup Generator

3\. Emergency Fuel Supply

4\. Hospital

5\. Emergency Care

6\. Residential Heating

7\. Medicine Cold Storage

8\. Pharmacy Supply

9\. Food Cold Storage

10\. Water Treatment

11\. Emergency Communications

12\. Emergency Shelter



\## Local Setup



\### Prerequisites



\- Python 3.11 or later

\- Node.js and npm

\- Git



\### 1. Clone the repository



```bash

git clone https://github.com/24251a1261-lgtm/WinterPulse.git

cd WinterPulse

```



\### 2. Start the backend



```bash

cd backend

python -m venv venv

```



Windows:



```cmd

venv\\Scripts\\activate

pip install -r requirements.txt

python -m uvicorn main:app --reload

```



Backend:



http://127.0.0.1:8000



API documentation:



http://127.0.0.1:8000/docs



\### 3. Start the frontend



Open another terminal:



```bash

cd frontend

npm install

npm run dev

```



Frontend:



http://localhost:5173



\### 4. Production build



```bash

cd frontend

npm run build

```



The production build is generated in the `frontend/dist` directory.



\## API Endpoints



| Endpoint | Purpose |

|---|---|

| `GET /` | API health |

| `GET /infrastructure` | Infrastructure configuration |

| `GET /analyze/{failed\_id}` | Analyze a component failure |

| `POST /analyze/multiple` | Analyze multiple failures |

| `POST /analyze/staggered` | Analyze staggered failures |

| `GET /recover/{failed\_id}` | Generate recovery recommendations |

| `GET /simulate/{failed\_id}` | Simulate recovery |

| `GET /incidents` | Retrieve incidents |

| `POST /incidents` | Create incident |

| `PATCH /incidents/{incident\_id}` | Update incident |

| `DELETE /incidents/{incident\_id}` | Delete incident |



\## Simulation Methodology and Limitations



WinterPulse uses a configurable infrastructure dependency model, criticality weights, recovery options, and a 72-hour planning horizon to estimate cascading impacts and recovery outcomes.



Important limitations:



\- Results are model-based simulations, not live infrastructure measurements.

\- Recovery times and costs are illustrative planning assumptions.

\- Forecast probabilities are illustrative and are not trained predictive models.

\- The resilience score is a comparative model indicator, not a certified engineering standard.

\- Actual emergency response requires validation using real infrastructure data and expert assessment.



\## Deployment Status



Local development and production frontend build have been tested.



Cloud deployment status and AWS service integrations will be updated after deployment.



\## Future Scope



\- Integration with real-time infrastructure data.

\- Geospatial visualization of infrastructure dependencies.

\- Advanced machine learning-based failure forecasting.

\- Cloud deployment and scalable data storage.

\- More detailed recovery optimization.



\## Author



\*\*Developed independently as an individual project.\*\*



\## License



This project is currently available for evaluation and demonstration. A formal license can be added separately.



