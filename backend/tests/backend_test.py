"""
Backend API tests for the Course Platform.
Covers: health, courses, testimonials, faqs, auth (register/otp/login/forgot/reset),
admin auth/dashboard/CRUD (courses, videos, users, payments, settings),
student flows (enrollments, library, progress), payment (mock mode),
authorization guards.
"""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://learn-hub-pro-23.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@example.com"
ADMIN_PASSWORD = "Admin@123"

# ----- Shared session and dynamic state -----
session = requests.Session()
session.headers.update({"Content-Type": "application/json"})

state = {}  # will hold tokens, ids, etc. across tests


# ------------------------- Health -------------------------
def test_health_root():
    r = session.get(f"{API}/")
    assert r.status_code == 200
    body = r.json()
    assert body.get("status") == "ok"
    assert body.get("service") == "course-platform-api"


# ------------------------- Public content -------------------------
def test_list_courses_has_four_seeded():
    r = session.get(f"{API}/courses")
    assert r.status_code == 200
    courses = r.json()
    assert isinstance(courses, list)
    titles = [c['title'] for c in courses]
    for expected in ["Full-Stack Web Mastery", "System Design Blueprint",
                     "AI Product Builder", "High-Ticket Sales Machine"]:
        assert expected in titles, f"Missing seeded course: {expected}"
    state['courses'] = courses
    state['course_id'] = courses[0]['id']


def test_get_course_populates_videos():
    course_id = state['course_id']
    r = session.get(f"{API}/courses/{course_id}")
    assert r.status_code == 200
    data = r.json()
    assert 'videos' in data
    assert isinstance(data['videos'], list)
    assert len(data['videos']) == 4
    assert data['total_lessons'] == 4


def test_get_course_not_found():
    r = session.get(f"{API}/courses/nonexistent-id-xyz")
    assert r.status_code == 404


def test_testimonials():
    r = session.get(f"{API}/testimonials")
    assert r.status_code == 200
    assert len(r.json()) >= 1


def test_faqs_sorted():
    r = session.get(f"{API}/faqs")
    assert r.status_code == 200
    faqs = r.json()
    assert len(faqs) >= 3
    orders = [f['order'] for f in faqs]
    assert orders == sorted(orders)


def test_public_settings_no_secrets():
    r = session.get(f"{API}/settings")
    assert r.status_code == 200
    body = r.json()
    assert 'smtp_password' not in body
    assert 'razorpay_key_secret' not in body


# ------------------------- Auth: Register / OTP / Login -------------------------
UNIQ = uuid.uuid4().hex[:8]
STUDENT_EMAIL = f"test_{UNIQ}@example.com"
STUDENT_MOBILE = f"9{UNIQ[:9]}"[:10].ljust(10, '9')
STUDENT_PASSWORD = "TestPass@123"


def test_register_password_mismatch():
    r = session.post(f"{API}/auth/register", json={
        "full_name": "Mismatch",
        "email": f"mm_{UNIQ}@example.com",
        "mobile": f"8{UNIQ[:9]}"[:10].ljust(10, '8'),
        "password": "abcdef",
        "confirm_password": "different",
    })
    assert r.status_code == 400


def test_register_success_returns_dev_otps():
    r = session.post(f"{API}/auth/register", json={
        "full_name": "Test Student",
        "email": STUDENT_EMAIL,
        "mobile": STUDENT_MOBILE,
        "password": STUDENT_PASSWORD,
        "confirm_password": STUDENT_PASSWORD,
    })
    assert r.status_code == 200, r.text
    data = r.json()
    assert 'user_id' in data
    assert 'dev_email_otp' in data
    assert 'dev_mobile_otp' in data
    assert len(data['dev_email_otp']) == 6
    state['user_id'] = data['user_id']
    state['email_otp'] = data['dev_email_otp']
    state['mobile_otp'] = data['dev_mobile_otp']


