import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LoanApplication = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [applicationData, setApplicationData] = useState({
    // Personal Information
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    ssn: '',
    // Employment Information
    employment_status: 'full-time',
    employer_name: '',
    job_title: '',
    employment_length: '',
    annual_income: '',
    // Financial Information
    monthly_income: '',
    monthly_expenses: '',
    existing_debt: '',
    rent_or_mortgage: '',
    // Loan Details
    loan_amount: '',
    loan_purpose: 'debt_consolidation',
    // Bank Account
    bank_name: '',
    account_number: '',
    routing_number: ''
  });
  
  const [submitted, setSubmitted] = useState(false);
  const [applicationId, setApplicationId] = useState('');
  const [underwritingResult, setUnderwritingResult] = useState(null);
  const [fundingResult, setFundingResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setApplicationData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const nextStep = () => setCurrentStep(prev => prev + 1);
  const prevStep = () => setCurrentStep(prev => prev - 1);

  const submitApplication = async () => {
    setLoading(true);
    try {
      // Convert string numbers to floats
      const processedData = {
        ...applicationData,
        annual_income: parseFloat(applicationData.annual_income),
        monthly_income: parseFloat(applicationData.monthly_income),
        monthly_expenses: parseFloat(applicationData.monthly_expenses),
        existing_debt: parseFloat(applicationData.existing_debt),
        rent_or_mortgage: parseFloat(applicationData.rent_or_mortgage),
        loan_amount: parseFloat(applicationData.loan_amount)
      };

      const response = await axios.post(`${API}/loan-application`, processedData);
      setApplicationId(response.data.id);
      setSubmitted(true);
      setCurrentStep(5); // Move to processing step
      
      // Automatically start processing
      processApplication(response.data.id);
    } catch (error) {
      console.error('Error submitting application:', error);
      alert('Error submitting application. Please try again.');
    }
    setLoading(false);
  };

  const processApplication = async (appId) => {
    try {
      const response = await axios.post(`${API}/process-application/${appId}`);
      setUnderwritingResult(response.data);
      setCurrentStep(6); // Move to results
    } catch (error) {
      console.error('Error processing application:', error);
    }
  };

  const fundLoan = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/fund-loan/${applicationId}`);
      setFundingResult(response.data);
      setCurrentStep(7); // Move to funding confirmation
    } catch (error) {
      console.error('Error funding loan:', error);
    }
    setLoading(false);
  };

  const resetApplication = () => {
    setCurrentStep(1);
    setSubmitted(false);
    setApplicationId('');
    setUnderwritingResult(null);
    setFundingResult(null);
    setApplicationData({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      date_of_birth: '',
      ssn: '',
      employment_status: 'full-time',
      employer_name: '',
      job_title: '',
      employment_length: '',
      annual_income: '',
      monthly_income: '',
      monthly_expenses: '',
      existing_debt: '',
      rent_or_mortgage: '',
      loan_amount: '',
      loan_purpose: 'debt_consolidation',
      bank_name: '',
      account_number: '',
      routing_number: ''
    });
  };

  const renderStepIndicator = () => (
    <div className="flex justify-center mb-8">
      <div className="flex items-center space-x-4">
        {[1, 2, 3, 4].map((step) => (
          <div key={step} className="flex items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
              currentStep >= step ? 'bg-blue-600' : 'bg-gray-300'
            }`}>
              {step}
            </div>
            {step < 4 && <div className={`w-16 h-1 ${currentStep > step ? 'bg-blue-600' : 'bg-gray-300'}`} />}
          </div>
        ))}
      </div>
    </div>
  );

  if (currentStep === 5) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-lg text-center max-w-md">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Processing Your Application</h2>
          <p className="text-gray-600">We're reviewing your credit and financial information...</p>
        </div>
      </div>
    );
  }

  if (currentStep === 6 && underwritingResult) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-2xl w-full">
          {underwritingResult.approval_decision === 'approved' ? (
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <h2 className="text-3xl font-bold text-green-600 mb-4">Congratulations!</h2>
              <h3 className="text-xl text-gray-800 mb-6">Your loan has been approved</h3>
              
              <div className="bg-green-50 p-6 rounded-lg mb-6">
                <div className="grid grid-cols-2 gap-4 text-left">
                  <div>
                    <p className="text-sm text-gray-600">Approved Amount</p>
                    <p className="text-2xl font-bold text-green-600">${underwritingResult.approved_amount?.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Interest Rate</p>
                    <p className="text-2xl font-bold text-green-600">{underwritingResult.interest_rate}%</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Loan Term</p>
                    <p className="text-xl font-semibold text-gray-800">{underwritingResult.loan_term_months} months</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Credit Score</p>
                    <p className="text-xl font-semibold text-gray-800">{underwritingResult.credit_score}</p>
                  </div>
                </div>
              </div>
              
              <button 
                onClick={fundLoan}
                disabled={loading}
                className="bg-green-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Fund My Loan'}
              </button>
            </div>
          ) : (
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </div>
              <h2 className="text-3xl font-bold text-red-600 mb-4">Application Denied</h2>
              <p className="text-gray-600 mb-4">We're sorry, but we cannot approve your loan at this time.</p>
              
              <div className="bg-red-50 p-6 rounded-lg mb-6">
                <div className="text-left">
                  <p className="text-sm text-gray-600 mb-2">Credit Score: {underwritingResult.credit_score}</p>
                  <p className="text-sm text-gray-600 mb-2">Debt-to-Income Ratio: {(underwritingResult.debt_to_income_ratio * 100).toFixed(1)}%</p>
                  <p className="text-sm text-red-600 font-semibold">Reason: {underwritingResult.denial_reason}</p>
                </div>
              </div>
              
              <button 
                onClick={resetApplication}
                className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700"
              >
                Apply Again
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (currentStep === 7 && fundingResult) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-2xl w-full text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"></path>
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-blue-600 mb-4">Funding Initiated!</h2>
          <h3 className="text-xl text-gray-800 mb-6">Your money is on the way</h3>
          
          <div className="bg-blue-50 p-6 rounded-lg mb-6">
            <div className="text-left space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Amount:</span>
                <span className="font-semibold">${fundingResult.amount?.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Bank Account:</span>
                <span className="font-semibold">****{fundingResult.bank_account}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Transaction ID:</span>
                <span className="font-mono text-sm">{fundingResult.transaction_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Estimated Arrival:</span>
                <span className="font-semibold">
                  {new Date(fundingResult.estimated_arrival).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
          
          <p className="text-gray-600 mb-6">
            Your funds will be transferred to your bank account within 1 business day.
          </p>
          
          <button 
            onClick={resetApplication}
            className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700"
          >
            Start New Application
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Personal Loan Application</h1>
          <p className="text-gray-600">Get approved in minutes with our digital loan process</p>
        </div>

        {currentStep <= 4 && renderStepIndicator()}

        <div className="bg-white rounded-lg shadow-lg p-8">
          {currentStep === 1 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Personal Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                  <input
                    type="text"
                    name="first_name"
                    value={applicationData.first_name}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                  <input
                    type="text"
                    name="last_name"
                    value={applicationData.last_name}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={applicationData.email}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={applicationData.phone}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
                  <input
                    type="date"
                    name="date_of_birth"
                    value={applicationData.date_of_birth}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Social Security Number</label>
                  <input
                    type="text"
                    name="ssn"
                    value={applicationData.ssn}
                    onChange={handleInputChange}
                    placeholder="XXX-XX-XXXX"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>
              <div className="mt-8 flex justify-end">
                <button
                  onClick={nextStep}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700"
                >
                  Next Step
                </button>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Employment & Income</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Employment Status</label>
                  <select
                    name="employment_status"
                    value={applicationData.employment_status}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="self-employed">Self-employed</option>
                    <option value="retired">Retired</option>
                    <option value="student">Student</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Employer Name</label>
                  <input
                    type="text"
                    name="employer_name"
                    value={applicationData.employer_name}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Job Title</label>
                  <input
                    type="text"
                    name="job_title"
                    value={applicationData.job_title}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Employment Length</label>
                  <input
                    type="text"
                    name="employment_length"
                    value={applicationData.employment_length}
                    onChange={handleInputChange}
                    placeholder="e.g., 2 years"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Annual Income</label>
                  <input
                    type="number"
                    name="annual_income"
                    value={applicationData.annual_income}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Income</label>
                  <input
                    type="number"
                    name="monthly_income"
                    value={applicationData.monthly_income}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>
              <div className="mt-8 flex justify-between">
                <button
                  onClick={prevStep}
                  className="bg-gray-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-gray-600"
                >
                  Previous
                </button>
                <button
                  onClick={nextStep}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700"
                >
                  Next Step
                </button>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Financial Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Expenses</label>
                  <input
                    type="number"
                    name="monthly_expenses"
                    value={applicationData.monthly_expenses}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Existing Debt (Monthly Payment)</label>
                  <input
                    type="number"
                    name="existing_debt"
                    value={applicationData.existing_debt}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Rent or Mortgage Payment</label>
                  <input
                    type="number"
                    name="rent_or_mortgage"
                    value={applicationData.rent_or_mortgage}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Loan Amount Requested</label>
                  <input
                    type="number"
                    name="loan_amount"
                    value={applicationData.loan_amount}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Loan Purpose</label>
                  <select
                    name="loan_purpose"
                    value={applicationData.loan_purpose}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="debt_consolidation">Debt Consolidation</option>
                    <option value="home_improvement">Home Improvement</option>
                    <option value="medical">Medical Expenses</option>
                    <option value="vacation">Vacation</option>
                    <option value="business">Business</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div className="mt-8 flex justify-between">
                <button
                  onClick={prevStep}
                  className="bg-gray-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-gray-600"
                >
                  Previous
                </button>
                <button
                  onClick={nextStep}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700"
                >
                  Next Step
                </button>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Bank Account Information</h2>
              <p className="text-gray-600 mb-6">This information is needed to transfer funds if your loan is approved.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
                  <input
                    type="text"
                    name="bank_name"
                    value={applicationData.bank_name}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Account Number</label>
                  <input
                    type="text"
                    name="account_number"
                    value={applicationData.account_number}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Routing Number</label>
                  <input
                    type="text"
                    name="routing_number"
                    value={applicationData.routing_number}
                    onChange={handleInputChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>
              <div className="mt-8 flex justify-between">
                <button
                  onClick={prevStep}
                  className="bg-gray-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-gray-600"
                >
                  Previous
                </button>
                <button
                  onClick={submitApplication}
                  disabled={loading}
                  className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50"
                >
                  {loading ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <LoanApplication />
    </div>
  );
}

export default App;
