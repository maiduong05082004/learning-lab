"""Database seeding for the default demo architect profile and starter Knowledge Vault."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timedelta, timezone

from . import config
from .auth import DEMO_USER_EMAIL, hash_password
from .gamification import compute_level_progress


STARTER_QUESTIONS = [
    {
        "category": "SOLID Principles",
        "topic_tag": "SRP",
        "question": "Chữ 'S' trong SOLID đại diện cho nguyên lý nào và ý nghĩa của nó?",
        "hint": "Liên quan đến trách nhiệm của một Class.",
        "answer": "Single Responsibility Principle (SRP): Một class chỉ nên đảm nhận một trách nhiệm duy nhất và chỉ có một lý do để thay đổi.",
        "code_snippet": "class OrderCalculator { public function total(Order $order): int { ... } }",
        "options": [
            "Single Responsibility Principle — Mỗi class chỉ có một lý do để thay đổi",
            "Static Routing Pattern — Định tuyến tĩnh cho mọi Controller",
            "Service Registry Policy — Đăng ký toàn bộ class vào config",
            "Shared Resource Pool — Dùng chung một instance cho mọi request",
        ],
        "correct_index": 0,
        "difficulty": "beginner",
    },
    {
        "category": "SOLID Principles",
        "topic_tag": "OCP",
        "question": "Làm sao áp dụng Open/Closed Principle (OCP) khi thêm cổng thanh toán mới trong Laravel?",
        "hint": "Sử dụng Interface và đa hình thay vì sửa chuỗi if/else trong Service.",
        "answer": "Định nghĩa `PaymentGatewayInterface` với hàm `charge()`. Mỗi cổng thanh toán (VNPay, Momo, Stripe) implement interface này, giúp mở rộng dễ dàng mà không sửa code xử lý đơn hàng cũ.",
        "code_snippet": "interface PaymentGateway { public function charge(int $amount): PaymentResult; }",
        "options": [
            "Tạo PaymentGateway interface và bind implementation qua Service Container",
            "Thêm nhiều nhánh switch/case trực tiếp trong OrderController",
            "Copy nguyên Controller cũ thành PaymentV2Controller",
            "Dùng biến toàn cục $_SESSION['gateway'] để xử lý",
        ],
        "correct_index": 0,
        "difficulty": "intermediate",
    },
    {
        "category": "SOLID Principles",
        "topic_tag": "LSP",
        "question": "Vi phạm Liskov Substitution Principle (LSP) thường biểu hiện như thế nào trong PHP?",
        "hint": "Class con thay đổi hành vi mong đợi hoặc ném exception bất ngờ so với class cha.",
        "answer": "LSP bị vi phạm khi class con ghi đè phương thức của class cha nhưng ném `NotImplementedException`, thu hẹp kiểu đầu vào hoặc phá vỡ hợp đồng đầu ra khiến code gọi qua kiểu cha bị lỗi.",
        "code_snippet": "class ReadOnlyStorage extends Storage { public function save() { throw new LogicException(); } }",
        "options": [
            "Class con ném exception hoặc phá vỡ hợp đồng hành vi khi thay thế class cha",
            "Class con có nhiều phương thức private hơn class cha",
            "Class con nằm ở namespace khác với class cha",
            "Class cha là abstract class có constructor",
        ],
        "correct_index": 0,
        "difficulty": "intermediate",
    },
    {
        "category": "SOLID Principles",
        "topic_tag": "ISP",
        "question": "Interface Segregation Principle (ISP) khuyên chúng ta xử lý các Interface quá lớn như thế nào?",
        "hint": "Không ép class phải implement những method mà nó không dùng.",
        "answer": "Chia nhỏ Interface tổng quát thành nhiều Interface chuyên biệt theo vai trò (Role Interface), để mỗi class chỉ phụ thuộc vào đúng những phương thức nó thực sự cần.",
        "code_snippet": "interface CanExportCsv { public function toCsv(): string; }",
        "options": [
            "Tách Interface lớn thành các Interface nhỏ chuyên biệt theo nhu cầu client",
            "Gộp tất cả method vào một BaseInterface duy nhất cho dễ quản lý",
            "Loại bỏ hoàn toàn Interface và chỉ dùng trait",
            "Để trống thân hàm bằng return null ở các class không dùng",
        ],
        "correct_index": 0,
        "difficulty": "intermediate",
    },
    {
        "category": "SOLID Principles",
        "topic_tag": "DIP",
        "question": "Dependency Inversion Principle (DIP) yêu cầu tầng nghiệp vụ (High-level) và tầng hạ tầng (Low-level) phụ thuộc vào gì?",
        "hint": "Cả hai cùng hướng về một lớp trừu tượng chung.",
        "answer": "Cả module cấp cao và module cấp thấp đều nên phụ thuộc vào abstraction (Interface/Contract), không để tầng nghiệp vụ phụ thuộc trực tiếp vào chi tiết cụ thể như MySQL hay SMTP.",
        "code_snippet": "$this->app->bind(MailDriver::class, SesMailDriver::class);",
        "options": [
            "Cả hai cùng phụ thuộc vào Abstraction (Interface/Contract)",
            "Module cấp cao phải new trực tiếp class cấp thấp bên trong constructor",
            "Module cấp thấp phụ thuộc ngược vào Controller",
            "Chỉ phụ thuộc qua file helper toàn cục",
        ],
        "correct_index": 0,
        "difficulty": "advanced",
    },
    {
        "category": "PHP Basics",
        "topic_tag": "Visibility",
        "question": "Giải thích sự khác biệt giữa public, protected và private trong PHP?",
        "hint": "Phạm vi truy cập của thuộc tính và phương thức.",
        "answer": "`public` truy cập từ mọi nơi; `protected` truy cập trong chính class và các class kế thừa; `private` chỉ truy cập nội bộ trong class khai báo.",
        "code_snippet": "protected string $secretKey; private int $internalId;",
        "options": [
            "public: mọi nơi; protected: class & class con; private: chỉ trong class khai báo",
            "protected chỉ dùng cho hằng số; private dùng cho static",
            "private cho phép class con đọc nhưng không ghi",
            "public và protected hoàn toàn giống nhau",
        ],
        "correct_index": 0,
        "difficulty": "beginner",
    },
    {
        "category": "PHP Basics",
        "topic_tag": "PHP 8+",
        "question": "Constructor Property Promotion trong PHP 8 giúp ích gì cho code OOP?",
        "hint": "Khai báo và gán thuộc tính ngay trong danh sách tham số __construct.",
        "answer": "Cho phép khai báo visibility (`public/private/protected/readonly`) và kiểu dữ liệu ngay trong tham số `__construct`, giảm code boilerplate khi inject dependencies.",
        "code_snippet": "public function __construct(private readonly UserRepository $users) {}",
        "options": [
            "Khai báo và tự động gán thuộc tính ngay trong tham số __construct",
            "Tự động tạo getter/setter public cho mọi thuộc tính private",
            "Cho phép gọi constructor nhiều lần trên cùng một object",
            "Biến class thành Singleton tự động",
        ],
        "correct_index": 0,
        "difficulty": "beginner",
    },
    {
        "category": "PHP Basics",
        "topic_tag": "Trait vs Interface",
        "question": "Khi nào nên dùng Trait thay vì kế thừa (Inheritance) trong PHP?",
        "hint": "PHP chỉ hỗ trợ đơn kế thừa class.",
        "answer": "Dùng Trait khi muốn chia sẻ tập phương thức tái sử dụng ngang hàng (như `SoftDeletes`, `HasUuid`) giữa nhiều class không có quan hệ cha-con trực tiếp.",
        "code_snippet": "class Invoice extends Model { use HasFactory, SoftDeletes; }",
        "options": [
            "Khi cần tái sử dụng code ngang hàng giữa nhiều class không cùng cây kế thừa",
            "Khi muốn định nghĩa hợp đồng bắt buộc mà không có thân hàm",
            "Khi muốn khởi tạo trực tiếp đối tượng bằng `new MyTrait()`",
            "Trait thay thế hoàn toàn nhu cầu dùng Interface",
        ],
        "correct_index": 0,
        "difficulty": "intermediate",
    },
    {
        "category": "PHP Basics",
        "topic_tag": "Strict Types",
        "question": "`declare(strict_types=1);` ở đầu file PHP có tác dụng gì?",
        "hint": "Kiểm soát ép kiểu ngầm định (type juggling) khi truyền tham số/trả về.",
        "answer": "Bắt buộc kiểm tra đúng kiểu dữ liệu khi gọi hàm từ file đó (không tự ép `'123'` thành `123`), ném `TypeError` nếu sai kiểu.",
        "code_snippet": "<?php\ndeclare(strict_types=1);",
        "options": [
            "Tắt ép kiểu ngầm định ở lời gọi hàm trong file đó và báo TypeError khi sai kiểu",
            "Tự động chuyển mọi biến thành string",
            "Chỉ có tác dụng với câu lệnh SQL",
            "Áp dụng toàn cục cho tất cả file vendor chỉ bằng 1 file",
        ],
        "correct_index": 0,
        "difficulty": "intermediate",
    },
    {
        "category": "Laravel Advanced",
        "topic_tag": "Service Container",
        "question": "Làm thế nào Service Container trong Laravel hỗ trợ Dependency Injection?",
        "hint": "Tự động resolve dependencies qua constructor.",
        "answer": "Service Container sử dụng PHP Reflection API để kiểm tra type-hint của constructor/method, tự động khởi tạo hoặc lấy instance đã bind/singleton và truyền vào lúc runtime.",
        "code_snippet": "$this->app->singleton(MetricsClient::class, fn () => new MetricsClient(config('services.metrics')));",
        "options": [
            "Dùng Reflection API để tự động resolve các type-hint và inject implementation đã bind",
            "Quét thư mục app bằng cron mỗi phút để tạo file cache tĩnh",
            "Chỉ hoạt động khi viết facade static",
            "Yêu cầu khai báo mọi dependency trong file .env",
        ],
        "correct_index": 0,
        "difficulty": "advanced",
    },
    {
        "category": "Laravel Advanced",
        "topic_tag": "Eloquent ORM",
        "question": "Cách phát hiện và xử lý lỗi N+1 Query trong Laravel Eloquent?",
        "hint": "Dùng Eager Loading và bật `Model::preventLazyLoading()` ở môi trường dev.",
        "answer": "Sử dụng `with()` hoặc `load()` để Eager Load quan hệ chỉ trong 2 truy vấn, đồng thời bật `Model::preventLazyLoading(!app()->isProduction())` trong AppServiceProvider để phát hiện sớm.",
        "code_snippet": "Order::with(['customer', 'items.product'])->paginate(20);",
        "options": [
            "Dùng ::with() để Eager Load và preventLazyLoading() ở môi trường local",
            "Chuyển toàn bộ quan hệ thành raw string JSON",
            "Dùng DB::raw('SELECT *') bên trong vòng lặp foreach",
            "Tắt query log trong Telescope",
        ],
        "correct_index": 0,
        "difficulty": "intermediate",
    },
    {
        "category": "Laravel Advanced",
        "topic_tag": "Queue & Jobs",
        "question": "Tại sao nên đẩy tác vụ gửi email hoặc gọi AI API vào Laravel Queue (`ShouldQueue`)?",
        "hint": "Trải nghiệm người dùng (response time) và khả năng retry khi lỗi tạm thời.",
        "answer": "Queue giúp HTTP request trả phản hồi tức thì cho người dùng, xử lý bất đồng bộ ở background worker, hỗ trợ retry/backoff và kiểm soát tải hệ thống.",
        "code_snippet": "class AnalyzeNoteJob implements ShouldQueue { public int $tries = 3; }",
        "options": [
            "Giảm thời gian phản hồi HTTP, xử lý nền và hỗ trợ retry tự động khi lỗi",
            "Để trình duyệt tự chạy PHP ở phía client",
            "Vì Laravel không cho gửi email trong Controller",
            "Để lưu toàn bộ email vào localStorage",
        ],
        "correct_index": 0,
        "difficulty": "intermediate",
    },
    {
        "category": "Laravel Advanced",
        "topic_tag": "Lifecycle",
        "question": "Phân biệt `register()` và `boot()` trong một Laravel ServiceProvider?",
        "hint": "Thứ tự khởi tạo các service trong container.",
        "answer": "`register()` chỉ dùng để bind service vào Container (chưa chắc các service khác đã sẵn sàng). `boot()` chạy sau khi tất cả provider đã register xong, an toàn để đăng ký route, event, observer hoặc view composer.",
        "code_snippet": "public function register(): void { $this->app->bind(...); }\npublic function boot(): void { Gate::define(...); }",
        "options": [
            "register() chỉ bind vào Container; boot() chạy sau khi mọi provider đã đăng ký xong",
            "boot() luôn chạy trước register() ở mỗi request",
            "register() dùng để migrate database còn boot() dùng để build Vite",
            "Hai phương thức giống hệt nhau, chỉ khác tên gọi",
        ],
        "correct_index": 0,
        "difficulty": "advanced",
    },
    {
        "category": "Database & SQL",
        "topic_tag": "Indexing",
        "question": "Nguyên tắc chọn thứ tự cột trong Composite Index `(user_id, status, created_at)` là gì?",
        "hint": "Quy tắc tiền tố trái nhất (Leftmost Prefix Rule) và độ chọn lọc (selectivity).",
        "answer": "Đặt cột lọc bằng (`=`) có độ chọn lọc cao ở đầu (`user_id`, `status`), cột lọc khoảng (`>`, `BETWEEN`, `ORDER BY`) ở cuối (`created_at`) để tận dụng Leftmost Prefix của B-Tree.",
        "code_snippet": "CREATE INDEX idx_orders_user_status_date ON orders (user_id, status, created_at);",
        "options": [
            "Ưu tiên cột lọc bằng (=) trước, cột lọc khoảng/sắp xếp (range/ORDER BY) ở sau",
            "Luôn đặt cột kiểu TEXT dài nhất lên đầu tiên",
            "Thứ tự cột trong Composite Index không ảnh hưởng tới truy vấn",
            "Chỉ tạo Composite Index trên các cột NULL",
        ],
        "correct_index": 0,
        "difficulty": "advanced",
    },
    {
        "category": "OOP & Design Patterns",
        "topic_tag": "Strategy Pattern",
        "question": "Strategy Pattern giải quyết bài toán gì và khác gì với Factory Pattern?",
        "hint": "Hoán đổi thuật toán/hành vi lúc runtime vs đóng gói việc khởi tạo đối tượng.",
        "answer": "Strategy Pattern đóng gói một họ thuật toán có thể thay thế linh hoạt lúc runtime (ví dụ chiến lược tính phí vận chuyển); Factory Pattern tập trung vào việc tạo ra đúng instance mà không lộ logic khởi tạo.",
        "code_snippet": "class ShippingContext { public function __construct(private ShippingStrategy $strategy) {} }",
        "options": [
            "Strategy hoán đổi hành vi/thuật toán lúc runtime; Factory đóng gói logic khởi tạo đối tượng",
            "Strategy chỉ dùng cho database còn Factory chỉ dùng cho frontend",
            "Cả hai đều bắt buộc dùng kế thừa đa tầng thay vì composition",
            "Factory Pattern thay thế hoàn toàn Strategy Pattern",
        ],
        "correct_index": 0,
        "difficulty": "intermediate",
    },
]


def seed_demo_data(conn: sqlite3.Connection) -> None:
    """Ensure the demo user and starter Knowledge Vault exist outside production."""
    if config.ENV == "production":
        return

    existing = conn.execute("SELECT id FROM users WHERE email = ?", (DEMO_USER_EMAIL,)).fetchone()
    if existing:
        return

    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    today_str = now.date().isoformat()

    # 18,950 XP corresponds to Level 12 with 2,450 / 3,000 XP (82%)
    demo_xp = 18_950
    progress = compute_level_progress(demo_xp)

    cur = conn.execute(
        """
        INSERT INTO users (
            email, username, title, password_hash, avatar_url,
            xp, level, streak_days, last_study_date,
            daily_goal, reminder_time, reminder_enabled,
            preferred_topics, ai_provider, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            DEMO_USER_EMAIL,
            "Mai Dương",
            "Laravel Architect",
            hash_password("learninglab123"),
            "",
            demo_xp,
            progress.level,
            5,
            today_str,
            10,
            "20:00",
            1,
            json.dumps(["SOLID Principles", "PHP Basics", "Laravel Advanced"]),
            "builtin",
            now_iso,
        ),
    )
    user_id = cur.lastrowid

    for idx, q in enumerate(STARTER_QUESTIONS):
        # Mix mastered cards, upcoming reviews, and cards due immediately so Learn & Schedule feel alive
        if idx < 4:
            is_mastered = 1
            reps = 3
            interval = 12
            next_review = (now + timedelta(days=3 + idx)).isoformat()
            reviewed = 4
            correct = 4
        elif idx < 7:
            is_mastered = 0
            reps = 1
            interval = 1
            next_review = (now + timedelta(days=1)).isoformat()
            reviewed = 2
            correct = 2
        else:
            # Due right now for instant study
            is_mastered = 0
            reps = 0
            interval = 0
            next_review = (now - timedelta(minutes=30)).isoformat()
            reviewed = 0
            correct = 0

        conn.execute(
            """
            INSERT INTO questions (
                user_id, category, topic_tag, question, hint, answer, code_snippet,
                options_json, correct_index, difficulty, source_type, source_excerpt,
                is_mastered, times_reviewed, times_correct,
                repetitions, interval_days, ease_factor, next_review_at,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                q["category"],
                q["topic_tag"],
                q["question"],
                q["hint"],
                q["answer"],
                q["code_snippet"],
                json.dumps(q["options"], ensure_ascii=False),
                q["correct_index"],
                q["difficulty"],
                "seed",
                "",
                is_mastered,
                reviewed,
                correct,
                reps,
                interval,
                2.5,
                next_review,
                now_iso,
                now_iso,
            ),
        )

    # Seed recent study sessions across the past 5 days for Stats & History
    sessions = [
        ("quiz", "SOLID Principles", 5, 5, 125, 180, 0),
        ("flashcard", "Laravel Advanced", 6, 5, 110, 240, 1),
        ("due_review", "PHP Basics", 4, 4, 95, 150, 2),
        ("quiz", "Database & SQL", 5, 4, 90, 210, 3),
        ("flashcard", "SOLID Principles", 5, 5, 120, 165, 4),
    ]
    first_qid = conn.execute(
        "SELECT id FROM questions WHERE user_id = ? ORDER BY id LIMIT 1", (user_id,)
    ).fetchone()["id"]

    for mode, cat, total, correct, xp, dur, days_ago in sessions:
        dt = (now - timedelta(days=days_ago, hours=2)).isoformat()
        sc = conn.execute(
            """
            INSERT INTO study_sessions (
                user_id, mode, category, total_questions, correct_count, xp_earned, duration_seconds, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, mode, cat, total, correct, xp, dur, dt),
        )
        sid = sc.lastrowid
        for step in range(total):
            is_ok = 1 if step < correct else 0
            conn.execute(
                """
                INSERT INTO study_logs (
                    user_id, session_id, question_id, quality, is_correct, xp_earned, reviewed_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (user_id, sid, first_qid, 5 if is_ok else 2, is_ok, 25 if is_ok else 5, dt),
            )

    for code in ("first_step", "solid_craftsman", "streak_5", "vault_keeper"):
        conn.execute(
            "INSERT OR IGNORE INTO user_badges (user_id, badge_code, unlocked_at) VALUES (?, ?, ?)",
            (user_id, code, now_iso),
        )