def test_register_duplicate_email():
    r = session.post(f"{API}/auth/register", json={
        "full_name": "Dup Email",
        "email": STUDENT_EMAIL,
        "mobile": f"7{UNIQ[:9]}"[:10].ljust(10, '7'),
        "password": STUDENT_PASSWORD,
        "confirm_password": STUDENT_PASSWORD,
    })
    assert r.status_code == 400


def test_register_duplicate_mobile():
    r = session.post(f"{API}/auth/register", json={
        "full_name": "Dup Mobile",
        "email": f"other_{UNIQ}@example.com",
        "mobile": STUDENT_MOBILE,
        "password": STUDENT_PASSWORD,
        "confirm_password": STUDENT_PASSWORD,
    })
    assert r.status_code == 400


def test_login_before_verification_forbidden():
    r = session.post(f"{API}/auth/login", json={
        "identifier": STUDENT_EMAIL,
        "password": STUDENT_PASSWORD,
    })
    assert r.status_code == 403


def test_verify_otp_wrong():
    r = session.post(f"{API}/auth/verify-otp", json={
        "user_id": state['user_id'],
        "email_otp": "000000",
        "mobile_otp": "000000",
    })
    assert r.status_code == 400


def test_verify_otp_success():
    r = session.post(f"{API}/auth/verify-otp", json={
        "user_id": state['user_id'],
        "email_otp": state['email_otp'],
        "mobile_otp": state['mobile_otp'],
    })
    assert r.status_code == 200, r.text
    data = r.json()
    assert 'token' in data
    assert data['user']['email'] == STUDENT_EMAIL
    state['token'] = data['token']


def test_login_with_email():
    r = session.post(f"{API}/auth/login", json={
        "identifier": STUDENT_EMAIL,
        "password": STUDENT_PASSWORD,
    })
    assert r.status_code == 200
    data = r.json()
    assert 'token' in data
    state['token'] = data['token']


def test_login_with_mobile():
    r = session.post(f"{API}/auth/login", json={
        "identifier": STUDENT_MOBILE,
        "password": STUDENT_PASSWORD,
    })
    assert r.status_code == 200


def test_login_wrong_password():
    r = session.post(f"{API}/auth/login", json={
        "identifier": STUDENT_EMAIL,
        "password": "wrongpassword",
    })
    assert r.status_code == 401


def test_auth_me_with_token():
    r = session.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {state['token']}"})
    assert r.status_code == 200
    assert r.json()['email'] == STUDENT_EMAIL


def test_forgot_and_reset_password_flow():
    r = session.post(f"{API}/auth/forgot-password", json={"identifier": STUDENT_EMAIL})
    assert r.status_code == 200
    data = r.json()
    assert 'dev_otp' in data
    reset_otp = data['dev_otp']
    uid = data['user_id']
    new_pass = "NewPass@456"
    r2 = session.post(f"{API}/auth/reset-password", json={
        "user_id": uid, "otp": reset_otp, "new_password": new_pass
    })
    assert r2.status_code == 200
    # login with new password
    r3 = session.post(f"{API}/auth/login", json={"identifier": STUDENT_EMAIL, "password": new_pass})
    assert r3.status_code == 200
    state['token'] = r3.json()['token']
    # restore to STUDENT_PASSWORD for downstream flows would need another OTP; keep new password
    global STUDENT_PASSWORD_CURRENT
    state['password'] = new_pass


