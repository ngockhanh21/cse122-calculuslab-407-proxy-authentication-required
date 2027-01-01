/*
 * CalculusLab — adapter Supabase cho toàn bộ dữ liệu ứng dụng.
 *
 * - Chuyển đổi camelCase (client) <-> snake_case (PostgreSQL) tại đúng một chỗ.
 * - Chỉ gửi các cột có thật trong supabase/schema.sql (whitelist), bỏ password,
 *   chuẩn hóa chuỗi rỗng thành NULL cho cột nullable và bỏ qua cột có default.
 * - Không chứa khóa bí mật: mọi thao tác đi qua anon key + RLS + Supabase Auth.
 * - Mọi hàm chỉ chạy khi cấu hình Supabase hợp lệ (CLSupabase.enabled()).
 */
window.CLSupabaseAdapter = (function () {
  const ALIASES = { "grading-submissions": "submissions" };

  const PROFILES_COLUMNS = [
    "id", "user_id", "username", "email", "full_name", "role", "status", "joined_at",
    "student_code", "class_name", "target_course_ids", "learning_goal", "learning_goal_label",
    "teacher_code", "department", "academic_title", "teaching_subjects", "admin_department",
    "invite_verified", "approved_at", "cancelled_at", "cancelled_reason", "created_at", "updated_at"
  ];
  const COURSES_COLUMNS = [
    "id", "code", "title", "short_title", "category", "teacher", "students", "lessons",
    "status", "semester", "description", "instructor_ids", "archived_at", "closed_at",
    "archive_reason", "created_at", "updated_at"
  ];
  const CHAPTERS_COLUMNS = [
    "id", "course_id", "sort_order", "order_index", "title", "description", "accent",
    "formula_short", "content", "status", "cancelled_at", "lesson_id", "topic",
    "created_at", "updated_at"
  ];
  const LESSONS_COLUMNS = [
    "id", "course_id", "chapter_id", "sort_order", "topic", "title", "description", "eyebrow",
    "goal", "hook", "concept", "visuals", "examples", "pitfalls", "exercises", "summary",
    "formula_short", "has_formula", "formula_origins", "real_life_applications",
    "created_at", "updated_at"
  ];
  const PRACTICE_QUESTIONS_COLUMNS = [
    "id", "topic", "topic_tag", "difficulty", "type", "points", "prompt", "formula",
    "options", "correct_index", "answer", "steps", "created_at", "updated_at"
  ];
  const EXAMS_COLUMNS = [
    "id", "title", "course", "course_id", "assignment_id", "class_code", "semester",
    "duration_sec", "question_count", "total_points", "score_per_question", "student_name",
    "student_code", "student_class", "status", "questions", "author_id", "duration_minutes",
    "max_attempts", "shuffle_questions", "show_result_mode", "open_at", "close_at", "pass_score",
    "published_at", "cancelled_at", "created_at", "updated_at"
  ];
  const ASSIGNMENTS_COLUMNS = [
    "id", "title", "subtitle", "type", "type_label", "course", "chapter", "question_count",
    "minutes", "due_at", "status", "course_id", "archived_at", "closed_at", "author_id",
    "instructions", "graphs", "attachments", "solution_steps", "hints", "solution_visibility",
    "max_score", "allowed_extensions", "max_file_size_mb", "allow_late", "published_at",
    "chapter_id", "exam_id", "created_at", "updated_at"
  ];
  const ASSIGNMENT_SUBMISSIONS_COLUMNS = [
    "id", "assignment_id", "student_id", "student_name", "files", "note", "status",
    "submitted_at", "late", "score", "feedback", "graded_by", "graded_at", "created_at", "updated_at"
  ];
  const SUBMISSIONS_COLUMNS = [
    "id", "name", "student_code", "class_code", "student_id", "submitted_at", "status",
    "score", "feedback", "question_title", "question_desc", "answer_text", "max_score",
    "type", "disabled_at", "disabled_reason", "course_id", "graded_by", "graded_at",
    "created_at", "updated_at"
  ];
  const LECTURES_COLUMNS = [
    "id", "title", "course", "chapter", "status", "content", "expression", "x_min", "x_max",
    "tangent", "tangent_at", "course_id", "author_id", "closed_at", "archived_at",
    "real_world_analogy", "common_traps", "concept_origin", "created_at", "updated_at"
  ];
  const CLASS_LECTURES_COLUMNS = [
    "id", "course_id", "author_id", "title", "summary", "body", "graphs", "attachments",
    "status", "published_at", "created_at", "updated_at"
  ];
  const QUESTION_BANK_COLUMNS = [
    "id", "content", "topic", "chapter", "type", "difficulty", "points", "options",
    "correct_index", "usage_count", "status", "archived_at", "solution", "hints", "steps",
    "course_id", "lesson_id", "answer", "author_id", "created_at", "updated_at"
  ];
  const FLASHCARDS_COLUMNS = ["id", "topic", "front", "back", "example", "created_at", "updated_at"];
  const NOTIFICATIONS_COLUMNS = [
    "id", "role", "title", "description", "time_label", "read", "course_id", "user_id",
    "created_by", "created_at", "updated_at"
  ];
  const STUDENT_PROGRESS_COLUMNS = [
    "user_id", "average", "average_delta", "completion_percent", "completed_lessons",
    "total_lessons", "exercises", "weekly_exercises", "study_hours", "goal_percent",
    "streak_days", "weekly_goal", "recent_scores", "recent_exams", "mastery",
    "created_at", "updated_at"
  ];
  const ANALYTICS_SNAPSHOTS_COLUMNS = [
    "id", "total_accounts", "account_growth", "total_courses", "course_breakdown",
    "total_enrollments", "enrollments_note", "completion_rate", "completion_growth",
    "monthly_enrollments", "report_range", "course_effectiveness", "created_at", "updated_at"
  ];
  const SYSTEM_CONFIG_COLUMNS = [
    "id", "system_name", "support_email", "timezone", "allow_registration", "maintenance_mode",
    "require_approval", "weak_student_score_threshold", "weak_student_missing_limit",
    "inactive_days_alert", "max_upload_size_mb", "allow_file_upload", "created_at", "updated_at"
  ];
  const DEMO_ACCOUNTS_COLUMNS = ["code", "role", "label"];
  const EXAM_ATTEMPTS_COLUMNS = [
    "id", "exam_id", "student_id", "answers", "flags", "question_order", "score", "max_score",
    "correct_count", "total_questions", "auto_graded", "status", "started_at", "expires_at",
    "submitted_at", "created_at", "updated_at"
  ];
  const LECTURE_QUESTIONS_COLUMNS = [
    "id", "lecture_id", "course_id", "student_id", "author_name", "body", "answer",
    "answered_by", "answered_at", "status", "created_at", "updated_at"
  ];
  const AUDIT_LOGS_COLUMNS = ["id", "actor_id", "actor_role", "action", "target_type", "target_id", "detail", "created_at"];
  const BROADCASTS_COLUMNS = [
    "id", "title", "message", "audience", "severity", "active", "created_by", "created_at", "updated_at"
  ];

  const PUBLIC_COLLECTIONS = new Set([
    "courses", "chapters", "lessons", "practiceQuestions", "exams", "assignments",
    "lectures", "classLectures", "flashcards", "demoAccounts", "systemConfig"
  ]);

  const TABLE_INFO = {};
  function defineTable(name, table, pk, columns, options) {
    const settings = options || {};
    const clientToDb = settings.overrides || {};
    const dbToClient = {};
    Object.keys(clientToDb).forEach(function (key) {
      dbToClient[clientToDb[key]] = key;
    });
    TABLE_INFO[name] = {
      name: name,
      table: table,
      pk: pk,
      columns: columns,
      columnSet: new Set(columns),
      clientToDb: clientToDb,
      dbToClient: dbToClient,
      mode: settings.mode || "array",
      omitOnRead: new Set(settings.omitOnRead || [])
    };
  }

  defineTable("accounts", "profiles", "id", PROFILES_COLUMNS, {
    overrides: { code: "username", name: "full_name" },
    omitOnRead: ["user_id"]
  });
  defineTable("courses", "courses", "id", COURSES_COLUMNS);
  defineTable("chapters", "chapters", "id", CHAPTERS_COLUMNS, { overrides: { order: "sort_order" } });
  defineTable("lessons", "lessons", "id", LESSONS_COLUMNS, { overrides: { order: "sort_order" } });
  defineTable("practiceQuestions", "practice_questions", "id", PRACTICE_QUESTIONS_COLUMNS);
  defineTable("exams", "exams", "id", EXAMS_COLUMNS);
  defineTable("assignments", "assignments", "id", ASSIGNMENTS_COLUMNS);
  defineTable("submissions", "submissions", "id", SUBMISSIONS_COLUMNS);
  defineTable("lectures", "lectures", "id", LECTURES_COLUMNS);
  defineTable("questionBank", "question_bank", "id", QUESTION_BANK_COLUMNS, { overrides: { usage: "usage_count" } });
  defineTable("flashcards", "flashcards", "id", FLASHCARDS_COLUMNS);
  defineTable("progress", "student_progress", "user_id", STUDENT_PROGRESS_COLUMNS, {
    mode: "object",
    omitOnRead: ["user_id", "created_at", "updated_at"]
  });
  defineTable("notifications", "notifications", "id", NOTIFICATIONS_COLUMNS, { overrides: { time: "time_label" } });
  defineTable("analytics", "analytics_snapshots", "id", ANALYTICS_SNAPSHOTS_COLUMNS, {
    mode: "object",
    omitOnRead: ["id", "created_at", "updated_at"]
  });
  defineTable("systemConfig", "system_config", "id", SYSTEM_CONFIG_COLUMNS, {
    mode: "object",
    omitOnRead: ["id", "created_at", "updated_at"]
  });
  defineTable("demoAccounts", "demo_accounts", "code", DEMO_ACCOUNTS_COLUMNS);
  defineTable("classLectures", "class_lectures", "id", CLASS_LECTURES_COLUMNS);
  defineTable("assignmentSubmissions", "assignment_submissions", "id", ASSIGNMENT_SUBMISSIONS_COLUMNS);
  defineTable("examAttempts", "exam_attempts", "id", EXAM_ATTEMPTS_COLUMNS);
  defineTable("lectureQuestions", "lecture_questions", "id", LECTURE_QUESTIONS_COLUMNS, {
    overrides: { question: "body", studentName: "author_name", repliedBy: "answered_by", repliedAt: "answered_at" }
  });
  defineTable("auditLogs", "audit_logs", "id", AUDIT_LOGS_COLUMNS);
  defineTable("broadcasts", "broadcasts", "id", BROADCASTS_COLUMNS);

  // ---------------------------------------------------------------------------
  // Chuẩn hóa kiểu dữ liệu theo cột PostgreSQL
  // ---------------------------------------------------------------------------
  const OMIT = { omit: true };
  const TIMESTAMP_NULLABLE = new Set([
    "approved_at", "cancelled_at", "archived_at", "closed_at", "open_at", "close_at",
    "published_at", "due_at", "submitted_at", "graded_at", "disabled_at", "started_at",
    "expires_at", "answered_at"
  ]);
  const TIMESTAMP_DEFAULT = new Set(["created_at", "updated_at", "joined_at"]);
  const JSON_DEFAULT = new Set([
    "instructor_ids", "hook", "concept", "visuals", "examples", "pitfalls", "exercises",
    "summary", "formula_origins", "real_life_applications", "options", "steps", "questions",
    "graphs", "attachments", "solution_steps", "hints", "allowed_extensions", "files",
    "real_world_analogy", "common_traps", "concept_origin", "target_course_ids",
    "teaching_subjects", "weekly_goal", "recent_scores", "recent_exams", "mastery",
    "monthly_enrollments", "course_effectiveness", "answers", "flags", "question_order"
  ]);
  const BOOLEAN_NOT_NULL = new Set([
    "invite_verified", "allow_late", "shuffle_questions", "read", "allow_file_upload",
    "allow_registration", "maintenance_mode", "require_approval", "tangent", "has_formula",
    "active", "auto_graded", "late"
  ]);
  const FK_NULLABLE = new Set([
    "author_id", "student_id", "graded_by", "user_id", "created_by", "actor_id", "answered_by",
    "course_id", "chapter_id"
  ]);
  const NUMERIC_COLUMNS = {
    courses: ["students", "lessons"],
    chapters: ["sort_order", "order_index"],
    lessons: ["sort_order"],
    practice_questions: ["points", "correct_index"],
    exams: ["duration_sec", "question_count", "total_points", "score_per_question", "duration_minutes", "max_attempts", "pass_score"],
    assignments: ["question_count", "minutes", "max_score", "max_file_size_mb"],
    assignment_submissions: ["score"],
    submissions: ["score", "max_score"],
    lectures: ["x_min", "x_max", "tangent_at"],
    question_bank: ["points", "correct_index", "usage_count"],
    student_progress: ["average", "average_delta", "completion_percent", "completed_lessons", "total_lessons", "exercises", "weekly_exercises", "study_hours", "goal_percent", "streak_days"],
    analytics_snapshots: ["total_accounts", "total_courses", "total_enrollments", "completion_rate"],
    system_config: ["weak_student_score_threshold", "weak_student_missing_limit", "inactive_days_alert", "max_upload_size_mb"],
    exam_attempts: ["score", "max_score", "correct_count", "total_questions"]
  };
  const NUMERIC_NULLABLE = {
    exams: new Set(["duration_sec", "question_count", "total_points", "score_per_question", "duration_minutes", "pass_score"]),
    assignments: new Set(["question_count", "minutes"]),
    assignment_submissions: new Set(["score"]),
    submissions: new Set(["score"]),
    lectures: new Set(["x_min", "x_max", "tangent_at"]),
    practice_questions: new Set(["correct_index"]),
    question_bank: new Set(["correct_index"]),
    exam_attempts: new Set(["score", "max_score", "correct_count", "total_questions"]),
    student_progress: new Set(["average", "average_delta", "completion_percent", "completed_lessons", "total_lessons", "exercises", "weekly_exercises", "study_hours", "goal_percent", "streak_days"]),
    analytics_snapshots: new Set(["total_accounts", "total_courses", "total_enrollments", "completion_rate"])
  };

  function isJsonDefaultColumn(table, col) {
    if (JSON_DEFAULT.has(col)) {
      return true;
    }
    return table === "chapters" && col === "content";
  }

  function sanitizeColumn(table, col, value) {
    if (value === undefined) {
      return OMIT;
    }
    if (TIMESTAMP_NULLABLE.has(col)) {
      if (value === null || value === "") {
        return null;
      }
      return value;
    }
    if (TIMESTAMP_DEFAULT.has(col)) {
      if (value === null || value === "") {
        return OMIT;
      }
      return value;
    }
    if (isJsonDefaultColumn(table, col)) {
      if (value === null || value === "") {
        return OMIT;
      }
      return value;
    }
    if (BOOLEAN_NOT_NULL.has(col)) {
      if (value === null || value === "") {
        return false;
      }
      return Boolean(value);
    }
    const numericColumns = NUMERIC_COLUMNS[table] || [];
    if (numericColumns.indexOf(col) !== -1) {
      const nullable = Boolean(NUMERIC_NULLABLE[table] && NUMERIC_NULLABLE[table].has(col));
      if (value === null || value === "") {
        return nullable ? null : OMIT;
      }
      const num = typeof value === "number" ? value : Number(value);
      if (!Number.isFinite(num)) {
        return nullable ? null : OMIT;
      }
      return num;
    }
    if (FK_NULLABLE.has(col)) {
      if (value === null || value === "") {
        return null;
      }
      return value;
    }
    if (table === "assignment_submissions" && col === "feedback") {
      if (value === null || value === "") {
        return null;
      }
      return value;
    }
    if (table === "profiles" && col === "username") {
      if (value === null || value === "") {
        return OMIT;
      }
      return value;
    }
    return value;
  }

  // ---------------------------------------------------------------------------
  // Ánh xạ trường client <-> cột SQL
  // ---------------------------------------------------------------------------
  function toDbField(table, clientKey) {
    const info = TABLE_INFO[table];
    if (info && Object.prototype.hasOwnProperty.call(info.clientToDb, clientKey)) {
      return info.clientToDb[clientKey];
    }
    return String(clientKey).replace(/[A-Z]/g, function (letter) {
      return "_" + letter.toLowerCase();
    });
  }

  function fromDbField(table, column) {
    const info = TABLE_INFO[table];
    if (info && Object.prototype.hasOwnProperty.call(info.dbToClient, column)) {
      return info.dbToClient[column];
    }
    return String(column).replace(/_([a-z0-9])/g, function (_, letter) {
      return letter.toUpperCase();
    });
  }

  function mapRowToClient(table, row) {
    const info = TABLE_INFO[table];
    const out = {};
    if (!row || typeof row !== "object") {
      return out;
    }
    info.columns.forEach(function (column) {
      if (info.omitOnRead.has(column)) {
        return;
      }
      if (!Object.prototype.hasOwnProperty.call(row, column)) {
        return;
      }
      out[fromDbField(table, column)] = row[column];
    });
    return out;
  }

  function mapClientToRow(table, record) {
    const info = TABLE_INFO[table];
    const row = {};
    Object.keys(record || {}).forEach(function (clientKey) {
      if (clientKey === "password") {
        return;
      }
      const column = toDbField(table, clientKey);
      if ((table === "accounts" || table === "profiles") && column === "user_id") {
        return;
      }
      if (!info.columnSet.has(column)) {
        return;
      }
      const value = sanitizeColumn(info.table, column, record[clientKey]);
      if (value !== OMIT) {
        row[column] = value;
      }
    });
    return row;
  }

  // ---------------------------------------------------------------------------
  // Phiên / tài khoản hiện tại (đọc từ bản cache localStorage do auth.js ghi)
  // ---------------------------------------------------------------------------
  function currentSession() {
    const session = CLStore.read("session", null);
    return session && typeof session === "object" ? session : null;
  }

  function currentProfileId() {
    const session = currentSession();
    return session && session.userId ? String(session.userId) : "";
  }

  function currentRole() {
    const session = currentSession();
    return session && session.role ? String(session.role) : "";
  }

  function isActiveStatus(status) {
    return status === "active" || status === "approved";
  }

  function mapProfileRow(row) {
    const account = mapRowToClient("accounts", row);
    account.name = row.full_name || row.username || "";
    account.code = row.username || "";
    return account;
  }

  function enabled() {
    return Boolean(window.CLSupabase && typeof window.CLSupabase.enabled === "function" && window.CLSupabase.enabled() && window.CLSupabaseConfig && window.CLSupabaseConfig.isConfigured());
  }

  function requireEnabled() {
    if (!enabled()) {
      throw new Error("Supabase chưa được bật hoặc cấu hình chưa hợp lệ.");
    }
  }

  function normalizeCollection(name) {
    const key = ALIASES[name] || name;
    if (!TABLE_INFO[key]) {
      throw new Error("Bảng dữ liệu không được hỗ trợ: " + name);
    }
    return key;
  }

  function clientPkField(collection) {
    return collection === "demoAccounts" ? "code" : "id";
  }

  function existsLocally(collection, pkValue) {
    const field = clientPkField(collection);
    const keys = collection === "submissions" ? ["submissions", "grading-submissions"] : [collection];
    return keys.some(function (key) {
      const raw = CLStore.read(key, null);
      return Array.isArray(raw) && raw.some(function (item) {
        return item && String(item[field]) === String(pkValue);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Đọc toàn bộ dữ liệu (RLS quyết định phạm vi nhìn thấy)
  // ---------------------------------------------------------------------------
  async function loadAll() {
    const session = await CLSupabase.getSession();
    const supabaseClient = await CLSupabase.client();
    const hasSession = Boolean(session && session.user);
    const names = Object.keys(TABLE_INFO);
    const results = await Promise.all(names.map(function (name) {
      const info = TABLE_INFO[name];
      if (!hasSession && !PUBLIC_COLLECTIONS.has(name)) {
        return Promise.resolve({ name: name, rows: null });
      }
      return supabaseClient.from(info.table).select("*").then(function (response) {
        if (response && response.error) {
          return { name: name, rows: null, error: response.error };
        }
        if (!response || !Array.isArray(response.data)) {
          return { name: name, rows: null, error: new Error("Phản hồi rỗng từ Supabase") };
        }
        return { name: name, rows: response.data };
      }).catch(function (error) {
        return { name: name, rows: null, error: error || new Error("Lỗi không xác định") };
      });
    }));
    // Một bảng lỗi (mất mạng, dự án bị pause, thiếu bảng/thiếu quyền) thì KHÔNG áp dụng dữ liệu
    // dở dang lên giao diện (tránh xóa trắng dữ liệu đang hiển thị); ném lỗi để data-source
    // giữ dữ liệu cũ / báo mất kết nối / chuyển fallback.
    const failed = results.find(function (entry) { return entry && entry.error; });
    if (failed) {
      let reason = failed.error && failed.error.message ? failed.error.message : "không đọc được bảng " + failed.name;
      try {
        reason = CLSupabase.translateError(failed.error);
      } catch (error) {
        // dùng thông điệp gốc
      }
      throw new Error("Không tải được dữ liệu Supabase (" + failed.name + "): " + reason);
    }
    const rowsByCollection = {};
    results.forEach(function (entry) {
      rowsByCollection[entry.name] = entry.rows;
    });
    const data = {};
    names.forEach(function (name) {
      const info = TABLE_INFO[name];
      const rows = rowsByCollection[name];
      if (info.mode === "object") {
        if (!Array.isArray(rows) || !rows.length) {
          data[name] = {};
          return;
        }
        let selected = rows[0];
        if (name === "progress") {
          const me = currentProfileId();
          selected = rows.find(function (row) { return me && String(row.user_id) === me; }) || rows[0];
        } else if (name === "analytics") {
          selected = rows.find(function (row) { return row.id === "global"; }) || rows[0];
        } else if (name === "systemConfig") {
          selected = rows.find(function (row) { return Number(row.id) === 1; }) || rows[0];
        }
        data[name] = mapRowToClient(name, selected || {});
      } else {
        const list = Array.isArray(rows) ? rows : [];
        data[name] = list.map(function (row) {
          return name === "accounts" ? mapProfileRow(row) : mapRowToClient(name, row);
        });
      }
    });
    return data;
  }

  // ---------------------------------------------------------------------------
  // Ghi dữ liệu
  // ---------------------------------------------------------------------------
  async function writeRow(info, row, exists) {
    const supabaseClient = await CLSupabase.client();
    const pk = info.pk;
    let response;
    if (exists) {
      response = await supabaseClient.from(info.table).update(row).eq(pk, row[pk]).select("*");
    } else {
      response = await supabaseClient.from(info.table).upsert(row, { onConflict: pk }).select("*");
    }
    if (response && response.error) {
      throw CLSupabase.translateError(response.error);
    }
    const list = response ? response.data : null;
    const saved = Array.isArray(list) ? list[0] : list;
    if (!saved) {
      throw new Error("Supabase không trả về bản ghi đã lưu. Tài khoản có thể không đủ quyền (RLS) hoặc bản ghi không còn tồn tại.");
    }
    return saved;
  }

  const SELF_PROFILE_COLUMNS = [
    "full_name", "student_code", "class_name", "target_course_ids", "learning_goal",
    "learning_goal_label", "teacher_code", "department", "academic_title",
    "teaching_subjects", "admin_department"
  ];
  const ADMIN_PROFILE_EXCLUDED = ["id", "user_id", "created_at", "updated_at"];
  const SYSTEM_CONFIG_WRITABLE = SYSTEM_CONFIG_COLUMNS.filter(function (column) {
    return column !== "id" && column !== "created_at" && column !== "updated_at";
  });
  const OWNER_COLUMNS = {
    lectures: "author_id",
    class_lectures: "author_id",
    assignments: "author_id",
    exams: "author_id",
    question_bank: "author_id",
    notifications: "created_by",
    broadcasts: "created_by",
    audit_logs: "actor_id"
  };

  async function saveAccount(record, remove) {
    const supabaseClient = await CLSupabase.client();
    const id = record.id;
    if (!id) {
      throw new Error("Thiếu mã tài khoản cần lưu.");
    }
    if (remove) {
      const response = await supabaseClient.from("profiles").delete().eq("id", id);
      if (response && response.error) {
        throw CLSupabase.translateError(response.error);
      }
      return record;
    }
    const me = currentProfileId();
    const cachedList = CLStore.read("accounts", []);
    const cached = Array.isArray(cachedList) ? cachedList.find(function (item) {
      return item && String(item.id) === String(id);
    }) : null;
    if (record.email !== undefined && cached && String(record.email || "").trim().toLowerCase() !== String(cached.email || "").trim().toLowerCase()) {
      throw new Error("Đổi email đăng nhập chưa được hỗ trợ ở chế độ Supabase. Vui lòng giữ nguyên email hiện tại.");
    }
    const isSelf = String(id) === me;
    const row = {};
    if (isSelf) {
      SELF_PROFILE_COLUMNS.forEach(function (column) {
        const clientKey = fromDbField("accounts", column);
        if (!Object.prototype.hasOwnProperty.call(record, clientKey)) {
          return;
        }
        const value = sanitizeColumn("profiles", column, record[clientKey]);
        if (value !== OMIT) {
          row[column] = value;
        }
      });
    } else {
      const full = mapClientToRow("accounts", record);
      Object.keys(full).forEach(function (column) {
        if (ADMIN_PROFILE_EXCLUDED.indexOf(column) !== -1) {
          return;
        }
        row[column] = full[column];
      });
    }
    if (!Object.keys(row).length) {
      throw new Error("Không có trường thông tin hợp lệ để cập nhật hồ sơ.");
    }
    const response = await supabaseClient.from("profiles").update(row).eq("id", id).select("*");
    if (response && response.error) {
      throw CLSupabase.translateError(response.error);
    }
    const list = response ? response.data : null;
    const saved = Array.isArray(list) ? list[0] : list;
    if (!saved) {
      throw new Error("Không cập nhật được hồ sơ (có thể do phân quyền RLS hoặc tài khoản không còn tồn tại).");
    }
    return mapProfileRow(saved);
  }

  async function saveSystemConfig(record) {
    const inviteCode = record && typeof record.adminInviteCode === "string" ? record.adminInviteCode.trim() : "";
    if (inviteCode) {
      await setAdminInviteCode(inviteCode);
    }
    const row = {};
    SYSTEM_CONFIG_WRITABLE.forEach(function (column) {
      const clientKey = fromDbField("systemConfig", column);
      if (!Object.prototype.hasOwnProperty.call(record || {}, clientKey)) {
        return;
      }
      const value = sanitizeColumn("system_config", column, record[clientKey]);
      if (value !== OMIT) {
        row[column] = value;
      }
    });
    const supabaseClient = await CLSupabase.client();
    let selected = null;
    if (Object.keys(row).length) {
      const response = await supabaseClient.from("system_config").update(row).eq("id", 1).select("*");
      if (response && response.error) {
        throw CLSupabase.translateError(response.error);
      }
      selected = Array.isArray(response.data) ? response.data[0] : response.data;
      if (!selected) {
        throw new Error("Không lưu được cấu hình hệ thống (RLS chỉ cho phép quản trị viên).");
      }
    } else {
      const response = await supabaseClient.from("system_config").select("*").eq("id", 1).maybeSingle();
      if (response && response.error) {
        throw CLSupabase.translateError(response.error);
      }
      selected = response ? response.data : null;
    }
    return mapRowToClient("systemConfig", selected || {});
  }

  async function saveNotifications(record, remove, exists, row) {
    const supabaseClient = await CLSupabase.client();
    if (remove) {
      if (!row.id) {
        throw new Error("Thiếu mã thông báo cần xóa.");
      }
      const response = await supabaseClient.from("notifications").delete().eq("id", row.id);
      if (response && response.error) {
        throw CLSupabase.translateError(response.error);
      }
      return record;
    }
    const me = currentProfileId();
    const role = currentRole();
    const isRecipientOnly = exists && record.userId && String(record.userId) === me &&
      String(record.createdBy || "") !== me && role !== "admin";
    if (isRecipientOnly) {
      const read = Boolean(record.read);
      const response = await supabaseClient.from("notifications").update({ read: read }).eq("id", record.id);
      if (response && response.error) {
        throw CLSupabase.translateError(response.error);
      }
      return Object.assign({}, record, { read: read });
    }
    if (!row.created_by) {
      row.created_by = me || null;
    }
    if (!row.id) {
      throw new Error("Thiếu mã thông báo cần lưu.");
    }
    const saved = await writeRow(TABLE_INFO.notifications, row, exists);
    return mapRowToClient("notifications", saved);
  }

  async function saveRecord(rawName, record, remove) {
    requireEnabled();
    const source = record && typeof record === "object" ? record : {};
    const name = normalizeCollection(rawName);
    const info = TABLE_INFO[name];
    if (name === "accounts") {
      return saveAccount(source, remove === true);
    }
    if (name === "systemConfig") {
      return saveSystemConfig(source);
    }
    if (name === "progress" || name === "analytics" || name === "demoAccounts") {
      throw new Error("Ghi trực tiếp bảng " + name + " chưa được hỗ trợ từ trình duyệt.");
    }
    if (name === "notifications") {
      const notificationRow = mapClientToRow("notifications", source);
      const notificationPk = source.id;
      return saveNotifications(source, remove === true, existsLocally(name, notificationPk), notificationRow);
    }
    const row = mapClientToRow(name, source);
    const ownerColumn = OWNER_COLUMNS[info.table];
    if (ownerColumn && !row[ownerColumn]) {
      const me = currentProfileId();
      if (me) {
        row[ownerColumn] = me;
      }
    }
    if (name === "lectureQuestions" && row.answer && row.answered_by) {
      row.status = "answered";
      if (!row.answered_at) {
        row.answered_at = new Date().toISOString();
      }
    }
    const pkValue = row[info.pk];
    if (remove) {
      if (pkValue === undefined || pkValue === null || pkValue === "") {
        throw new Error("Thiếu khóa chính để xóa bản ghi.");
      }
      const supabaseClient = await CLSupabase.client();
      const response = await supabaseClient.from(info.table).delete().eq(info.pk, pkValue);
      if (response && response.error) {
        throw CLSupabase.translateError(response.error);
      }
      return source;
    }
    if (pkValue === undefined || pkValue === null || pkValue === "") {
      throw new Error("Thiếu khóa chính để lưu bản ghi.");
    }
    const exists = existsLocally(name, pkValue);
    const saved = await writeRow(info, row, exists);
    return mapRowToClient(name, saved);
  }

  async function saveOwnedCollection(rawName, items, courseIds) {
    requireEnabled();
    const name = normalizeCollection(rawName);
    const info = TABLE_INFO[name];
    if (info.mode === "object" || name === "accounts") {
      throw new Error("Bộ sưu tập " + rawName + " không hỗ trợ ghi hàng loạt.");
    }
    const list = Array.isArray(items) ? items : [];
    const pkField = clientPkField(name);
    const raw = CLStore.read(rawName, null);
    const previous = Array.isArray(raw) ? raw : (CLStore.read(name, []) || []);
    const previousById = new Map();
    previous.forEach(function (item) {
      if (item && item[pkField] !== undefined) {
        previousById.set(String(item[pkField]), item);
      }
    });
    const nextIds = new Set(list.map(function (item) { return item ? String(item[pkField]) : ""; }));
    for (let index = 0; index < list.length; index += 1) {
      const item = list[index];
      if (!item || item[pkField] === undefined) {
        continue;
      }
      const before = previousById.get(String(item[pkField]));
      if (!before || JSON.stringify(before) !== JSON.stringify(item)) {
        await saveRecord(name, item, false);
      }
    }
    for (let index = 0; index < previous.length; index += 1) {
      const item = previous[index];
      if (item && item[pkField] !== undefined && !nextIds.has(String(item[pkField]))) {
        await saveRecord(name, item, true);
      }
    }
    return list;
  }

  // ---------------------------------------------------------------------------
  // Xác thực
  // ---------------------------------------------------------------------------
  async function safeSignOut() {
    try {
      await CLSupabase.signOut();
    } catch (error) {
      return false;
    }
    return true;
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  }

  async function fetchProfileRowByAuthId(authUserId) {
    const supabaseClient = await CLSupabase.client();
    const response = await supabaseClient.from("profiles").select("*").eq("user_id", authUserId).maybeSingle();
    if (response && response.error) {
      throw CLSupabase.translateError(response.error);
    }
    return response ? response.data : null;
  }

  async function waitForProfile(authUserId) {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const row = await fetchProfileRowByAuthId(authUserId);
      if (row) {
        return row;
      }
      if (attempt < 3) {
        await wait(350);
      }
    }
    return null;
  }

  async function init() {
    requireEnabled();
    const session = await CLSupabase.getSession();
    const existing = CLStore.read("session", null);
    if (!session || !session.user) {
      if (existing) {
        CLStore.remove("session");
      }
      return { session: null, account: null };
    }
    let row;
    try {
      row = await fetchProfileRowByAuthId(session.user.id);
    } catch (error) {
      throw error;
    }
    if (!row) {
      await safeSignOut();
      if (existing) {
        CLStore.remove("session");
      }
      return { session: null, account: null };
    }
    const account = mapProfileRow(row);
    if (!isActiveStatus(account.status)) {
      await safeSignOut();
      if (existing) {
        CLStore.remove("session");
      }
      return { session: null, account: null };
    }
    CLStore.write("session", {
      userId: account.id,
      role: account.role,
      loginAt: existing && existing.loginAt ? existing.loginAt : new Date().toISOString()
    });
    return { session: session, account: account };
  }

  async function login(credentials) {
    requireEnabled();
    const identifier = String(credentials && credentials.identifier || "").trim();
    const password = String(credentials && credentials.password || "");
    const wantedRole = credentials && credentials.role ? String(credentials.role) : "";
    if (!identifier || !password) {
      return {
        ok: false,
        code: "credentials",
        message: "Vui lòng nhập đầy đủ tên đăng nhập/email và mật khẩu."
      };
    }
    let email = "";
    try {
      if (identifier.indexOf("@") !== -1) {
        email = identifier.toLowerCase();
      } else {
        const resolved = await CLSupabase.rpc("resolve_login_email", { p_identifier: identifier });
        email = resolved ? String(resolved).trim().toLowerCase() : "";
        if (!email) {
          const cfg = CLSupabase.config();
          const slug = identifier.toLowerCase().replace(/[^a-z0-9._-]/g, "");
          if (slug) {
            email = slug + "@" + (cfg.usernameEmailDomain || "calculuslab.edu.vn");
          }
        }
      }
    } catch (error) {
      return {
        ok: false,
        code: "network",
        message: error && error.message ? error.message : "Không tra cứu được tài khoản trên Supabase. Vui lòng thử lại."
      };
    }
    if (!email) {
      return {
        ok: false,
        code: "credentials",
        message: "Thông tin đăng nhập chưa đúng. Vui lòng kiểm tra lại tên đăng nhập hoặc email và mật khẩu."
      };
    }
    let auth;
    try {
      auth = await CLSupabase.signInWithPassword(email, password);
    } catch (error) {
      return {
        ok: false,
        code: "credentials",
        message: error && error.message ? error.message : "Thông tin đăng nhập chưa đúng."
      };
    }
    if (!auth || !auth.user) {
      return {
        ok: false,
        code: "credentials",
        message: "Thông tin đăng nhập chưa đúng. Vui lòng kiểm tra lại tên đăng nhập hoặc email và mật khẩu."
      };
    }
    let row;
    try {
      row = await fetchProfileRowByAuthId(auth.user.id);
    } catch (error) {
      await safeSignOut();
      return {
        ok: false,
        code: "profile",
        message: error && error.message ? error.message : "Không đọc được hồ sơ tài khoản trên Supabase."
      };
    }
    if (!row) {
      await safeSignOut();
      return {
        ok: false,
        code: "profile",
        message: "Tài khoản đã xác thực nhưng chưa có hồ sơ trong bảng profiles. Vui lòng liên hệ quản trị viên."
      };
    }
    const account = mapProfileRow(row);
    if (wantedRole && account.role !== wantedRole) {
      await safeSignOut();
      return {
        ok: false,
        code: "role",
        accountRole: account.role,
        message: "Tài khoản này không thuộc vai trò đã chọn. Hãy chọn đúng vai trò rồi thử lại."
      };
    }
    if (account.status === "pending") {
      await safeSignOut();
      return {
        ok: false,
        code: "pending",
        message: "Hồ sơ " + (account.role === "teacher" ? "giáo viên" : account.role === "admin" ? "quản trị viên" : "học sinh") +
          " của " + account.name + " đang ở trạng thái Chờ duyệt. Quản trị viên chưa phê duyệt nên bạn chưa thể đăng nhập; vui lòng thử lại sau."
      };
    }
    if (!isActiveStatus(account.status)) {
      await safeSignOut();
      const reason = account.cancelledReason ? " Lý do: " + account.cancelledReason : "";
      return {
        ok: false,
        code: "cancelled",
        message: "Tài khoản " + account.name + " đã bị hủy hoặc từ chối phê duyệt." + reason +
          " Vui lòng liên hệ quản trị viên để được xem xét lại."
      };
    }
    return {
      ok: true,
      account: account,
      session: {
        userId: account.id,
        role: account.role,
        loginAt: new Date().toISOString()
      }
    };
  }

  async function signUp(payload) {
    requireEnabled();
    const data = payload || {};
    const email = String(data.email || "").trim().toLowerCase();
    const password = String(data.password || "");
    const metadata = data.metadata && typeof data.metadata === "object" ? data.metadata : {};
    const cleanMeta = {};
    [
      "username", "role", "full_name", "student_code", "class_name", "target_course_ids",
      "learning_goal", "learning_goal_label", "teacher_code", "department", "academic_title",
      "teaching_subjects", "admin_department", "invite_code"
    ].forEach(function (key) {
      if (metadata[key] !== undefined && metadata[key] !== null) {
        cleanMeta[key] = metadata[key];
      }
    });
    const result = await CLSupabase.signUp(email, password, cleanMeta);
    let account = null;
    if (result && result.session && result.user) {
      try {
        const row = await waitForProfile(result.user.id);
        account = row ? mapProfileRow(row) : null;
      } catch (error) {
        account = null;
      }
    }
    return {
      ok: true,
      user: result ? result.user || null : null,
      session: result ? result.session || null : null,
      account: account
    };
  }

  async function logout() {
    if (!enabled()) {
      return true;
    }
    await safeSignOut();
    return true;
  }

  async function updatePassword(newPassword) {
    requireEnabled();
    await CLSupabase.updatePassword(String(newPassword || ""));
    return true;
  }

  async function verifyAdminInviteCode(code) {
    requireEnabled();
    const result = await CLSupabase.rpc("verify_admin_invite_code", { p_code: String(code || "") });
    return result === true;
  }

  async function setAdminInviteCode(code) {
    requireEnabled();
    const value = String(code || "").trim();
    if (!value) {
      throw new Error("Mã mời quản trị không được để trống.");
    }
    await CLSupabase.rpc("set_admin_invite_code", { p_code: value });
    return true;
  }

  // ---------------------------------------------------------------------------
  // Kho tệp Supabase Storage (bucket private, Signed URL ngắn hạn)
  // ---------------------------------------------------------------------------
  const FILE_META_KEY = "file-meta";
  const SIGNED_URL_TTL = 120;
  const MIME_BY_EXTENSION = {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    txt: "text/plain",
    zip: "application/zip"
  };
  const blobCache = new Map();

  function mimeForExtension(extension) {
    return MIME_BY_EXTENSION[String(extension || "").toLowerCase()] || "";
  }

  function fileIndex() {
    const index = CLStore.read(FILE_META_KEY, {});
    return index && typeof index === "object" && !Array.isArray(index) ? index : {};
  }

  function rememberFile(meta) {
    try {
      const index = fileIndex();
      index[meta.id] = meta;
      CLStore.write(FILE_META_KEY, index);
    } catch (error) {
      // bỏ qua nếu trình duyệt không cho ghi localStorage
    }
  }

  function forgetFile(id) {
    try {
      const index = fileIndex();
      if (Object.prototype.hasOwnProperty.call(index, id)) {
        delete index[id];
        CLStore.write(FILE_META_KEY, index);
      }
    } catch (error) {
      // bỏ qua
    }
  }

  function resolveFileMeta(reference) {
    if (reference && typeof reference === "object") {
      return reference;
    }
    const id = String(reference || "");
    if (!id) {
      return null;
    }
    const index = fileIndex();
    return index[id] || null;
  }

  function sanitizeStorageName(name) {
    let base = String(name || "file").split(/[\\/]/).pop() || "file";
    try {
      base = base.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    } catch (error) {
      // giữ nguyên tên gốc nếu trình duyệt không hỗ trợ normalize
    }
    const cleaned = base.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/_+/g, "_").replace(/^[_.]+|[_.]+$/g, "");
    const safe = cleaned.slice(-80);
    return safe || "file";
  }

  function storagePathFor(file, options, id, userId) {
    const opts = options || {};
    const safeName = sanitizeStorageName(file && file.name);
    const assignmentId = opts.assignmentId || opts.assignment_id || ((opts.id && (opts.courseId || opts.course_id)) ? opts.id : "");
    if (assignmentId) {
      return "submissions/" + assignmentId + "/" + userId + "/" + id + "-" + safeName;
    }
    if (opts.courseId || opts.course_id) {
      return "courses/" + (opts.courseId || opts.course_id) + "/" + id + "-" + safeName;
    }
    return "staff/" + userId + "/" + id + "-" + safeName;
  }

  async function uploadFile(file, options) {
    requireEnabled();
    const opts = options || {};
    const ext = String(file && file.name ? file.name : "").split(".").pop().toLowerCase();
    const contentType = mimeForExtension(ext);
    if (!contentType) {
      throw new Error("Định dạng tệp ." + ext + " chưa được hỗ trợ trên Supabase Storage (chỉ nhận PDF, DOC, DOCX, PNG, JPG, WEBP, TXT, ZIP).");
    }
    const userId = currentProfileId();
    if (!userId) {
      throw new Error("Bạn cần đăng nhập để tải tệp lên Supabase Storage.");
    }
    const id = opts.id || ("file-" + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2)));
    const cfg = CLSupabase.config();
    const bucket = cfg.bucket || "calculuslab-files";
    const path = storagePathFor(file, opts, id, userId);
    try {
      await CLSupabase.storageUpload(bucket, path, file, { contentType: contentType, cacheControl: "3600", upsert: false });
    } catch (error) {
      throw new Error("Không tải được tệp lên Supabase: " + file.name + ". " + (error && error.message ? error.message : "Lỗi không xác định") + " Hãy kiểm tra kết nối và quyền tài khoản rồi thử lại.");
    }
    const meta = {
      id: id,
      name: file.name,
      mime: contentType,
      size: file.size,
      storage: "supabase",
      bucket: bucket,
      path: path,
      uploadedAt: new Date().toISOString()
    };
    rememberFile(meta);
    return meta;
  }

  async function signedBlob(reference) {
    const meta = resolveFileMeta(reference);
    if (!meta || meta.storage !== "supabase" || !meta.path) {
      return null;
    }
    const id = meta.id || meta.path;
    if (blobCache.has(id)) {
      return blobCache.get(id);
    }
    try {
      const bucket = meta.bucket || CLSupabase.bucket();
      const signed = await CLSupabase.createSignedUrl(bucket, meta.path, SIGNED_URL_TTL);
      const url = signed && (signed.signedUrl || signed.signedURL);
      if (!url) {
        return null;
      }
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) {
        return null;
      }
      const blob = await response.blob();
      blobCache.set(id, blob);
      return blob;
    } catch (error) {
      return null;
    }
  }

  async function removeFile(reference) {
    const meta = resolveFileMeta(reference);
    if (!meta || meta.storage !== "supabase" || !meta.path) {
      return false;
    }
    const id = meta.id || meta.path;
    blobCache.delete(id);
    forgetFile(meta.id || "");
    try {
      await CLSupabase.storageRemove(meta.bucket || CLSupabase.bucket(), [meta.path]);
      return true;
    } catch (error) {
      return false;
    }
  }

  return {
    enabled: enabled,
    tableNames: Object.keys(TABLE_INFO),
    init: init,
    login: login,
    signUp: signUp,
    logout: logout,
    updatePassword: updatePassword,
    verifyAdminInviteCode: verifyAdminInviteCode,
    setAdminInviteCode: setAdminInviteCode,
    loadAll: loadAll,
    saveRecord: saveRecord,
    saveOwnedCollection: saveOwnedCollection,
    currentProfileId: currentProfileId,
    currentRole: currentRole,
    mimeForExtension: mimeForExtension,
    uploadFile: uploadFile,
    signedBlob: signedBlob,
    removeFile: removeFile,
    resolveFileMeta: resolveFileMeta,
    _tableInfo: TABLE_INFO
  };
})();
