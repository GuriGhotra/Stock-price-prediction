# 📈 StockSeer - Stock Price Prediction & Analysis

A full-stack web application that leverages machine learning algorithms to predict stock prices and provide comprehensive market analysis with an intuitive, modern interface.

## 🌟 Overview

StockSeer combines powerful machine learning models with real-time stock data to deliver accurate price predictions and insightful market analysis. Built with a React frontend and Flask backend, this application provides traders and investors with data-driven insights for informed decision-making.

## ✨ Features

### Core Functionality
- **Real-Time Stock Data**: Fetch live stock prices and historical data
- **Price Prediction**: ML-powered algorithms to forecast future stock prices
- **Interactive Visualizations**: Dynamic charts and graphs for data analysis
- **Multiple Prediction Models**: Compare different ML algorithms for accuracy
- **Historical Analysis**: Analyze past trends and patterns
- **User-Friendly Interface**: Clean, modern UI built with React

### Technical Highlights
- Responsive design that works on all devices
- Fast performance with Vite build tool
- RESTful API architecture
- Scalable cloud deployment on Heroku

## 🛠️ Tech Stack

### Frontend
- **React 18** - Modern UI library
- **Vite** - Next-generation frontend tooling
- **Chart.js / Recharts** - Data visualization
- **Axios** - HTTP client for API calls
- **Tailwind CSS / Material-UI** - Styling

### Backend
- **Flask** - Lightweight Python web framework
- **NumPy & Pandas** - Data manipulation and analysis
- **Scikit-learn** - Machine learning models
- **yfinance** - Yahoo Finance API for stock data
- **TensorFlow/Keras** (if using LSTM) - Deep learning

### Deployment
- **Heroku** - Cloud platform
- **Gunicorn** - WSGI HTTP Server

## 📁 Project Structure

```
Stock-price-prediction/
├── Backend-Flask/          # Flask backend application
│   ├── app.py             # Main Flask application
│   ├── models/            # ML models and training scripts
│   ├── utils/             # Helper functions
│   └── requirements.txt   # Python dependencies
├── src/                   # React source code
│   ├── components/        # React components
│   ├── pages/            # Page components
│   ├── services/         # API service layer
│   └── App.jsx           # Main App component
├── public/               # Static assets
├── dist/                 # Production build
├── SS/                   # Screenshots
├── Procfile              # Heroku deployment config
├── runtime.txt           # Python version specification
└── package.json          # Node dependencies
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v16 or higher)
- **Python** (3.9 or higher)
- **npm** or **yarn**
- **pip** (Python package manager)

### Installation

#### 1. Clone the Repository
```bash
git clone https://github.com/GuriGhotra/Stock-price-prediction.git
cd Stock-price-prediction
```

#### 2. Backend Setup
```bash
cd Backend-Flask

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run Flask server
python app.py
```

The backend will run on `http://localhost:5000`

#### 3. Frontend Setup
```bash
# From project root directory
npm install

# Start development server
npm run dev
```

## 📊 Machine Learning Models

This application implements several prediction algorithms:

### 1. **LSTM (Long Short-Term Memory)**
- Deep learning model for time-series forecasting
- Captures long-term dependencies in stock price patterns
- Best for sequential data prediction

### 2. **Linear Regression**
- Simple yet effective baseline model
- Fast training and prediction
- Good for identifying linear trends

### 3. **Support Vector Regression (SVR)**
- Effective for non-linear relationships
- Robust to outliers
- Works well with limited data

### 4. **Random Forest / XGBoost** (if implemented)
- Ensemble methods for improved accuracy
- Feature importance analysis
- Handles complex patterns

## 🎯 Usage

### Making Predictions

1. **Navigate to the home page**: `/home`
2. **Enter stock ticker symbol** (e.g., AAPL, GOOGL, TSLA)
3. **Select time range** for historical data
4. **Choose prediction model**
5. **View predictions** with interactive charts

### API Endpoints

```bash
# Get stock data
GET /api/stock/<ticker>

# Get predictions
POST /api/predict
{
  "ticker": "AAPL",
  "days": 30,
  "model": "lstm"
}

# Get historical data
GET /api/historical/<ticker>?period=1y
```

## 🌐 Deployment

### Deploying to Heroku

The application is configured for Heroku deployment:

```bash
# Login to Heroku
heroku login

# Create Heroku app
heroku create your-app-name

# Deploy
git push heroku master

# Open application
heroku open
```

### Environment Variables

Create a `.env` file in the backend directory:

```env
FLASK_ENV=production
SECRET_KEY=your_secret_key
API_KEY=your_api_key_if_needed
```


## 🧪 Testing

```bash
# Backend tests
cd Backend-Flask
pytest

# Frontend tests
npm run test
```

## 🔮 Future Enhancements

- [ ] Add sentiment analysis from news and social media
- [ ] Implement portfolio management features
- [ ] Real-time price alerts and notifications
- [ ] Support for cryptocurrency predictions
- [ ] Advanced technical indicators
- [ ] User authentication and saved preferences
- [ ] Mobile application (React Native)
- [ ] Integration with trading platforms

## 📈 Model Performance

*Note: Metrics vary based on stock and time period*

## ⚠️ Disclaimer

This application is for educational and informational purposes only. Stock market predictions are inherently uncertain and should not be used as the sole basis for investment decisions. Always conduct your own research and consult with financial advisors before making investment decisions.

## 👨‍💻 Author

**Guri Ghotra**
- LinkedIn: [Connect with me](https://linkedin.com/in/your-profile)

## 🙏 Acknowledgments

- [Yahoo Finance API](https://finance.yahoo.com) for stock data
- [TensorFlow](https://www.tensorflow.org/) for deep learning framework
- [React](https://reactjs.org/) and [Vite](https://vitejs.dev/) teams
- All open-source contributors