# ------------------------- Admin -------------------------
def test_admin_login_success():
    r = session.post(f"{API}/admin/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    data = r.json()
    assert 'token' in data
    state['admin_token'] = data['token']


def test_admin_login_wrong():
    r = session.post(f"{API}/admin/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
    assert r.status_code == 401


def test_admin_dashboard():
    r = session.get(f"{API}/admin/dashboard",
                    headers={"Authorization": f"Bearer {state['admin_token']}"})
    assert r.status_code == 200
    data = r.json()
    for k in ['total_users', 'total_courses', 'total_sales', 'total_revenue',
              'recent_purchases', 'recent_users']:
        assert k in data
    assert data['total_courses'] >= 4


def test_non_admin_cannot_access_admin():
    r = session.get(f"{API}/admin/dashboard",
                    headers={"Authorization": f"Bearer {state['token']}"})
    assert r.status_code == 401


def test_admin_no_token_forbidden():
    r = session.get(f"{API}/admin/dashboard")
    assert r.status_code == 401


def test_my_endpoints_require_auth():
    r = session.get(f"{API}/my/enrollments")
    assert r.status_code == 401


# ------------------------- Admin CRUD: Courses -------------------------
def test_admin_course_crud():
    headers = {"Authorization": f"Bearer {state['admin_token']}"}
    payload = {
        "title": "TEST_Course_" + UNIQ,
        "short_description": "Short desc",
        "description": "Full description",
        "price": 999.0,
        "original_price": 1999.0,
        "thumbnail": "https://example.com/img.jpg",
    }
    r = session.post(f"{API}/admin/courses", json=payload, headers=headers)
    assert r.status_code == 200, r.text
    course = r.json()
    cid = course['id']
    assert course['title'] == payload['title']

    # update
    payload['title'] = "TEST_Course_Updated_" + UNIQ
    r2 = session.put(f"{API}/admin/courses/{cid}", json=payload, headers=headers)
    assert r2.status_code == 200
    assert r2.json()['title'] == payload['title']

    # delete
    r3 = session.delete(f"{API}/admin/courses/{cid}", headers=headers)
    assert r3.status_code == 200


# ------------------------- Admin CRUD: Videos -------------------------
def test_admin_video_crud():
    headers = {"Authorization": f"Bearer {state['admin_token']}"}
    course_id = state['course_id']
    payload = {
        "course_id": course_id,
        "title": "TEST_Video_" + UNIQ,
        "video_url": "https://www.youtube.com/embed/xyz",
        "duration": "05:00",
        "order": 99,
    }
    r = session.post(f"{API}/admin/videos", json=payload, headers=headers)
    assert r.status_code == 200, r.text
    vid = r.json()['id']

    r2 = session.get(f"{API}/admin/videos?course_id={course_id}", headers=headers)
    assert r2.status_code == 200
    assert any(v['id'] == vid for v in r2.json())

    payload['title'] = "TEST_Video_Updated_" + UNIQ
    r3 = session.put(f"{API}/admin/videos/{vid}", json=payload, headers=headers)
    assert r3.status_code == 200
    assert r3.json()['title'] == payload['title']

    r4 = session.delete(f"{API}/admin/videos/{vid}", headers=headers)
    assert r4.status_code == 200


# ------------------------- Admin: Users -------------------------
def test_admin_list_search_block_unblock_users():
    headers = {"Authorization": f"Bearer {state['admin_token']}"}
    r = session.get(f"{API}/admin/users", headers=headers)
    assert r.status_code == 200
    users = r.json()
    assert any(u['email'] == STUDENT_EMAIL for u in users)

    r2 = session.get(f"{API}/admin/users?q={STUDENT_EMAIL[:6]}", headers=headers)
    assert r2.status_code == 200
    assert any(u['email'] == STUDENT_EMAIL for u in r2.json())

    uid = next(u['id'] for u in users if u['email'] == STUDENT_EMAIL)
    state['student_id'] = uid

    rb = session.post(f"{API}/admin/users/{uid}/block", headers=headers)
    assert rb.status_code == 200

    # Blocked user cannot login (403)
    rl = session.post(f"{API}/auth/login", json={
        "identifier": STUDENT_EMAIL, "password": state['password']
    })
    assert rl.status_code == 403

    ru = session.post(f"{API}/admin/users/{uid}/unblock", headers=headers)
    assert ru.status_code == 200

    # After unblock login works again -> refresh token
    rl2 = session.post(f"{API}/auth/login", json={
        "identifier": STUDENT_EMAIL, "password": state['password']
    })
    assert rl2.status_code == 200
    state['token'] = rl2.json()['token']


# ------------------------- Payment (mock) + Enrollment + Library + Progress -------------------------
def test_payment_mock_flow_enrolls_user():
    headers = {"Authorization": f"Bearer {state['token']}"}
    course_id = state['course_id']

    r = session.post(f"{API}/payments/create-order",
                     json={"course_id": course_id}, headers=headers)
    assert r.status_code == 200, r.text
    order = r.json()
    assert order['mock_mode'] is True
    assert order['currency'] == 'INR'
    state['order_id'] = order['order_id']

    r2 = session.post(f"{API}/payments/verify", json={
        "course_id": course_id,
        "razorpay_order_id": order['order_id'],
        "razorpay_payment_id": "pay_mock_" + uuid.uuid4().hex[:10],
        "razorpay_signature": "",
    }, headers=headers)
    assert r2.status_code == 200
    assert r2.json()['success'] is True


def test_my_enrollments_contains_course():
    headers = {"Authorization": f"Bearer {state['token']}"}
    r = session.get(f"{API}/my/enrollments", headers=headers)
    assert r.status_code == 200
    enrolls = r.json()
    assert any(e['course_id'] == state['course_id'] for e in enrolls)


def test_library_returns_videos_and_progress():
    headers = {"Authorization": f"Bearer {state['token']}"}
    r = session.get(f"{API}/my/course/{state['course_id']}/library", headers=headers)
    assert r.status_code == 200
    data = r.json()
    assert data['total'] == 4
    assert data['completed'] == 0
    assert data['percent'] == 0
    state['video_id'] = data['videos'][0]['id']


def test_library_forbidden_when_not_enrolled():
    headers = {"Authorization": f"Bearer {state['token']}"}
    # find a course not enrolled
    other_course = next(c for c in state['courses'] if c['id'] != state['course_id'])
    r = session.get(f"{API}/my/course/{other_course['id']}/library", headers=headers)
    assert r.status_code == 403


def test_mark_progress_updates_percent():
    headers = {"Authorization": f"Bearer {state['token']}"}
    r = session.post(f"{API}/my/progress", json={
        "video_id": state['video_id'],
        "watched_seconds": 60,
        "completed": True,
    }, headers=headers)
    assert r.status_code == 200
    assert r.json()['completed'] is True

    r2 = session.get(f"{API}/my/course/{state['course_id']}/library", headers=headers)
    assert r2.status_code == 200
    data = r2.json()
    assert data['completed'] >= 1
    assert data['percent'] >= 25


# ------------------------- Admin Payments & Settings -------------------------
def test_admin_payments_lists_transaction():
    headers = {"Authorization": f"Bearer {state['admin_token']}"}
    r = session.get(f"{API}/admin/payments", headers=headers)
    assert r.status_code == 200
    txns = r.json()
    assert any(t.get('order_id') == state['order_id'] for t in txns)
    match = next(t for t in txns if t['order_id'] == state['order_id'])
    assert match.get('user') is not None
    assert match.get('course') is not None


def test_admin_update_settings():
    headers = {"Authorization": f"Bearer {state['admin_token']}"}
    r = session.put(f"{API}/admin/settings",
                    json={"site_name": "LearnStack QA", "theme_accent": "#FACC15"},
                    headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert body['site_name'] == 'LearnStack QA'


# ------------------------- Cleanup -------------------------
def test_zzz_cleanup_test_student():
    """Delete the test student we created."""
    headers = {"Authorization": f"Bearer {state['admin_token']}"}
    uid = state.get('student_id')
    if uid:
        r = session.delete(f"{API}/admin/users/{uid}", headers=headers)
        assert r.status_code == 200
