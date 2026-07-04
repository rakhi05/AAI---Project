import sys
import os

# Add parent directory to path so we can import modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import SessionLocal, User
from auth import get_password_hash

def create_admin():
    db = SessionLocal()
    email = "admin@aai.aero"
    password = "admin@aero"
    
    try:
        # Check if user already exists
        user = db.query(User).filter(User.email == email).first()
        if user:
            print(f"User {email} already exists. Updating password and ensuring admin status...")
            user.hashed_password = get_password_hash(password)
            user.is_admin = True
            db.commit()
            print("Successfully updated user.")
            return
            
        # Create new admin user
        new_user = User(
            email=email,
            hashed_password=get_password_hash(password),
            full_name="Aviation Administrator",
            is_admin=True
        )
        db.add(new_user)
        db.commit()
        print(f"Successfully created admin user: {email} with password: {password}")
    except Exception as e:
        db.rollback()
        print(f"Failed to create admin user: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    create_admin()
