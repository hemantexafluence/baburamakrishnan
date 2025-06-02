import requests
import json
import time
import sys
from datetime import datetime

class LoanAPITester:
    def __init__(self, base_url):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.application_ids = {}

    def run_test(self, name, method, endpoint, expected_status, data=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == expected_status:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"Response: {response.json()}")
                except:
                    print(f"Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_submit_application(self, application_data, label="approved"):
        """Test submitting a loan application"""
        success, response = self.run_test(
            f"Submit Loan Application ({label})",
            "POST",
            "loan-application",
            200,
            data=application_data
        )
        
        if success and "id" in response:
            self.application_ids[label] = response["id"]
            print(f"Application ID ({label}): {response['id']}")
            return True
        return False

    def test_get_application(self, label="approved"):
        """Test getting a loan application by ID"""
        if label not in self.application_ids:
            print(f"❌ No application ID for {label}")
            return False
            
        application_id = self.application_ids[label]
        success, response = self.run_test(
            f"Get Loan Application ({label})",
            "GET",
            f"loan-application/{application_id}",
            200
        )
        
        if success:
            print(f"Application Status: {response.get('status', 'unknown')}")
        return success

    def test_process_application(self, label="approved"):
        """Test processing a loan application"""
        if label not in self.application_ids:
            print(f"❌ No application ID for {label}")
            return False
            
        application_id = self.application_ids[label]
        success, response = self.run_test(
            f"Process Loan Application ({label})",
            "POST",
            f"process-application/{application_id}",
            200
        )
        
        if success:
            print(f"Approval Decision: {response.get('approval_decision', 'unknown')}")
            print(f"Credit Score: {response.get('credit_score', 'unknown')}")
            print(f"DTI Ratio: {response.get('debt_to_income_ratio', 'unknown')}")
            
            # Verify the approval logic
            if label == "approved":
                if response.get('approval_decision') != "approved":
                    print("❌ Expected approval but got denial")
                    return False
            elif label == "denied":
                if response.get('approval_decision') != "denied":
                    print("❌ Expected denial but got approval")
                    return False
                    
        return success

    def test_fund_loan(self, label="approved"):
        """Test funding an approved loan"""
        if label not in self.application_ids:
            print(f"❌ No application ID for {label}")
            return False
            
        application_id = self.application_ids[label]
        success, response = self.run_test(
            f"Fund Loan ({label})",
            "POST",
            f"fund-loan/{application_id}",
            200 if label == "approved" else 400
        )
        
        if success and label == "approved":
            print(f"Transaction ID: {response.get('transaction_id', 'unknown')}")
            print(f"Funding Amount: {response.get('amount', 'unknown')}")
            print(f"Estimated Arrival: {response.get('estimated_arrival', 'unknown')}")
        
        return success

def main():
    # Get the backend URL from the frontend .env file
    backend_url = "https://89277734-efae-45d4-b84a-048a38bda762.preview.emergentagent.com"
    
    # Sample test data for approved application
    approved_application = {
        "first_name": "John",
        "last_name": "Smith", 
        "email": "john.smith@email.com",
        "phone": "555-123-4567",
        "date_of_birth": "1985-06-15",
        "ssn": "123-45-6789",
        "employment_status": "full-time",
        "employer_name": "Tech Corp",
        "job_title": "Software Engineer",
        "employment_length": "3 years",
        "annual_income": 80000,
        "monthly_income": 6667,
        "monthly_expenses": 2000,
        "existing_debt": 500,
        "rent_or_mortgage": 1200,
        "loan_amount": 15000,
        "loan_purpose": "debt_consolidation",
        "bank_name": "Chase Bank",
        "account_number": "1234567890",
        "routing_number": "021000021"
    }
    
    # Sample test data for denied application
    denied_application = {
        "first_name": "Jane",
        "last_name": "Doe",
        "email": "jane.doe@email.com", 
        "phone": "555-987-6543",
        "date_of_birth": "1990-03-20",
        "ssn": "987-65-4321",
        "employment_status": "part-time",
        "employer_name": "Retail Store",
        "job_title": "Sales Associate", 
        "employment_length": "1 year",
        "annual_income": 25000,
        "monthly_income": 2083,
        "monthly_expenses": 1500,
        "existing_debt": 800,
        "rent_or_mortgage": 400,
        "loan_amount": 10000,
        "loan_purpose": "medical",
        "bank_name": "Wells Fargo",
        "account_number": "9876543210", 
        "routing_number": "121000248"
    }
    
    # Initialize the tester
    tester = LoanAPITester(backend_url)
    
    # Test the root endpoint
    if not tester.test_root_endpoint():
        print("❌ Root endpoint test failed, stopping tests")
        return 1
    
    # Test submitting approved application
    if not tester.test_submit_application(approved_application, "approved"):
        print("❌ Approved application submission failed, stopping tests")
        return 1
    
    # Test submitting denied application
    if not tester.test_submit_application(denied_application, "denied"):
        print("❌ Denied application submission failed, stopping tests")
        return 1
    
    # Test getting applications
    tester.test_get_application("approved")
    tester.test_get_application("denied")
    
    # Test processing applications
    tester.test_process_application("approved")
    tester.test_process_application("denied")
    
    # Test getting applications after processing
    tester.test_get_application("approved")
    tester.test_get_application("denied")
    
    # Test funding loans
    tester.test_fund_loan("approved")
    tester.test_fund_loan("denied")
    
    # Test getting applications after funding
    tester.test_get_application("approved")
    tester.test_get_application("denied")
    
    # Print results
    print(f"\n📊 Tests passed: {tester.tests_passed}/{tester.tests_run}")
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())