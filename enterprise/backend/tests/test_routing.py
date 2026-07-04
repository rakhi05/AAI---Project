import logging
import sys
import os

# Add parent directory to path so we can import modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

logging.basicConfig(level=logging.INFO)
from services.routing_service import get_routing_service

def test_routing():
    routing_service = get_routing_service()
    
    test_cases = [
        ("Hi there, good morning!", False),
        ("What is EBITDA?", False),
        ("Can you write a python function to compute the compounded annual growth rate?", True),
        ("Tell me who the CEO is.", False),
        ("Compare the growth rate of India's GDP to China's GDP based on the text, and explain why it behaves that way.", True),
        ("Explain the logical steps of compliance under section 14.", True),
        ("Thanks", False),
    ]
    
    success = True
    print("\n--- Testing Semantic Router ---")
    for query, expected in test_cases:
        res = routing_service.predict_requires_reasoning(query)
        status = "PASSED" if res == expected else "FAILED"
        print(f"Query: {query!r}")
        print(f"  Expected: {expected}, Got: {res} -> {status}")
        if res != expected:
            success = False
            
    if success:
        print("\nAll test cases passed successfully!")
    else:
        print("\nSome test cases failed.")

if __name__ == "__main__":
    test_routing()
