#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import time
import os

class LoanAIAPITester:
    def __init__(self, base_url="https://loan-ai-chat.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.test_results = []

    def log_test(self, name, success, details="", endpoint=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
            self.failed_tests.append({
                "test": name,
                "endpoint": endpoint,
                "error": details
            })
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "endpoint": endpoint,
            "timestamp": datetime.now().isoformat()
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        if files:
            # Remove Content-Type for file uploads
            headers.pop('Content-Type', None)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        print(f"   Method: {method}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, headers=headers, timeout=30)
                else:
                    response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    self.log_test(name, True, f"Status: {response.status_code}", endpoint)
                    return True, response_data
                except:
                    # Some endpoints might not return JSON
                    self.log_test(name, True, f"Status: {response.status_code}", endpoint)
                    return True, {}
            else:
                try:
                    error_data = response.json()
                    error_msg = error_data.get('detail', f'Status {response.status_code}')
                except:
                    error_msg = f'Status {response.status_code}'
                
                self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}: {error_msg}", endpoint)
                return False, {}

        except requests.exceptions.Timeout:
            self.log_test(name, False, "Request timeout (30s)", endpoint)
            return False, {}
        except requests.exceptions.ConnectionError:
            self.log_test(name, False, "Connection error - server may be down", endpoint)
            return False, {}
        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}", endpoint)
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        timestamp = int(time.time())
        test_user_data = {
            "name": f"Test User {timestamp}",
            "email": f"testuser{timestamp}@loanai.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   ✓ Token received: {self.token[:20]}...")
            return True, test_user_data
        return False, {}

    def test_user_login(self, user_data):
        """Test user login"""
        login_data = {
            "email": user_data["email"],
            "password": user_data["password"]
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   ✓ Login token received: {self.token[:20]}...")
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        
        if success and 'id' in response:
            self.user_id = response['id']
            print(f"   ✓ User ID: {self.user_id}")
            return True
        return False

    def test_chat_functionality(self):
        """Test chat with different agents"""
        agents = ['sales', 'verification', 'underwriting', 'pdf_generator']
        
        for agent in agents:
            chat_data = {
                "message": f"Hello, I need help with a loan application. This is a test message for {agent} agent.",
                "agent_type": agent
            }
            
            success, response = self.run_test(
                f"Chat with {agent.title()} Agent",
                "POST",
                "chat",
                200,
                data=chat_data
            )
            
            if success:
                print(f"   ✓ Agent response: {response.get('message', '')[:50]}...")
                # Add delay for AI processing
                time.sleep(2)
            else:
                return False
        
        return True

    def test_chat_history(self):
        """Test getting chat history"""
        success, response = self.run_test(
            "Get Chat History",
            "GET",
            "chat/history",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   ✓ Chat history contains {len(response)} messages")
            return True
        return False

    def test_loan_application(self):
        """Test loan application endpoints"""
        success, response = self.run_test(
            "Get Loan Application",
            "GET",
            "loan/application",
            200
        )
        
        if success:
            if response:
                print(f"   ✓ Loan application found: {response.get('id', 'N/A')}")
            else:
                print("   ✓ No loan application found (expected for new user)")
            return True
        return False

    def test_file_upload(self):
        """Test file upload functionality"""
        # Create a test file
        test_content = b"This is a test document for loan application verification."
        
        files = {
            'file': ('test_document.txt', test_content, 'text/plain')
        }
        
        success, response = self.run_test(
            "File Upload",
            "POST",
            "upload/document",
            200,
            files=files
        )
        
        if success and 'file_id' in response:
            print(f"   ✓ File uploaded with ID: {response['file_id']}")
            return True
        return False

    def test_demo_login(self):
        """Test with demo credentials"""
        demo_data = {
            "email": "demo@loanai.com",
            "password": "demo123"
        }
        
        success, response = self.run_test(
            "Demo User Login",
            "POST",
            "auth/login",
            200,
            data=demo_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   ✓ Demo login successful")
            return True
        return False

    def run_comprehensive_test(self):
        """Run all tests"""
        print("🚀 Starting Loan AI Backend API Tests")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)

        # Test 1: User Registration and Authentication
        print("\n📝 Testing User Registration & Authentication")
        reg_success, user_data = self.test_user_registration()
        
        if reg_success:
            # Test login with new user
            self.test_user_login(user_data)
            self.test_get_current_user()
        else:
            # Try demo login as fallback
            print("\n🔄 Registration failed, trying demo login...")
            demo_success = self.test_demo_login()
            if demo_success:
                self.test_get_current_user()

        # Test 2: Chat Functionality
        if self.token:
            print("\n💬 Testing Chat Functionality")
            self.test_chat_functionality()
            self.test_chat_history()

            # Test 3: Loan Application
            print("\n📋 Testing Loan Application")
            self.test_loan_application()

            # Test 4: File Upload
            print("\n📎 Testing File Upload")
            self.test_file_upload()
        else:
            print("\n❌ Skipping authenticated tests - no valid token")

        # Print Results
        print("\n" + "=" * 60)
        print("📊 TEST RESULTS SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {len(self.failed_tests)}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")

        if self.failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in self.failed_tests:
                print(f"  • {test['test']}: {test['error']}")

        return self.tests_passed == self.tests_run

def main():
    tester = LoanAIAPITester()
    success = tester.run_comprehensive_test()
    
    # Save detailed results
    results = {
        "timestamp": datetime.now().isoformat(),
        "total_tests": tester.tests_run,
        "passed_tests": tester.tests_passed,
        "failed_tests": len(tester.failed_tests),
        "success_rate": (tester.tests_passed/tester.tests_run*100) if tester.tests_run > 0 else 0,
        "test_details": tester.test_results,
        "failed_test_details": tester.failed_tests
    }
    
    # Save to file
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    print(f"\n📄 Detailed results saved to: /app/backend_test_results.json")
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())