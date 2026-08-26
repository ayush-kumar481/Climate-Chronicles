# Climate Chronicles 🌦️

Climate Chronicles is a full-stack climate analysis and visualization platform focused on understanding Indian monsoon patterns and major climate phenomena such as **El Niño**, **La Niña**, **ENSO (ONI)**, and the **Indian Ocean Dipole (DMI)**.

The project combines a **Python backend** for climate-data processing and visualization with a **Next.js frontend** that provides an interactive and user-friendly interface.

## ✨ Features

* 🌧️ Indian monsoon and climate information
* 🌊 Indian Ocean Dipole (DMI) analysis
* 🌎 El Niño / La Niña and ONI analysis
* 📊 Interactive climate visualizations
* 📈 Historical DMI and ONI data analysis
* 🗺️ Geographic climate visualizations
* 📑 Climate analysis reports
* 🎨 Modern responsive Next.js frontend
* 🐍 Python-based climate data processing

## 🛠️ Tech Stack

### Backend

* Python
* Flask
* NumPy
* Pandas
* Matplotlib
* Plotly
* NetCDF climate datasets
* GeoPandas / Shapefiles

### Frontend

* Next.js
* React
* TypeScript
* Tailwind CSS
* shadcn/ui

## 📁 Project Structure

```text
Climate-Chronicles/
│
├── backend/
│   ├── app.py
│   ├── dmi.py
│   ├── oni.py
│   ├── oni_vs_dmi.py
│   ├── plot.py
│   ├── data/
│   ├── images/
│   ├── static/
│   ├── templates/
│   ├── Shape File/
│   ├── Shape File World/
│   ├── precip.mon.mean.nc
│   └── sst.mnmean.nc
│
├── monsoon-app/
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── .gitignore
├── .gitattributes
├── package.json
└── README.md
```

## 📋 Prerequisites

Make sure the following are installed on your system:

* **Python 3.9+**
* **Node.js 18+**
* **npm**
* **Git**
* **Git LFS**

You can verify the installations:

```bash
python --version
node --version
npm --version
git --version
git lfs version
```

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/ayush-kumar481/Climate-Chronicles.git
```

Move into the project directory:

```bash
cd Climate-Chronicles
```

Because the project uses Git LFS for large climate datasets, make sure LFS is initialized:

```bash
git lfs install
git lfs pull
```

## 🐍 Backend Setup

Navigate to the backend:

```bash
cd backend
```

### Create a Virtual Environment

Windows:

```powershell
python -m venv venv
```

Activate it:

```powershell
venv\Scripts\activate
```

For macOS/Linux:

```bash
python3 -m venv venv
source venv/bin/activate
```

### Install Python Dependencies

If a `requirements.txt` file is available:

```bash
pip install -r requirements.txt
```

If one has not been created yet, install the required packages:

```bash
pip install flask pandas numpy matplotlib plotly xarray netcdf4 geopandas shapely
```

### Run the Backend

From the `backend` directory:

```bash
python app.py
```

The backend will normally be available at:

```text
http://127.0.0.1:5000
```

Keep this terminal running.

## ⚛️ Frontend Setup

Open a **new terminal** and navigate to the frontend:

```bash
cd Climate-Chronicles/monsoon-app
```

Install the Node.js dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The frontend will normally be available at:

```text
http://localhost:3000
```

Open this address in your browser.

## ▶️ Running the Complete Application

You need two terminals running simultaneously.

### Terminal 1 — Backend

```powershell
cd Climate-Chronicles\backend
venv\Scripts\activate
python app.py
```

Backend:

```text
http://127.0.0.1:5000
```

### Terminal 2 — Frontend

```powershell
cd Climate-Chronicles\monsoon-app
npm run dev
```

Frontend:

```text
http://localhost:3000
```

Then open:

**http://localhost:3000**

## 📊 Climate Data

The project uses historical climate datasets for analysis, including:

* Monthly DMI values
* Oceanic Niño Index (ONI)
* Sea Surface Temperature (SST)
* Precipitation data
* Geographic shapefiles

Some climate datasets are large and are therefore managed using **Git LFS**.

If the datasets are missing after cloning, run:

```bash
git lfs install
git lfs pull
```

## 🔧 Production Build

To create a production build of the frontend:

```bash
cd monsoon-app
npm run build
```

To start the production server:

```bash
npm start
```

## 🐛 Troubleshooting

### Backend does not start

Make sure your virtual environment is activated:

```powershell
venv\Scripts\activate
```

Then install the required dependencies again:

```bash
pip install -r requirements.txt
```

### Frontend dependencies are missing

Run:

```bash
cd monsoon-app
npm install
```

Then:

```bash
npm run dev
```

### Climate datasets are missing

Run:

```bash
git lfs install
git lfs pull
```

### Port 3000 is already in use

Start Next.js on another port:

```bash
npm run dev -- -p 3001
```

Then open:

```text
http://localhost:3001
```

### Port 5000 is already in use

Change the Flask application's port in `backend/app.py` or stop the application currently using port 5000.

## 👨‍💻 Development

When making changes:

1. Start the backend.
2. Start the frontend.
3. Make and test your changes.
4. Check the application in the browser.
5. Commit your changes.

Example:

```bash
git status
git add .
git commit -m "Describe your changes"
git push
```

## 📌 Notes

The `.gitignore` file excludes generated files, dependencies, caches, environment files, and other files that should not be committed.

Large climate datasets are managed using **Git LFS**.

Do not commit sensitive information such as API keys, passwords, or `.env` files.

## 📜 License

Add your preferred license here.

## 🌍 Project

**Climate Chronicles**
A platform for exploring climate patterns, monsoon behavior, ENSO, and the Indian Ocean Dipole through data and visualization.
