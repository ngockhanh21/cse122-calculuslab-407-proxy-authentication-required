window.CL_DATA = (function () {
  const accounts = [
    {
      id: "u-001",
      code: "demo.sv",
      name: "Nguyễn Văn A",
      email: "vana@example.com",
      role: "student",
      status: "approved",
      joinedAt: "2026-01-08",
      studentCode: "2551361617",
      className: "67TTNT1",
      password: "123456"
    },
    {
      id: "u-002",
      code: "demo.gv",
      name: "Nguyễn Thị B",
      email: "thib@example.com",
      role: "teacher",
      status: "approved",
      joinedAt: "2026-01-06",
      password: "123456"
    },
    {
      id: "u-003",
      code: "demo.admin",
      name: "Minh An",
      email: "minhan@example.com",
      role: "admin",
      status: "approved",
      joinedAt: "2025-12-20",
      password: "123456"
    },
    {
      id: "u-101",
      code: "minhan.demo",
      name: "Nguyễn Minh An",
      email: "minhan.demo@example.com",
      role: "student",
      status: "pending",
      joinedAt: "2026-06-18",
      studentCode: "2551362001",
      className: "67TTNT1",
      password: "123456"
    },
    {
      id: "u-102",
      code: "khanhlinh.demo",
      name: "Trần Khánh Linh",
      email: "khanhlinh.demo@example.com",
      role: "teacher",
      status: "pending",
      joinedAt: "2026-06-18",
      password: "123456"
    },
    {
      id: "u-103",
      code: "giabao.demo",
      name: "Lê Gia Bảo",
      email: "giabao.demo@example.com",
      role: "student",
      status: "approved",
      joinedAt: "2026-06-17",
      studentCode: "2551362003",
      className: "67TTNT2",
      password: "123456"
    },
    {
      id: "u-104",
      code: "ngocan.demo",
      name: "Phạm Ngọc Hân",
      email: "ngocan.demo@example.com",
      role: "teacher",
      status: "approved",
      joinedAt: "2026-06-16",
      password: "123456"
    },
    {
      id: "u-105",
      code: "duckhang.demo",
      name: "Hoàng Đức Khang",
      email: "duckhang.demo@example.com",
      role: "student",
      status: "cancelled",
      joinedAt: "2026-06-15",
      studentCode: "2551362005",
      className: "67TTNT3",
      password: "123456"
    },
    {
      id: "u-106",
      code: "phuongmai.demo",
      name: "Vũ Phương Mai",
      email: "phuongmai.demo@example.com",
      role: "teacher",
      status: "cancelled",
      joinedAt: "2026-06-14",
      password: "123456"
    },
    {
      id: "u-108",
      code: "hoangnam.demo",
      name: "Nguyễn Hoàng Nam",
      email: "hoangnam.demo@example.com",
      role: "teacher",
      status: "approved",
      joinedAt: "2026-06-12",
      teacherCode: "GV202601",
      department: "Bộ môn Toán",
      academicTitle: "TS.",
      teachingSubjects: ["Đại số tuyến tính"],
      password: "123456"
    },
    {
      id: "u-109",
      code: "quanly.demo",
      name: "Đỗ Thu Trang",
      email: "thutrang.admin@example.com",
      role: "admin",
      status: "pending",
      joinedAt: "2026-06-19",
      adminDepartment: "Phòng Đào tạo",
      inviteVerified: true,
      password: "123456"
    }
  ];

  const courses = [
    {
      id: "c1",
      code: "KH001",
      title: "Giải tích 1 — Nền tảng",
      shortTitle: "Giải tích 1",
      category: "Giải tích 1",
      teacher: "Trần Khánh Linh",
      students: 128,
      lessons: 24,
      status: "open",
      updatedAt: "2026-06-18",
      semester: "Học kỳ II · 2025–2026",
      description: "Hàm một biến, giới hạn, đạo hàm, tích phân và chuỗi số."
    },
    {
      id: "c2",
      code: "KH002",
      title: "Giải tích 2 — Tích phân",
      shortTitle: "Giải tích 2",
      category: "Giải tích 2",
      teacher: "Phạm Ngọc Hân",
      students: 96,
      lessons: 32,
      status: "open",
      updatedAt: "2026-06-16",
      semester: "Học kỳ II · 2025–2026",
      description: "Hàm nhiều biến, đạo hàm riêng, tích phân bội và trường vectơ."
    },
    {
      id: "c3",
      code: "KH003",
      title: "Đại số tuyến tính",
      shortTitle: "Đại số tuyến tính",
      category: "Đại số tuyến tính",
      teacher: "Nguyễn Hoàng Nam",
      students: 84,
      lessons: 20,
      status: "open",
      updatedAt: "2026-06-15",
      semester: "Học kỳ II · 2025–2026",
      description: "Ma trận, hệ phương trình tuyến tính và không gian vectơ."
    },
    {
      id: "c4",
      code: "KH004",
      title: "Xác suất và thống kê",
      shortTitle: "Xác suất và thống kê",
      category: "Xác suất thống kê",
      teacher: "Vũ Phương Mai",
      students: 0,
      lessons: 18,
      status: "pending",
      updatedAt: "2026-06-14",
      semester: "Học kỳ I · 2026–2027",
      description: "Biến cố, biến ngẫu nhiên và các phương pháp thống kê ứng dụng."
    },
    {
      id: "c5",
      code: "KH005",
      title: "Phương trình vi phân",
      shortTitle: "Phương trình vi phân",
      category: "Phương trình vi phân",
      teacher: "Trần Khánh Linh",
      students: 0,
      lessons: 16,
      status: "draft",
      updatedAt: "2026-06-12",
      semester: "Học kỳ I · 2026–2027",
      description: "Phương trình vi phân cấp một, cấp hai và ứng dụng mô hình hóa."
    },
    {
      id: "c6",
      code: "KH006",
      title: "Ôn tập Giải tích THPT",
      shortTitle: "Ôn tập Giải tích THPT",
      category: "Ôn tập",
      teacher: "Phạm Ngọc Hân",
      students: 215,
      lessons: 28,
      status: "open",
      updatedAt: "2026-06-10",
      semester: "Học kỳ I · 2026–2027",
      description: "Hệ thống lại kiến thức nền tảng trước khi vào đại học."
    }
  ];

  const chapters = [
    {
      id: "c1-ch1",
      courseId: "c1",
      order: 1,
      title: "Giới hạn và liên tục",
      description: "Hiểu sự hội tụ, tính giới hạn và xét tính liên tục của hàm số.",
      accent: "violet",
      formulaShort: "lim f(x) = L",
      content: {
        overview: "Giới hạn mô tả giá trị mà hàm số tiến tới khi biến tiến gần một điểm. Tính liên tục cho biết đồ thị không bị đứt gãy tại điểm đó.",
        definition: "Hàm số f liên tục tại x₀ khi lim x→x₀ f(x) = f(x₀).",
        formula: "lim x→x₀ f(x) = L",
        example: "Với f(x) = (x² − 1)/(x − 1), ta có lim x→1 f(x) = 2 dù f(1) không xác định.",
        graph: { expression: "sin(x)/x", xMin: -10, xMax: 10, tangentAt: 2 }
      }
    },
    {
      id: "c1-ch2",
      courseId: "c1",
      order: 2,
      title: "Đạo hàm và tiếp tuyến",
      description: "Tính đạo hàm, viết phương trình tiếp tuyến và khảo sát sự biến thiên của hàm số.",
      accent: "violet",
      formulaShort: "y − y₀ = f'(x₀)(x − x₀)",
      content: {
        overview: "Đạo hàm tại một điểm là hệ số góc của tiếp tuyến với đồ thị tại điểm đó, đồng thời đo tốc độ biến thiên tức thời.",
        definition: "f'(x₀) = lim h→0 [f(x₀ + h) − f(x₀)] / h",
        formula: "y − y₀ = f'(x₀)(x − x₀)",
        example: "Với f(x) = x² − 2x + 1, f'(x) = 2x − 2 nên f'(2) = 2 và tiếp tuyến tại A(2; 1) là y = 2x − 3.",
        graph: { expression: "x^2-2*x+1", xMin: -5, xMax: 5, tangentAt: 2 }
      }
    },
    {
      id: "c1-ch3",
      courseId: "c1",
      order: 3,
      title: "Tích phân và vật thể tròn xoay",
      description: "Tìm nguyên hàm, tính tích phân; ứng dụng vào diện tích và thể tích tròn xoay.",
      accent: "violet",
      formulaShort: "V = π ∫ f(x)² dx",
      content: {
        overview: "Tích phân xác định đo diện tích dưới đồ thị. Khi quay đồ thị quanh trục, tích phân giúp tính thể tích vật thể tròn xoay.",
        definition: "∫ₐᵇ f(x) dx = F(b) − F(a) với F là một nguyên hàm của f.",
        formula: "V = π ∫ₐᵇ [f(x)]² dx",
        example: "Quay f(x) = x² trên [0; 2] quanh trục Ox cho thể tích V = 32π/5.",
        graph: { expression: "x^2", xMin: -1, xMax: 3, tangentAt: 2 }
      }
    },
    {
      id: "c1-ch4",
      courseId: "c1",
      order: 4,
      title: "Tọa độ cực và tham số",
      description: "Biểu diễn, khảo sát đường cong trong tọa độ cực và qua phương trình tham số.",
      accent: "violet",
      formulaShort: "r = a cos(3θ)",
      content: {
        overview: "Tọa độ cực dùng khoảng cách tới gốc và góc để mô tả đường cong như hoa hồng, xoắn ốc một cách gọn gàng.",
        definition: "Điểm M(x; y) có tọa độ cực (r; φ) với x = r cos φ và y = r sin φ.",
        formula: "r = a cos(3φ)",
        example: "Đường r = 2 cos(3φ) tạo thành hoa hồng ba cánh đối xứng qua trục Ox.",
        graph: { expression: "cos(3*x)", xMin: -3.14, xMax: 3.14, tangentAt: 1 }
      }
    },
    {
      id: "c1-ch5",
      courseId: "c1",
      order: 5,
      title: "Chuỗi số và khai triển Taylor",
      description: "Xét sự hội tụ của chuỗi số; khai triển Taylor để xấp xỉ và phân tích hàm số.",
      accent: "violet",
      formulaShort: "f(x) = Σ aₙxⁿ",
      content: {
        overview: "Chuỗi số giúp biểu diễn hàm phức tạp thành tổng vô hạn các số hạng đơn giản, thuận lợi cho tính gần đúng.",
        definition: "Chuỗi hình học Σ qⁿ hội tụ khi |q| < 1 và có tổng 1/(1 − q).",
        formula: "f(x) = Σ f⁽ⁿ⁾(x₀)/n! · (x − x₀)ⁿ",
        example: "Khai triển eˣ = 1 + x + x²/2! + x³/3! + … hội tụ với mọi x.",
        graph: { expression: "sin(x)", xMin: -6.28, xMax: 6.28, tangentAt: 0 }
      }
    },
    {
      id: "c2-ch1",
      courseId: "c2",
      order: 1,
      title: "Mặt bậc hai",
      description: "Nhận diện và khảo sát các mặt bậc hai trong không gian ba chiều.",
      accent: "teal",
      formulaShort: "x²/a² + y²/b² + z²/c² = 1",
      content: {
        overview: "Mặt bậc hai là tập hợp điểm trong không gian thỏa phương trình bậc hai ba biến, tạo nên ellipsoid, paraboloid hay hyperboloid.",
        definition: "Ellipsoid có phương trình x²/a² + y²/b² + z²/c² = 1.",
        formula: "x²/a² + y²/b² + z²/c² = 1",
        example: "Với a = b = 1, c = 2 ta được ellipsoid kéo dài theo trục Oz.",
        graph: { expression: "x^2-4", xMin: -4, xMax: 4, tangentAt: 2 }
      }
    },
    {
      id: "c2-ch2",
      courseId: "c2",
      order: 2,
      title: "Đường đồng mức và gradient",
      description: "Đọc đường đồng mức, dùng gradient tìm hướng biến thiên nhanh nhất.",
      accent: "teal",
      formulaShort: "∇f = (fx, fy)",
      content: {
        overview: "Đường đồng mức nối các điểm có cùng giá trị hàm. Gradient vuông góc với đường đồng mức và chỉ hướng tăng nhanh nhất.",
        definition: "∇f(x; y) = (∂f/∂x; ∂f/∂y).",
        formula: "∇f = (fx, fy)",
        example: "Với f(x; y) = x² + y², gradient tại (1; 2) là (2; 4).",
        graph: { expression: "x^2+1", xMin: -4, xMax: 4, tangentAt: 2 }
      }
    },
    {
      id: "c2-ch3",
      courseId: "c2",
      order: 3,
      title: "Tích phân bội",
      description: "Tính tích phân hai lớp, ba lớp và ứng dụng vào thể tích.",
      accent: "teal",
      formulaShort: "∬ f(x,y) dA",
      content: {
        overview: "Tích phân bội mở rộng tích phân một biến sang miền phẳng hoặc miền khối, dùng để tính khối lượng, diện tích và thể tích.",
        definition: "∬_D f(x; y) dA là giới hạn của tổng Riemann trên miền D.",
        formula: "∬_D f(x; y) dA",
        example: "Diện tích miền D là ∬_D 1 dA.",
        graph: { expression: "x^2", xMin: 0, xMax: 2, tangentAt: 1 }
      }
    },
    {
      id: "c2-ch4",
      courseId: "c2",
      order: 4,
      title: "Trường vectơ",
      description: "Biểu diễn trường vectơ, tính thông lượng và hoàn lưu.",
      accent: "teal",
      formulaShort: "F(x,y) = (−y, x)",
      content: {
        overview: "Trường vectơ gán mỗi điểm một vectơ, mô tả dòng chảy, lực hay điện trường trong mặt phẳng và không gian.",
        definition: "Trường vectơ F(x; y) = (P(x; y); Q(x; y)).",
        formula: "F(x; y) = (−y; x)",
        example: "Trường F(x; y) = (−y; x) tạo dòng xoáy ngược chiều kim đồng hồ quanh gốc.",
        graph: { expression: "x^2-x", xMin: -3, xMax: 3, tangentAt: 1 }
      }
    },
    {
      id: "c2-ch5",
      courseId: "c2",
      order: 5,
      title: "Đường cong không gian",
      description: "Tham số hóa đường cong, tính độ cong, vận tốc và gia tốc.",
      accent: "teal",
      formulaShort: "r(t) = (cos t, sin t, t)",
      content: {
        overview: "Đường cong không gian được mô tả bằng hàm vectơ r(t). Đạo hàm của r cho vectơ vận tốc, đạo hàm bậc hai cho gia tốc.",
        definition: "r(t) = (x(t); y(t); z(t)) là phương trình tham số của đường cong.",
        formula: "r(t) = (cos t; sin t; t)",
        example: "Đường xoắn ốc r(t) = (cos t; sin t; t) có độ cong không đổi.",
        graph: { expression: "sin(2*x)", xMin: -6.28, xMax: 6.28, tangentAt: 0 }
      }
    }
  ];

  const extraChapterThemes = {
    c3: ["Ma trận và định thức", "Hệ phương trình tuyến tính", "Không gian vectơ", "Trị riêng và vectơ riêng", "Chéo hóa ma trận"],
    c4: ["Biến cố và xác suất", "Biến ngẫu nhiên", "Phân phối xác suất", "Thống kê mô tả", "Ước lượng và kiểm định"],
    c5: ["Phương trình vi phân cấp một", "Phương trình tuyến tính cấp hai", "Hệ phương trình vi phân", "Biến đổi Laplace", "Ứng dụng mô hình hóa"],
    c6: ["Hàm số và đồ thị", "Đạo hàm và ứng dụng", "Nguyên hàm và tích phân", "Hình học giải tích", "Tổ hợp và xác suất"]
  };

  Object.keys(extraChapterThemes).forEach(function (courseId) {
    extraChapterThemes[courseId].forEach(function (title, index) {
      chapters.push({
        id: courseId + "-ch" + (index + 1),
        courseId: courseId,
        order: index + 1,
        title: title,
        description: "Nội dung nền tảng thuộc học phần " + courseId.toUpperCase() + ".",
        accent: "violet",
        formulaShort: "Chương " + (index + 1),
        content: {
          overview: "Chương " + (index + 1) + " của học phần, bao gồm lý thuyết trọng tâm và bài tập vận dụng.",
          definition: "Định nghĩa và tính chất cơ bản của " + title.toLowerCase() + ".",
          formula: "Chương " + (index + 1),
          example: "Ví dụ minh họa sẽ được cập nhật khi học phần được mở.",
          graph: { expression: "x^2", xMin: -3, xMax: 3, tangentAt: 1 }
        }
      });
    });
  });

  const practiceQuestions = [
    {
      id: "q1",
      topic: "Giới hạn",
      topicTag: "GIỚI HẠN • DẠNG CƠ BẢN",
      difficulty: "Dễ",
      type: "Trắc nghiệm",
      points: 1,
      prompt: "Tính giới hạn sau:",
      formula: "lim (x→0) sin x / x",
      options: ["1", "0", "Không tồn tại", "+∞"],
      correctIndex: 0,
      answer: "A",
      steps: [
        { title: "Nhận dạng giới hạn", formula: "lim x→0 sin x / x", note: "Đây là giới hạn chuẩn cần ghi nhớ trong giải tích." },
        { title: "Kiểm tra dạng", formula: "sin 0 / 0 = 0/0", note: "Dạng vô định nhưng có kết quả chuẩn." },
        { title: "Áp dụng kết quả chuẩn", formula: "lim x→0 sin x / x = 1", note: "Kết quả đúng bằng 1." },
        { title: "Kết luận", formula: "Giá trị giới hạn bằng 1", note: "Đáp án đúng là A." }
      ]
    },
    {
      id: "q2",
      topic: "Giới hạn",
      topicTag: "GIỚI HẠN • PHÂN TÍCH ĐA THỨC",
      difficulty: "Dễ",
      type: "Trắc nghiệm",
      points: 1,
      prompt: "Tính giới hạn sau:",
      formula: "lim (x→1) (x² − 1)/(x − 1)",
      options: ["2", "1", "0", "Không tồn tại"],
      correctIndex: 0,
      answer: "A",
      steps: [
        { title: "Nhận dạng dạng vô định", formula: "(1 − 1)/(1 − 1) = 0/0", note: "Cần phân tích tử số." },
        { title: "Phân tích tử số", formula: "x² − 1 = (x − 1)(x + 1)", note: "Dùng hằng đẳng thức hiệu hai bình phương." },
        { title: "Rút gọn", formula: "(x − 1)(x + 1)/(x − 1) = x + 1", note: "Loại nhân tử chung khi x khác 1." },
        { title: "Thay giá trị", formula: "lim x→1 (x + 1) = 2", note: "Đáp án đúng là A." }
      ]
    },
    {
      id: "q3",
      topic: "Đạo hàm",
      topicTag: "ĐẠO HÀM • QUY TẮC TÍCH",
      difficulty: "Trung bình",
      type: "Trắc nghiệm",
      points: 1,
      prompt: "Tính đạo hàm f(x) = (x<sup>2</sup> + 1)e<sup>2x</sup> tại x = 0",
      formula: "f(x) = (x² + 1)e²ˣ",
      options: ["f'(0) = 0", "f'(0) = 1", "f'(0) = 2", "f'(0) = 4"],
      correctIndex: 2,
      answer: "C",
      steps: [
        { title: "Nhận diện quy tắc tích", formula: "f(x) = u·v với u = x² + 1, v = e²ˣ", note: "Áp dụng (uv)' = u'v + uv'." },
        { title: "Tính đạo hàm từng hàm", formula: "u' = 2x, v' = 2e²ˣ", note: "f'(x) = 2x·e²ˣ + (x² + 1)·2e²ˣ." },
        { title: "Thay x = 0", formula: "f'(0) = 0 + (0 + 1)·2·1 = 2", note: "Thay giá trị vào biểu thức đạo hàm." },
        { title: "Kết luận", formula: "f'(0) = 2", note: "Đáp án đúng là C." }
      ]
    },
    {
      id: "q4",
      topic: "Đạo hàm",
      topicTag: "ĐẠO HÀM • ĐA THỨC",
      difficulty: "Dễ",
      type: "Trắc nghiệm",
      points: 1,
      prompt: "Cho f(x) = x³ − 3x. Tính f'(1).",
      formula: "f(x) = x³ − 3x",
      options: ["0", "3", "−3", "6"],
      correctIndex: 0,
      answer: "A",
      steps: [
        { title: "Áp dụng quy tắc tổng", formula: "f'(x) = (x³)' − (3x)'", note: "Đạo hàm của tổng bằng tổng các đạo hàm." },
        { title: "Tính đạo hàm từng hạng tử", formula: "f'(x) = 3x² − 3", note: "Dùng quy tắc lũy thừa." },
        { title: "Thay x = 1", formula: "f'(1) = 3 − 3 = 0", note: "Tính trực tiếp giá trị." },
        { title: "Kết luận", formula: "f'(1) = 0", note: "Đáp án đúng là A." }
      ]
    },
    {
      id: "q5",
      topic: "Đạo hàm",
      topicTag: "ĐẠO HÀM • HÀM HỢP",
      difficulty: "Trung bình",
      type: "Trắc nghiệm",
      points: 1,
      prompt: "Tính đạo hàm của f(x) = ln(x² + 1).",
      formula: "f(x) = ln(x² + 1)",
      options: ["2x/(x² + 1)", "1/(x² + 1)", "2x/(x² + 1)²", "x/(x² + 1)"],
      correctIndex: 0,
      answer: "A",
      steps: [
        { title: "Nhận diện hàm hợp", formula: "f = ln u với u = x² + 1", note: "Áp dụng (ln u)' = u'/u." },
        { title: "Tính u'", formula: "u' = 2x", note: "Đạo hàm của x² + 1." },
        { title: "Thay vào công thức", formula: "f'(x) = 2x/(x² + 1)", note: "Rút gọn biểu thức." },
        { title: "Kết luận", formula: "f'(x) = 2x/(x² + 1)", note: "Đáp án đúng là A." }
      ]
    },
    {
      id: "q6",
      topic: "Đạo hàm",
      topicTag: "ĐẠO HÀM • CĂN THỨC",
      difficulty: "Trung bình",
      type: "Trắc nghiệm",
      points: 1,
      prompt: "Tính đạo hàm của f(x) = √(x² + 1).",
      formula: "f(x) = √(x² + 1)",
      options: ["x/√(x² + 1)", "2x/√(x² + 1)", "1/√(x² + 1)", "x/(2√(x² + 1))"],
      correctIndex: 0,
      answer: "A",
      steps: [
        { title: "Nhận diện hàm hợp", formula: "f = √u với u = x² + 1", note: "Áp dụng (√u)' = u'/(2√u)." },
        { title: "Tính u'", formula: "u' = 2x", note: "Đạo hàm của x² + 1." },
        { title: "Thay vào công thức", formula: "f'(x) = 2x/(2√(x² + 1))", note: "Rút gọn hệ số 2." },
        { title: "Kết luận", formula: "f'(x) = x/√(x² + 1)", note: "Đáp án đúng là A." }
      ]
    },
    {
      id: "q7",
      topic: "Tích phân",
      topicTag: "TÍCH PHÂN • ĐA THỨC",
      difficulty: "Dễ",
      type: "Trắc nghiệm",
      points: 1,
      prompt: "Tính tích phân sau:",
      formula: "I = ∫₀¹ (2x + 1) dx",
      options: ["I = 1", "I = 2", "I = 3", "I = 4"],
      correctIndex: 1,
      answer: "B",
      steps: [
        { title: "Tìm nguyên hàm", formula: "F(x) = x² + x", note: "Nguyên hàm của 2x là x², của 1 là x." },
        { title: "Thay cận trên", formula: "F(1) = 1 + 1 = 2", note: "Tính giá trị tại x = 1." },
        { title: "Thay cận dưới", formula: "F(0) = 0", note: "Tính giá trị tại x = 0." },
        { title: "Kết luận", formula: "I = F(1) − F(0) = 2", note: "Đáp án đúng là B." }
      ]
    },
    {
      id: "q8",
      topic: "Tích phân",
      topicTag: "TÍCH PHÂN • HÀM LƯỢNG GIÁC",
      difficulty: "Trung bình",
      type: "Trắc nghiệm",
      points: 1,
      prompt: "Tính tích phân sau:",
      formula: "I = ∫₀^π sin x dx",
      options: ["0", "1", "π", "2"],
      correctIndex: 3,
      answer: "D",
      steps: [
        { title: "Tìm nguyên hàm", formula: "F(x) = −cos x", note: "Nguyên hàm của sin x là −cos x." },
        { title: "Thay cận trên", formula: "F(π) = −cos π = 1", note: "cos π = −1." },
        { title: "Thay cận dưới", formula: "F(0) = −cos 0 = −1", note: "cos 0 = 1." },
        { title: "Kết luận", formula: "I = 1 − (−1) = 2", note: "Đáp án đúng là D." }
      ]
    },
    {
      id: "q9",
      topic: "Tích phân",
      topicTag: "TÍCH PHÂN • HÀM LOGARIT",
      difficulty: "Dễ",
      type: "Trắc nghiệm",
      points: 1,
      prompt: "Tính tích phân sau:",
      formula: "I = ∫₁^e (1/x) dx",
      options: ["1", "e", "e − 1", "0"],
      correctIndex: 0,
      answer: "A",
      steps: [
        { title: "Tìm nguyên hàm", formula: "F(x) = ln x", note: "Nguyên hàm của 1/x là ln x với x > 0." },
        { title: "Thay cận trên", formula: "F(e) = ln e = 1", note: "Logarit tự nhiên của e bằng 1." },
        { title: "Thay cận dưới", formula: "F(1) = ln 1 = 0", note: "Logarit tự nhiên của 1 bằng 0." },
        { title: "Kết luận", formula: "I = 1 − 0 = 1", note: "Đáp án đúng là A." }
      ]
    },
    {
      id: "q10",
      topic: "Tích phân",
      topicTag: "TÍCH PHÂN • TỪNG PHẦN",
      difficulty: "Khó",
      type: "Trắc nghiệm",
      points: 1,
      prompt: "Tính nguyên hàm sau:",
      formula: "∫ x eˣ dx",
      options: ["eˣ(x + 1) + C", "eˣ(x − 1) + C", "x eˣ + C", "eˣ + C"],
      correctIndex: 1,
      answer: "B",
      steps: [
        { title: "Chọn u và dv", formula: "u = x, dv = eˣ dx", note: "Áp dụng tích phân từng phần." },
        { title: "Tính du và v", formula: "du = dx, v = eˣ", note: "Đạo hàm của x và nguyên hàm của eˣ." },
        { title: "Áp dụng công thức", formula: "∫ u dv = uv − ∫ v du = x eˣ − ∫ eˣ dx", note: "Thay vào công thức từng phần." },
        { title: "Kết luận", formula: "∫ x eˣ dx = eˣ(x − 1) + C", note: "Đáp án đúng là B." }
      ]
    }
  ];

  const examQuestions = [
    {
      id: "e1",
      points: 0.5,
      prompt: "Tính giới hạn sau:",
      formula: "lim (x→1) (x² − 1)/(x − 1)",
      options: ["2", "1", "0", "Không tồn tại"],
      correctIndex: 0
    },
    {
      id: "e2",
      points: 0.5,
      prompt: "Tính đạo hàm của hàm số:",
      formula: "f(x) = sin x",
      options: ["−cos x", "cos x", "sin x", "−sin x"],
      correctIndex: 1
    },
    {
      id: "e3",
      points: 0.5,
      prompt: "Tính giới hạn sau:",
      formula: "lim (x→∞) (2x + 1)/(x − 1)",
      options: ["0", "1", "2", "+∞"],
      correctIndex: 2
    },
    {
      id: "e4",
      points: 0.5,
      prompt: "Tính đạo hàm của f(x) = x³ tại x = 2.",
      formula: "f(x) = x³",
      options: ["3", "6", "8", "12"],
      correctIndex: 3
    },
    {
      id: "e5",
      points: 0.5,
      prompt: "Tính f'(0) với f(x) = (x² + 1)e²ˣ.",
      formula: "f(x) = (x² + 1)e²ˣ",
      options: ["0", "1", "2", "4"],
      correctIndex: 2
    },
    {
      id: "e6",
      points: 0.5,
      prompt: "Tính nguyên hàm sau:",
      formula: "∫ x² dx",
      options: ["x³/3 + C", "x³ + C", "3x² + C", "x²/2 + C"],
      correctIndex: 0
    },
    {
      id: "e7",
      points: 0.5,
      prompt: "Tính tích phân sau:",
      formula: "I = ∫₀^π sin x dx",
      options: ["0", "1", "π", "2"],
      correctIndex: 3
    },
    {
      id: "e8",
      points: 0.5,
      prompt: "Tính đạo hàm của hàm số:",
      formula: "f(x) = ln x",
      options: ["1/x", "x", "ln x", "1/x²"],
      correctIndex: 0
    },
    {
      id: "e9",
      points: 0.5,
      prompt: "Tính giới hạn sau:",
      formula: "lim (x→∞) (1 + 1/x)ˣ",
      options: ["1", "e", "0", "+∞"],
      correctIndex: 1
    },
    {
      id: "e10",
      points: 0.5,
      prompt: "Tính đạo hàm của hàm số:",
      formula: "f(x) = √x",
      options: ["2√x", "1/(2√x)", "√x/2", "1/√x"],
      correctIndex: 1
    },
    {
      id: "e11",
      points: 0.5,
      prompt: "Tính nguyên hàm sau:",
      formula: "∫ eˣ dx",
      options: ["x eˣ + C", "eˣ + C", "eˣ⁺¹ + C", "eˣ"],
      correctIndex: 1
    },
    {
      id: "e12",
      points: 0.5,
      prompt: "Tính đạo hàm của hàm số:",
      formula: "f(x) = tan x",
      options: ["−1/sin²x", "1/cos²x", "sin²x", "cos²x"],
      correctIndex: 1
    },
    {
      id: "e13",
      points: 0.5,
      prompt: "Tính tích phân",
      formula: "I = ∫₀¹ (2x + 1) dx",
      options: ["I = 1", "I = 2", "I = 3", "I = 4"],
      correctIndex: 1
    },
    {
      id: "e14",
      points: 0.5,
      prompt: "Tính tích phân sau:",
      formula: "I = ∫₁^e (1/x) dx",
      options: ["e", "1", "e − 1", "0"],
      correctIndex: 1
    },
    {
      id: "e15",
      points: 0.5,
      prompt: "Tính đạo hàm của hàm số:",
      formula: "f(x) = x ln x",
      options: ["1/x", "ln x + 1", "ln x", "x + 1"],
      correctIndex: 1
    },
    {
      id: "e16",
      points: 0.5,
      prompt: "Tính giới hạn sau:",
      formula: "lim (x→2) (x³ − 8)/(x − 2)",
      options: ["6", "8", "12", "0"],
      correctIndex: 2
    },
    {
      id: "e17",
      points: 0.5,
      prompt: "Tính tích phân sau:",
      formula: "I = ∫₀¹ eˣ dx",
      options: ["e", "1", "e − 1", "e + 1"],
      correctIndex: 2
    },
    {
      id: "e18",
      points: 0.5,
      prompt: "Tính đạo hàm của hàm số:",
      formula: "f(x) = cos 2x",
      options: ["2 sin 2x", "−2 sin 2x", "−sin 2x", "2 cos 2x"],
      correctIndex: 1
    },
    {
      id: "e19",
      points: 0.5,
      prompt: "Tính nguyên hàm sau:",
      formula: "∫ x eˣ dx",
      options: ["eˣ(x + 1) + C", "eˣ(x − 1) + C", "x eˣ + C", "eˣ + C"],
      correctIndex: 1
    },
    {
      id: "e20",
      points: 0.5,
      prompt: "Tính giới hạn sau:",
      formula: "lim (x→0) (sin 3x)/x",
      options: ["1", "3", "0", "+∞"],
      correctIndex: 1
    }
  ];

  const examGk1 = {
    id: "exam-gk1",
    title: "Kiểm tra Giữa kỳ: Giải tích 1",
    course: "Giải tích 1",
    courseId: "c1",
    assignmentId: "a2",
    classCode: "CTK46A",
    semester: "HỌC KỲ II / NĂM HỌC 2025–2026",
    durationSec: 1800,
    questionCount: 20,
    totalPoints: 10,
    scorePerQuestion: 0.5,
    studentName: "Nguyễn Văn A",
    studentCode: "2551361617",
    studentClass: "67TTNT1",
    status: "published",
    createdAt: "2026-11-20T02:00:00.000Z",
    updatedAt: "2026-12-01T02:00:00.000Z",
    publishedAt: "2026-12-01T02:00:00.000Z",
    cancelledAt: null,
    questions: examQuestions
  };

  const examDraft = {
    id: "exam-draft-1",
    title: "Tích phân xác định",
    course: "Giải tích 2",
    courseId: "c2",
    assignmentId: "a4",
    classCode: "CTK47A",
    semester: "HỌC KỲ II / NĂM HỌC 2025–2026",
    durationSec: 2700,
    questionCount: 20,
    totalPoints: 10,
    scorePerQuestion: 0.5,
    studentName: "",
    studentCode: "",
    studentClass: "",
    status: "draft",
    createdAt: "2026-12-02T01:00:00.000Z",
    updatedAt: "2026-12-02T01:00:00.000Z",
    publishedAt: null,
    cancelledAt: null,
    questions: []
  };

  const examCancelled = {
    id: "exam-cxl-1",
    title: "Kiểm tra chương 4",
    course: "Giải tích 1",
    courseId: "c1",
    assignmentId: "a19",
    classCode: "CTK48A",
    semester: "HỌC KỲ II / NĂM HỌC 2025–2026",
    durationSec: 2400,
    questionCount: 15,
    totalPoints: 10,
    scorePerQuestion: 0.7,
    studentName: "",
    studentCode: "",
    studentClass: "",
    status: "cancelled",
    createdAt: "2026-11-01T03:00:00.000Z",
    updatedAt: "2026-11-18T03:00:00.000Z",
    publishedAt: "2026-11-05T03:00:00.000Z",
    cancelledAt: "2026-11-18T03:00:00.000Z",
    questions: []
  };

  const exams = [examGk1, examDraft, examCancelled];

  const assignments = [
    {
      id: "a1",
      title: "Ứng dụng đạo hàm",
      subtitle: "Bài tập tự luyện 04 · Chương 2",
      type: "assignment",
      typeLabel: "Bài tập",
      course: "Giải tích 1",
      chapter: "Chương 2",
      questionCount: 20,
      minutes: 45,
      dueAt: "2026-12-08T23:59:00.000Z",
      status: "open"
    },
    {
      id: "a2",
      title: "Kiểm tra giữa kỳ",
      subtitle: "Học kỳ I · Năm học 2026–2027",
      type: "exam",
      typeLabel: "Đề kiểm tra",
      course: "Giải tích 1",
      chapter: "Toàn phần",
      questionCount: 20,
      minutes: 30,
      dueAt: "2026-12-10T09:00:00.000Z",
      status: "open"
    },
    {
      id: "a3",
      title: "Giới hạn và tính liên tục",
      subtitle: "Bài tập tự luyện 03 · Chương 1",
      type: "assignment",
      typeLabel: "Bài tập",
      course: "Giải tích 1",
      chapter: "Chương 1",
      questionCount: 15,
      minutes: 30,
      dueAt: "2026-12-06T23:59:00.000Z",
      status: "open"
    },
    {
      id: "a4",
      title: "Tích phân xác định",
      subtitle: "Kiểm tra chương 3",
      type: "exam",
      typeLabel: "Đề kiểm tra",
      course: "Giải tích 2",
      chapter: "Chương 3",
      questionCount: 20,
      minutes: 45,
      dueAt: null,
      status: "draft"
    },
    {
      id: "a5",
      title: "Đạo hàm riêng và vi phân",
      subtitle: "Bài tập tự luyện 02 · Chương 2",
      type: "assignment",
      typeLabel: "Bài tập",
      course: "Giải tích 2",
      chapter: "Chương 2",
      questionCount: 12,
      minutes: 30,
      dueAt: "2026-11-28T23:59:00.000Z",
      status: "closed"
    },
    {
      id: "a6",
      title: "Ôn tập chương 1",
      subtitle: "Bài tập tự luyện 01 · Chương 1",
      type: "assignment",
      typeLabel: "Bài tập",
      course: "Giải tích 1",
      chapter: "Chương 1",
      questionCount: 10,
      minutes: 20,
      dueAt: "2026-11-25T23:59:00.000Z",
      status: "closed"
    }
  ];

  const extraAssignmentTitles = [
    "Đạo hàm và tiếp tuyến",
    "Cực trị hàm số",
    "Nguyên hàm cơ bản",
    "Tích phân từng phần",
    "Tọa độ cực",
    "Chuỗi số và hội tụ",
    "Gradient và đồng mức",
    "Tích phân bội",
    "Trường vectơ",
    "Đường cong không gian",
    "Mặt bậc hai",
    "Ôn tập tổng hợp",
    "Kiểm tra chương 4",
    "Kiểm tra chương 5",
    "Luyện đề cuối kỳ",
    "Luyện đề giữa kỳ",
    "Bài tập nâng cao",
    "Đề thi thử"
  ];

  const extraAssignmentStatus = [
    "open", "draft", "open", "closed", "open", "open", "closed", "draft", "open",
    "closed", "open", "draft", "closed", "open", "draft", "closed", "open", "open"
  ];

  extraAssignmentTitles.forEach(function (title, index) {
    const status = extraAssignmentStatus[index];
    const isExam = index === 1 || index === 6 || index === 12 || index === 13;
    assignments.push({
      id: "a" + (index + 7),
      title: title,
      subtitle: (isExam ? "Đề kiểm tra" : "Bài tập tự luyện") + " · Lớp CTK" + (47 + (index % 3)) + "A",
      type: isExam ? "exam" : "assignment",
      typeLabel: isExam ? "Đề kiểm tra" : "Bài tập",
      course: index % 4 === 2 ? "Giải tích 2" : "Giải tích 1",
      chapter: "Chương " + ((index % 5) + 1),
      questionCount: 10 + (index % 3) * 5,
      minutes: 20 + (index % 4) * 10,
      dueAt: status === "draft" ? null : status === "open"
        ? "2026-12-" + String(5 + (index % 20)).padStart(2, "0") + "T23:59:00.000Z"
        : "2026-11-" + String(5 + (index % 20)).padStart(2, "0") + "T23:59:00.000Z",
      status: status
    });
  });

  const submissionNames = [
    "Nguyễn Minh Đức", "Trần Thủy Linh", "Lê Hoàng Nam", "Phạm Ngọc Anh",
    "Vũ Quang Huy", "Đỗ Bảo Trâm", "Bùi Anh Tuấn", "Hoàng Thu Hà",
    "Ngô Thanh Tùng", "Đặng Khánh Chi", "Trương Gia Hân", "Lý Minh Khoa",
    "Phan Thùy Dương", "Đinh Quốc Bảo", "Nguyễn Hải Yến", "Trần Văn Hùng",
    "Lê Thị Mai", "Phạm Đức Long", "Hoàng Minh Quân", "Vũ Thị Hồng",
    "Bùi Thanh Sơn", "Đỗ Thị Lan", "Nguyễn Trọng Nghĩa", "Trần Bảo Ngọc",
    "Lê Quang Dũng", "Phạm Thu Trang", "Hoàng Văn Tài", "Vũ Minh Châu",
    "Đặng Hữu Phúc", "Ngô Thị Hạnh", "Trương Văn Kiên", "Lý Thị Ngọc",
    "Phan Anh Khoa", "Đinh Thị Thảo", "Nguyễn Xuân Bách", "Trần Thị Kim",
    "Lê Văn Phong", "Phạm Minh Thư", "Hoàng Đức Anh", "Vũ Thị Hà"
  ];

  const submissionScores = [
    null, null, null, 8.5, 3, 3, 2, 3, null, null,
    null, null, null, null, null, null, null,
    7.5, 6.5, 7, 8, 6, 7.5, 8.5, 5.5, 7, 8, 6.5, 7.5, 9, 6, 7,
    8, 7.5, 6.5, 8.5, 5, 7, 9.5, 6.5
  ];

  function padNumber(value) {
    return String(value).padStart(2, "0");
  }

  const submissions = submissionNames.map(function (name, index) {
    const score = submissionScores[index];
    const isDisabled = index === submissionNames.length - 1;
    const status = isDisabled ? "disabled" : score === null ? "pending" : score < 4 ? "weak" : "graded";
    const totalMinutes = 9 * 60 + 42 - index * 2 - (index % 5);
    const hour = Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;
    return {
      id: "s" + (index + 1),
      name: name,
      studentCode: "SV" + (220104 + index),
      classCode: "CTK46A",
      submittedAt: "2026-11-24T" + padNumber(hour) + ":" + padNumber(minute) + ":00",
      status: status,
      score: score,
      feedback: status === "graded"
        ? "Kết quả đúng, vận dụng tốt tích phân từng phần."
        : status === "weak"
          ? "Cần củng cố kỹ năng biến đổi tích phân từng phần."
          : "",
      questionTitle: "Câu 1. Tích phân từng phần",
      questionDesc: "Tính tích phân I = ∫₀¹ x·eˣ dx bằng phương pháp tích phân từng phần. Trình bày rõ các bước biến đổi và kết luận.",
      answerText: "Đặt u = x ⇒ du = dx; dv = eˣ dx ⇒ v = eˣ.\nI = [x·eˣ]₀¹ − ∫₀¹ eˣ dx\n= e − (e − 1) = 1.",
      maxScore: 10,
      type: "Tự luận",
      disabledAt: isDisabled ? "2026-11-24T03:00:00.000Z" : null,
      disabledReason: isDisabled ? "Bài nộp lỗi định dạng ký tự" : ""
    };
  });

  const lectures = [
    {
      id: "l1",
      title: "Đạo hàm và tiếp tuyến",
      course: "Giải tích 1",
      chapter: "Chương 2",
      status: "draft",
      content: "<p><strong>1. Ý nghĩa hình học của đạo hàm</strong></p><p>Đạo hàm tại một điểm là hệ số góc của tiếp tuyến với đồ thị tại điểm đó. Với f(x) = x² − 2x + 1, ta có f'(x) = 2x − 2. Hãy quan sát đồ thị bên dưới và kéo điểm A để thấy tiếp tuyến thay đổi.</p>",
      expression: "x^2-2*x+1",
      xMin: -5,
      xMax: 5,
      tangent: true,
      tangentAt: 2,
      updatedAt: 1796355720000
    },
    {
      id: "l2",
      title: "Giới hạn và tính liên tục",
      course: "Giải tích 1",
      chapter: "Chương 1",
      status: "published",
      content: "<p><strong>1. Giới hạn của hàm số</strong></p><p>Giới hạn mô tả giá trị mà hàm số tiến tới khi biến tiến gần một điểm. Tính liên tục cho biết đồ thị không bị đứt gãy tại điểm đó.</p>",
      expression: "sin(x)/x",
      xMin: -10,
      xMax: 10,
      tangent: false,
      tangentAt: 2,
      updatedAt: 1796031720000
    },
    {
      id: "l3",
      title: "Quy tắc tính đạo hàm",
      course: "Giải tích 1",
      chapter: "Chương 2",
      status: "published",
      content: "<p><strong>1. Các quy tắc cơ bản</strong></p><p>Đạo hàm của tổng, hiệu, tích, thương và hàm hợp giúp tính nhanh đạo hàm của nhiều lớp hàm số khác nhau.</p>",
      expression: "x^3-3*x",
      xMin: -3,
      xMax: 3,
      tangent: true,
      tangentAt: 1,
      updatedAt: 1795853460000
    },
    {
      id: "l4",
      title: "Ứng dụng của tích phân",
      course: "Giải tích 1",
      chapter: "Chương 3",
      status: "closed",
      content: "<p><strong>1. Diện tích hình phẳng</strong></p><p>Tích phân xác định giúp tính diện tích hình phẳng, thể tích vật thể tròn xoay và nhiều đại lượng ứng dụng khác.</p>",
      expression: "x^2",
      xMin: -2,
      xMax: 3,
      tangent: false,
      tangentAt: 1,
      updatedAt: 1795248660000
    },
    {
      id: "l5",
      title: "Tích phân từng phần",
      course: "Giải tích 1",
      chapter: "Chương 3",
      status: "published",
      content: "<p><strong>1. Công thức tích phân từng phần</strong></p><p>∫ u dv = uv − ∫ v du. Phương pháp này hiệu quả với tích của đa thức và hàm mũ, lượng giác hoặc logarit.</p>",
      expression: "x*exp(x)",
      xMin: -2,
      xMax: 2,
      tangent: false,
      tangentAt: 0,
      updatedAt: 1794999060000
    },
    {
      id: "l6",
      title: "Hàm nhiều biến và đạo hàm riêng",
      course: "Giải tích 2",
      chapter: "Chương 1",
      status: "published",
      content: "<p><strong>1. Đạo hàm riêng</strong></p><p>Đạo hàm riêng đo tốc độ biến thiên của hàm theo một biến khi giữ nguyên các biến còn lại.</p>",
      expression: "x^2+2*x",
      xMin: -4,
      xMax: 4,
      tangent: true,
      tangentAt: 1,
      updatedAt: 1794571560000
    },
    {
      id: "l7",
      title: "Tọa độ cực",
      course: "Giải tích 2",
      chapter: "Chương 2",
      status: "draft",
      content: "<p><strong>1. Chuyển đổi tọa độ</strong></p><p>Liên hệ giữa tọa độ cực và Descartes: x = r cos φ, y = r sin φ. Tọa độ cực thuận tiện cho các miền có tính đối xứng tròn.</p>",
      expression: "cos(3*x)",
      xMin: -3.14,
      xMax: 3.14,
      tangent: false,
      tangentAt: 0,
      updatedAt: 1794225960000
    },
    {
      id: "l8",
      title: "Chuỗi số và tiêu chuẩn hội tụ",
      course: "Giải tích 2",
      chapter: "Chương 4",
      status: "closed",
      content: "<p><strong>1. Khái niệm chuỗi số</strong></p><p>Tổng vô hạn các số hạng được gọi là chuỗi số. Chuỗi hội tụ khi dãy tổng riêng có giới hạn hữu hạn.</p>",
      expression: "sin(x)",
      xMin: -6.28,
      xMax: 6.28,
      tangent: false,
      tangentAt: 0,
      updatedAt: 1793880360000
    }
  ];

  const questionBank = [
    {
      id: "q1",
      content: "Tính giới hạn lim (x→2) (x² − 4)/(x − 2).",
      topic: "Giới hạn & liên tục",
      chapter: "Chương 1",
      type: "mcq",
      difficulty: "easy",
      points: 1,
      options: ["0", "2", "4", "Không tồn tại"],
      correctIndex: 2,
      usage: 5,
      archived: false
    },
    {
      id: "q2",
      content: "Hàm số f(x) = 1/(x − 1) liên tục trên khoảng nào?",
      topic: "Giới hạn & liên tục",
      chapter: "Chương 1",
      type: "mcq",
      difficulty: "easy",
      points: 1,
      options: ["R", "(−∞; 1)", "(1; +∞)", "Cả B và C"],
      correctIndex: 3,
      usage: 4,
      archived: false
    },
    {
      id: "q3",
      content: "Trình bày định nghĩa đạo hàm tại một điểm và ý nghĩa hình học.",
      topic: "Đạo hàm",
      chapter: "Chương 2",
      type: "essay",
      difficulty: "medium",
      points: 3,
      options: ["", "", "", ""],
      correctIndex: -1,
      usage: 3,
      archived: false
    },
    {
      id: "q4",
      content: "Tính đạo hàm của hàm số f(x) = x³ − 3x + 2.",
      topic: "Đạo hàm",
      chapter: "Chương 2",
      type: "mcq",
      difficulty: "easy",
      points: 1,
      options: ["3x² − 3", "x² − 3", "3x² + 2", "3x − 3"],
      correctIndex: 0,
      usage: 6,
      archived: false
    },
    {
      id: "q5",
      content: "Viết phương trình tiếp tuyến của đồ thị y = x² tại điểm có hoành độ x₀ = 1.",
      topic: "Đạo hàm",
      chapter: "Chương 2",
      type: "essay",
      difficulty: "medium",
      points: 2,
      options: ["", "", "", ""],
      correctIndex: -1,
      usage: 2,
      archived: false
    },
    {
      id: "q6",
      content: "Đạo hàm của hàm hợp y = sin(2x) là:",
      topic: "Đạo hàm",
      chapter: "Chương 2",
      type: "mcq",
      difficulty: "medium",
      points: 1,
      options: ["cos(2x)", "2cos(2x)", "−2cos(2x)", "2sin(2x)"],
      correctIndex: 1,
      usage: 7,
      archived: false
    },
    {
      id: "q7",
      content: "Tìm các điểm cực trị của hàm số f(x) = x³ − 3x.",
      topic: "Đạo hàm",
      chapter: "Chương 2",
      type: "essay",
      difficulty: "hard",
      points: 3,
      options: ["", "", "", ""],
      correctIndex: -1,
      usage: 1,
      archived: false
    },
    {
      id: "q8",
      content: "Tính tích phân I = ∫₀¹ 2x dx.",
      topic: "Tích phân",
      chapter: "Chương 3",
      type: "mcq",
      difficulty: "easy",
      points: 1,
      options: ["0", "1", "2", "1/2"],
      correctIndex: 1,
      usage: 8,
      archived: false
    },
    {
      id: "q9",
      content: "Tính tích phân I = ∫₀¹ x·eˣ dx bằng phương pháp tích phân từng phần.",
      topic: "Tích phân",
      chapter: "Chương 3",
      type: "essay",
      difficulty: "hard",
      points: 3,
      options: ["", "", "", ""],
      correctIndex: -1,
      usage: 4,
      archived: false
    },
    {
      id: "q10",
      content: "Nguyên hàm của hàm số f(x) = cos x là:",
      topic: "Tích phân",
      chapter: "Chương 3",
      type: "mcq",
      difficulty: "easy",
      points: 1,
      options: ["sin x + C", "−sin x + C", "cos x + C", "tan x + C"],
      correctIndex: 0,
      usage: 5,
      archived: false
    },
    {
      id: "q11",
      content: "Tính diện tích hình phẳng giới hạn bởi y = x² và y = x.",
      topic: "Tích phân",
      chapter: "Chương 3",
      type: "essay",
      difficulty: "medium",
      points: 2,
      options: ["", "", "", ""],
      correctIndex: -1,
      usage: 2,
      archived: false
    },
    {
      id: "q12",
      content: "Chuỗi hình học 1 + 1/2 + 1/4 + … có tổng bằng:",
      topic: "Chuỗi số",
      chapter: "Chương 4",
      type: "mcq",
      difficulty: "easy",
      points: 1,
      options: ["1", "2", "3", "Không hội tụ"],
      correctIndex: 1,
      usage: 3,
      archived: false
    },
    {
      id: "q13",
      content: "Xét sự hội tụ của chuỗi số Σ 1/n².",
      topic: "Chuỗi số",
      chapter: "Chương 4",
      type: "essay",
      difficulty: "medium",
      points: 2,
      options: ["", "", "", ""],
      correctIndex: -1,
      usage: 2,
      archived: false
    },
    {
      id: "q14",
      content: "Tiêu chuẩn tỉ số kết luận chuỗi hội tụ khi:",
      topic: "Chuỗi số",
      chapter: "Chương 4",
      type: "mcq",
      difficulty: "hard",
      points: 1,
      options: ["lim |aₙ₊₁/aₙ| > 1", "lim |aₙ₊₁/aₙ| = 1", "lim |aₙ₊₁/aₙ| < 1", "lim aₙ = 0"],
      correctIndex: 2,
      usage: 4,
      archived: false
    },
    {
      id: "q15",
      content: "Tìm gradient của hàm số f(x; y) = x² + y² tại điểm (1; 2).",
      topic: "Nhiều biến",
      chapter: "Chương 5",
      type: "mcq",
      difficulty: "medium",
      points: 1,
      options: ["(2; 4)", "(1; 2)", "(2; 2)", "(4; 2)"],
      correctIndex: 0,
      usage: 3,
      archived: false
    },
    {
      id: "q16",
      content: "Trình bày cách xác định cực trị của hàm hai biến bằng đạo hàm riêng cấp hai.",
      topic: "Nhiều biến",
      chapter: "Chương 5",
      type: "essay",
      difficulty: "hard",
      points: 4,
      options: ["", "", "", ""],
      correctIndex: -1,
      usage: 1,
      archived: true
    }
  ];

  const flashcards = [
    { id: "f1", topic: "Giới hạn", front: "Giới hạn của hàm số tại một điểm là gì?", back: "Là giá trị mà f(x) tiến tới khi x tiến gần điểm đó.", example: "lim x→2 x² = 4" },
    { id: "f2", topic: "Giới hạn", front: "Giới hạn kẹp dùng khi nào?", back: "Khi hàm cần tính bị kẹp giữa hai hàm có cùng giới hạn.", example: "0 ≤ x² sin(1/x) ≤ x² nên giới hạn bằng 0" },
    { id: "f3", topic: "Đạo hàm", front: "Định nghĩa đạo hàm tại x₀?", back: "f'(x₀) = lim h→0 [f(x₀ + h) − f(x₀)]/h.", example: "f(x) = x² ⇒ f'(x) = 2x" },
    { id: "f4", topic: "Đạo hàm", front: "Quy tắc đạo hàm của tích?", back: "(uv)' = u'v + uv'.", example: "(x·sin x)' = sin x + x cos x" },
    { id: "f5", topic: "Đạo hàm", front: "Quy tắc đạo hàm của thương?", back: "(u/v)' = (u'v − uv')/v².", example: "(1/x)' = −1/x²" },
    { id: "f6", topic: "Đạo hàm", front: "Đạo hàm của hàm hợp?", back: "[f(g(x))]' = f'(g(x))·g'(x).", example: "(sin 2x)' = 2 cos 2x" },
    { id: "f7", topic: "Đạo hàm", front: "Đạo hàm của sin x và cos x?", back: "(sin x)' = cos x và (cos x)' = −sin x.", example: "(sin 3x)' = 3 cos 3x" },
    { id: "f8", topic: "Đạo hàm", front: "Đạo hàm của eˣ và ln x?", back: "(eˣ)' = eˣ và (ln x)' = 1/x.", example: "(e²ˣ)' = 2e²ˣ" },
    { id: "f9", topic: "Đạo hàm", front: "Phương trình tiếp tuyến tại x₀?", back: "y = f'(x₀)(x − x₀) + f(x₀).", example: "f(x)=x², x₀=1 ⇒ y = 2x − 1" },
    { id: "f10", topic: "Đạo hàm", front: "Điều kiện cực trị của hàm số?", back: "f'(x₀) = 0 và f' đổi dấu khi qua x₀.", example: "f(x)=x² đạt cực tiểu tại x = 0" },
    { id: "f11", topic: "Tích phân", front: "Định nghĩa tích phân xác định?", back: "∫ₐᵇ f(x) dx = F(b) − F(a) với F' = f.", example: "∫₀¹ 2x dx = 1" },
    { id: "f12", topic: "Tích phân", front: "Nguyên hàm của xⁿ?", back: "∫ xⁿ dx = xⁿ⁺¹/(n+1) + C với n ≠ −1.", example: "∫ x³ dx = x⁴/4 + C" },
    { id: "f13", topic: "Tích phân", front: "Công thức tích phân từng phần?", back: "∫ u dv = uv − ∫ v du.", example: "∫ x eˣ dx = eˣ(x − 1) + C" },
    { id: "f14", topic: "Tích phân", front: "Đổi biến số trong tích phân?", back: "Đặt u = g(x) thì du = g'(x) dx, đổi cận tương ứng.", example: "∫ 2x cos(x²) dx = sin(x²) + C" },
    { id: "f15", topic: "Tích phân", front: "Công thức diện tích hình phẳng?", back: "S = ∫ₐᵇ |f(x) − g(x)| dx.", example: "S giữa y=x² và y=x bằng 1/6" },
    { id: "f16", topic: "Tích phân", front: "Công thức thể tích tròn xoay?", back: "V = π ∫ₐᵇ [f(x)]² dx khi quay quanh Ox.", example: "Quay y=√x trên [0;1] được V = π/2" },
    { id: "f17", topic: "Chuỗi số", front: "Chuỗi hình học hội tụ khi nào?", back: "Khi |q| < 1, tổng bằng 1/(1 − q).", example: "1 + 1/2 + 1/4 + … = 2" },
    { id: "f18", topic: "Chuỗi số", front: "Tiêu chuẩn tỉ số là gì?", back: "Nếu lim |aₙ₊₁/aₙ| < 1 thì chuỗi hội tụ.", example: "Σ 1/n! hội tụ theo tiêu chuẩn tỉ số" },
    { id: "f19", topic: "Chuỗi số", front: "Khai triển Taylor của eˣ?", back: "eˣ = 1 + x + x²/2! + x³/3! + …", example: "e ≈ 2,718 với x = 1" },
    { id: "f20", topic: "Chuỗi số", front: "Khai triển Maclaurin của sin x?", back: "sin x = x − x³/3! + x⁵/5! − …", example: "sin 0,1 ≈ 0,0998" },
    { id: "f21", topic: "Tọa độ cực", front: "Liên hệ tọa độ cực và Descartes?", back: "x = r cos φ và y = r sin φ.", example: "r=2, φ=0 ⇒ (2; 0)" },
    { id: "f22", topic: "Tọa độ cực", front: "Đường hoa hồng r = a cos(kφ) có bao nhiêu cánh?", back: "k lẻ cho k cánh, k chẵn cho 2k cánh.", example: "r = cos 3φ có 3 cánh" },
    { id: "f23", topic: "Nhiều biến", front: "Gradient của f(x; y) là gì?", back: "∇f = (∂f/∂x; ∂f/∂y), chỉ hướng tăng nhanh nhất.", example: "f=x²+y² ⇒ ∇f=(2x; 2y)" },
    { id: "f24", topic: "Nhiều biến", front: "Đường đồng mức là gì?", back: "Tập điểm có cùng giá trị f(x; y) = c.", example: "f=x²+y² có đường đồng mức là đường tròn" }
  ];

  const progress = {
    average: 8.4,
    averageDelta: 0.8,
    completionPercent: 78,
    completedLessons: 18,
    totalLessons: 23,
    exercises: 126,
    weeklyExercises: 24,
    studyHours: 18.5,
    goalPercent: 92,
    streakDays: 7,
    weeklyGoal: { done: 4, total: 5 },
    recentScores: [6.5, 7, 7.5, 7, 8, 8.5, 8.2, 9],
    recentExams: [
      { id: "r1", title: "Kiểm tra chương 2: Đạo hàm", date: "2026-05-23", score: 9.0, result: "Xuất sắc" },
      { id: "r2", title: "Luyện tập: Quy tắc tích", date: "2026-05-20", score: 8.2, result: "Hoàn thành" },
      { id: "r3", title: "Kiểm tra: Giới hạn & liên tục", date: "2026-05-17", score: 8.5, result: "Hoàn thành" }
    ],
    mastery: [
      { topic: "Giới hạn & liên tục", percent: 92, tone: "success" },
      { topic: "Đạo hàm", percent: 85, tone: "primary" },
      { topic: "Tích phân", percent: 64, tone: "orange" },
      { topic: "Ứng dụng tích phân", percent: 48, tone: "warning" }
    ]
  };

  const notifications = [
    { id: "n1", role: "teacher", title: "5 bài nộp mới cần chấm", description: "Kiểm tra Giữa kỳ · Giải tích 1 — lớp CTK46A", time: "10 phút trước", read: false },
    { id: "n2", role: "teacher", title: "Sinh viên Hoàng Thu Hà bị cảnh báo yếu", description: "Điểm trung bình dưới 4.0 sau bài kiểm tra giữa kỳ.", time: "1 giờ trước", read: true },
    { id: "n3", role: "teacher", title: "Lịch nộp bài tập tự luyện 04", description: "Hạn nộp 23:59 ngày 08/12/2026.", time: "Hôm qua", read: true },
    { id: "n4", role: "admin", title: "2 tài khoản đang chờ duyệt", description: "Nguyễn Minh An và Trần Khánh Linh vừa đăng ký.", time: "25 phút trước", read: false },
    { id: "n5", role: "admin", title: "Khóa học mới chờ duyệt", description: "Xác suất và thống kê (KH004) cần được xét duyệt.", time: "2 giờ trước", read: true },
    { id: "n6", role: "student", title: "Chuỗi học tập 7 ngày", description: "Bạn đang giữ phong độ rất tốt. Tiếp tục nhé!", time: "Hôm nay", read: false },
    { id: "n7", role: "admin", title: "Báo cáo tháng 6 đã sẵn sàng", description: "Lượt ghi danh tăng 12,5% so với tháng trước.", time: "Hôm qua", read: true },
    { id: "n8", role: "admin", title: "Sao lưu dữ liệu định kỳ hoàn tất", description: "Bản sao lưu lúc 02:00 ngày 03/12/2026 đã được lưu an toàn.", time: "2 ngày trước", read: true },
    { id: "n9", role: "teacher", title: "Bài giảng mới đã được duyệt", description: "Đạo hàm và tiếp tuyến đã được xuất bản cho lớp CTK46A.", time: "2 ngày trước", read: true },
    { id: "n10", role: "teacher", title: "Báo cáo lớp CTK46A đã xuất", description: "Tệp báo cáo kết quả kiểm tra giữa kỳ đã được tải xuống.", time: "3 ngày trước", read: true },
    { id: "n11", role: "student", title: "Điểm kiểm tra giữa kỳ đã có", description: "Bạn đạt 9.0 điểm cho bài Kiểm tra giữa kỳ Giải tích 1.", time: "8 giờ trước", read: false },
    { id: "n12", role: "student", title: "Tài liệu mới: Sổ tay tích phân", description: "Bộ công thức tích phân từng phần đã được thêm vào Góc tự học.", time: "Hôm qua", read: true }
  ];

  const analytics = {
    totalAccounts: 1284,
    accountGrowth: "+12,5% so với tháng trước",
    totalCourses: 6,
    courseBreakdown: "4 đang mở • 1 chờ duyệt • 1 bản nháp",
    totalEnrollments: 523,
    enrollmentsNote: "Tổng 6 tháng đầu năm 2026",
    completionRate: 76,
    completionGrowth: "+8% so với tháng trước",
    monthlyEnrollments: [
      { label: "Tháng 1", value: 48 },
      { label: "Tháng 2", value: 62 },
      { label: "Tháng 3", value: 75 },
      { label: "Tháng 4", value: 88 },
      { label: "Tháng 5", value: 112 },
      { label: "Tháng 6", value: 138 }
    ],
    reportRange: "01/01/2026 – 30/06/2026",
    courseEffectiveness: [
      { title: "Ôn tập Giải tích THPT", enrolled: 215, completion: 82 },
      { title: "Giải tích 1 — Nền tảng", enrolled: 128, completion: 76 },
      { title: "Giải tích 2 — Tích phân", enrolled: 96, completion: 71 }
    ]
  };

  const systemConfig = {
    systemName: "CalculusLab",
    supportEmail: "support@calculuslab.edu.vn",
    timezone: "(UTC+07:00) Hà Nội",
    allowRegistration: true,
    maintenanceMode: false,
    adminInviteCode: "CL-ADMIN-2026",
    requireApproval: true
  };

  const chapterDeepContent = {
    "c1-ch1": {
      realWorldAnalogy: {
        title: "Chiếc cầu sứt đúng một viên gạch",
        story: "Bạn phóng to bức ảnh vệ tinh của một cây cầu bắc qua sông. Ở chính giữa nhịp cầu có đúng một viên gạch bị sứt, nên nếu hỏi “mặt cầu cao bao nhiêu ngay tại vị trí viên gạch?” thì không có câu trả lời chính xác: chỗ đó là một lỗ hổng. Nhưng nếu bạn lùi sang trái hoặc sang phải nửa bước chân, mặt cầu vẫn còn nguyên và cao gần như nhau; càng bước lại gần mép lỗ, con số đo được càng tiến sát một giá trị duy nhất. Toán học gọi giá trị bị “nhắm tới” đó là giới hạn. Còn tính liên tục giống như một mặt cầu lành lặn: muốn đi từ đầu cầu sang đầu kia mà không phải nhảy vọt lên hay tụt hẳn xuống. Cùng lúc đó, khi kim đồng hồ tốc độ của xe máy trôi dần về vạch 0 trong lúc bạn ghì phanh, ta nói tốc độ tức thời đang tiến tới 0 dù xe chưa dừng hẳn: đó cũng là một giới hạn.",
        mapping: [
          { mathTerm: "Giới hạn lim f(x) = L", everydayEquivalent: "Mặt cầu tiến sát một cao độ L khi bạn bước lại gần lỗ gạch" },
          { mathTerm: "x → x₀", everydayEquivalent: "Bước chân ngày càng sát vị trí viên gạch bị sứt" },
          { mathTerm: "f(x₀) không xác định", everydayEquivalent: "Ngay tại lỗ gạch không có mặt cầu để đo" },
          { mathTerm: "Hàm liên tục tại x₀", everydayEquivalent: "Mặt cầu liền mạch, đi qua vị trí đó không bị hẫng" },
          { mathTerm: "Tốc độ tức thời tiến về 0", everydayEquivalent: "Kim đồng hồ tốc độ trôi sát vạch 0 khi xe ghì phanh" }
        ],
        whyItMatters: "Giới hạn là nền móng của toàn bộ Giải tích: đạo hàm được định nghĩa bằng giới hạn của tỉ số, tích phân được định nghĩa bằng giới hạn của tổng, và tính liên tục là điều kiện để các định lý lớn như định lý giá trị trung bình phát biểu được. Hiểu giới hạn là “đi tới gần” chứ không phải “chạm vào” sẽ giúp bạn không bối rối trước các dạng vô định 0/0.",
        },
        plainExplanation: "Hãy tưởng tượng bạn muốn biết mặt cầu cao bao nhiêu khi tiến sát chỗ sứt. Bước thứ nhất, bạn đứng cách lỗ một mét và đo được 2,9 mét. Bước thứ hai, cách nửa mét, đo được 2,95 mét. Cứ thế, mỗi lần bạn tiến gần hơn, con số đo được lại nhích gần về 3 mét. Điều quan trọng là ta không cần đứng đúng vào lỗ gạch; ta chỉ cần biết rằng mọi lần tiến lại gần, kết quả đều bị hút về cùng một giá trị. Trong ví dụ (x² − 1)/(x − 1), thay x = 1 vào sẽ gặp 0/0 vì cả tử và mẫu cùng bằng 0. Nhưng với mọi x khác 1, ta rút gọn được thành x + 1. Khi x tiến tới 1, biểu thức x + 1 tiến tới 2. Vậy giới hạn là 2. Muốn hàm liên tục tại một điểm, cần đủ ba điều kiện: điểm đó thuộc tập xác định, giới hạn tồn tại, và giới hạn đúng bằng giá trị của hàm tại điểm đó.",
        symbolGlossary: [
          { symbol: "lim", pronunciation: "“lim” – giới hạn (limit)", plainMeaning: "Giá trị mà hàm số tiến sát tới khi biến số tiến sát một điểm", example: "lim x→1 (x² − 1)/(x − 1) = 2" },
          { symbol: "x → x₀", pronunciation: "“x tiến tới x không”", plainMeaning: "Biến x đi gần tới x₀ nhưng không nhất thiết bằng x₀", example: "x → 1 nghĩa là x = 0,9; 0,99; 0,999; …" },
          { symbol: "L", pronunciation: "“en” – giới hạn (limit value)", plainMeaning: "Con số mà hàm số đáp xuống khi tiến sát điểm đang xét", example: "Trong ví dụ trên, L = 2" },
          { symbol: "Δx", pronunciation: "“đen-ta x” – số gia của x (increment)", plainMeaning: "Một khoảng thay đổi rất nhỏ của x", example: "Δx = 0,1 nghĩa là dịch chuyển x thêm 0,1" },
          { symbol: "0/0", pronunciation: "“không trên không” – dạng vô định (indeterminate form)", plainMeaning: "Dấu hiệu phải biến đổi thêm, không kết luận ngay là không có giới hạn", example: "(x² − 1)/(x − 1) tại x = 1 cho 0/0" }
        ],
        prerequisiteCheck: [
          { question: "Với x ≠ 1, rút gọn biểu thức (x² − 1)/(x − 1) được kết quả nào?", options: ["x − 1", "x + 1", "x² + 1", "1"], correctIndex: 1, rescueTip: "Dùng hằng đẳng thức hiệu hai bình phương: a² − b² = (a − b)(a + b). Ở đây x² − 1 = (x − 1)(x + 1), triệt tiêu (x − 1) để được x + 1." },
          { question: "Cho f(x) = 2x + 1. Giá trị f(3) bằng bao nhiêu?", options: ["5", "6", "7", "8"], correctIndex: 2, rescueTip: "Thay x = 3 vào biểu thức: f(3) = 2 × 3 + 1 = 7. Kỹ năng thay số chính xác là bước đầu để tính giới hạn." },
          { question: "Phân thức (x + 2)/(x − 3) không xác định tại giá trị nào của x?", options: ["x = −2", "x = 2", "x = 3", "x = 0"], correctIndex: 2, rescueTip: "Phân thức có nghĩa khi mẫu khác 0. Mẫu x − 3 bằng 0 khi x = 3, đó là điểm hàm số không xác định." }
        ],
        commonTraps: [
          { myth: "Tính giới hạn chỉ cần thay số x₀ vào hàm số.", whyWrong: "Cách thay trực tiếp chỉ đúng với hàm liên tục. Nếu gặp dạng vô định 0/0 hoặc ∞/∞ thì phép thay số không cho thông tin gì, phải biến đổi trước.", counterExample: "Thay x = 1 vào (x² − 1)/(x − 1) được 0/0, nhưng giới hạn thật sự bằng 2.", correctWay: "Thử thay số trước; nếu ra dạng vô định thì rút gọn, nhân liên hợp hoặc chia theo bậc cao nhất rồi mới lấy giới hạn." },
          { myth: "Hàm không xác định tại x₀ thì không thể có giới hạn tại x₀.", whyWrong: "Giới hạn chỉ quan tâm những điểm x rất gần x₀ nhưng khác x₀, không quan tâm chính x₀ có thuộc tập xác định hay không.", counterExample: "(x² − 1)/(x − 1) không xác định tại x = 1 nhưng lim x→1 vẫn bằng 2.", correctWay: "Phân biệt rõ “giá trị tại điểm” f(x₀) và “giá trị tiến tới” L; đó cũng là điều kiện để xét tính liên tục." },
          { myth: "Hàm có giới hạn tại x₀ thì tự động liên tục tại x₀.", whyWrong: "Liên tục cần thêm hai điều kiện: f(x₀) phải xác định và phải bằng đúng giới hạn đó.", counterExample: "f(x) = (x² − 1)/(x − 1) có giới hạn 2 tại x = 1 nhưng f(1) không xác định nên gián đoạn tại 1.", correctWay: "Kiểm tra đủ ba bước: x₀ thuộc tập xác định, lim f(x) tồn tại, và lim f(x) = f(x₀)." }
        ],
        interactiveScenario: { prompt: "Kéo thanh trượt để thay đổi khoảng cách Δx từ vị trí viên gạch sứt. Quan sát giá trị đo được tiến sát về đâu khi bạn bước lại gần hơn.", paramLabel: "Độ lệch Δx so với chỗ sứt", unit: "m", min: 0.05, max: 1, step: 0.05, defaultValue: 0.5, formulaNote: "Tại x = 1 + Δx, biểu thức rút gọn thành x + 1 = 2 + Δx. Khi Δx càng nhỏ, giá trị càng tiến về 2 dù tại chính x = 1 hàm không xác định." }
      },
      "c1-ch2": {
        realWorldAnalogy: {
          title: "Đồng hồ tốc độ trên phố và đèn pha khi ôm cua",
          story: "Một chuyến xe khách từ Hà Nội tới Hải Phòng dài 120 km đi hết 2 giờ, nên tốc độ trung bình cả chuyến là 60 km/h. Nhưng nếu bạn chụp ảnh đồng hồ tốc độ đúng vào giây thứ 30, con số có thể là 72 km/h: đó mới là tốc độ tức thời tại đúng một khoảnh khắc. Tốc độ trung bình giống như cát-tông chia đều cả chặng; tốc độ tức thời giống như ánh mắt liếc nhanh vào công-tơ-mét. Đạo hàm chính là cách toán học hạ khoảng thời gian về gần 0 để đổi tốc độ trung bình thành tốc độ tức thời. Còn khi bạn ôm cua buổi tối, chùm sáng đèn pha rọi thẳng ra phía trước theo đúng đường tiếp tuyến với khúc cua: đèn không soi vào bụi cây bên trong hay hàng rào bên ngoài, nó đi thẳng theo hướng mà bánh xe đang chạm đường tại đúng điểm đó.",
          mapping: [
            { mathTerm: "Đạo hàm f'(x₀)", everydayEquivalent: "Con số hiện trên đồng hồ tốc độ tại đúng một giây" },
            { mathTerm: "Tốc độ trung bình Δy/Δx", everydayEquivalent: "120 km chia 2 giờ bằng 60 km/h của cả chuyến" },
            { mathTerm: "Δx → 0", everydayEquivalent: "Rút khoảng thời gian quan sát từ 2 giờ xuống còn 1 giây" },
            { mathTerm: "Tiếp tuyến tại x₀", everydayEquivalent: "Chùm sáng đèn pha rọi thẳng khi xe ôm cua" },
            { mathTerm: "Hệ số góc f'(x₀)", everydayEquivalent: "Độ nghiêng của con đường ngay dưới bánh xe" }
          ],
          whyItMatters: "Đạo hàm biến những câu hỏi “thay đổi nhanh đến mức nào?” thành phép tính: lợi nhuận tăng bao nhanh, nhiệt độ nguội đi bao nhanh, vật rơi nhanh thêm bao nhiêu mỗi giây. Toàn bộ phần khảo sát hàm số và tìm cực trị sau này đều dựa trên việc đọc dấu của đạo hàm.",
        },
        plainExplanation: "Hãy bắt đầu bằng hai điểm A và B trên đồ thị, cách nhau một khoảng h. Độ dốc của đoạn thẳng nối A và B là quãng đường đi thêm chia cho thời gian đi thêm: [f(x₀ + h) − f(x₀)] / h. Đây là tốc độ trung bình trong khoảng h. Bây giờ cho h nhỏ dần: 1 giờ, 1 phút, 1 giây, 0,01 giây. Điểm B trượt dọc theo đồ thị về phía A, cát tuyến AB xoay dần và áp sát vào một đường thẳng duy nhất: tiếp tuyến tại A. Giới hạn của độ dốc cát tuyến khi h tiến về 0 chính là đạo hàm f'(x₀). Vì vậy đạo hàm không phải một công thức thần bí, nó là “tốc độ trung bình khi khoảng quan sát co lại gần bằng không”.",
        symbolGlossary: [
          { symbol: "f'(x₀)", pronunciation: "“ép phẩy tại x không” – đạo hàm (derivative)", plainMeaning: "Tốc độ biến thiên tức thời của f tại x₀, cũng là hệ số góc tiếp tuyến", example: "Với f(x) = x² thì f'(2) = 4" },
          { symbol: "h", pronunciation: "“hát” – số gia (increment)", plainMeaning: "Khoảng cách rất nhỏ giữa x₀ và điểm lân cận x₀ + h", example: "h = 0,01 nghĩa là xét điểm 2,01 cạnh x₀ = 2" },
          { symbol: "Δy/Δx", pronunciation: "“đen-ta y trên đen-ta x” – tỉ số sai phân (difference quotient)", plainMeaning: "Độ dốc của đoạn thẳng nối hai điểm, tức tốc độ trung bình", example: "Δy/Δx = (f(2,1) − f(2))/0,1" },
          { symbol: "Tiếp tuyến (tangent line)", pronunciation: "“tiếp tuyến”", plainMeaning: "Đường thẳng chạm đồ thị tại một điểm và cùng hướng với đồ thị ngay tại đó", example: "y − y₀ = f'(x₀)(x − x₀)" },
          { symbol: "d/dx", pronunciation: "“đê trên đê x” – toán tử đạo hàm", plainMeaning: "Lệnh lấy đạo hàm theo biến x", example: "d(x³)/dx = 3x²" }
        ],
        prerequisiteCheck: [
          { question: "Đạo hàm của f(x) = x² là biểu thức nào?", options: ["x", "2x", "x²/2", "2"], correctIndex: 1, rescueTip: "Quy tắc lũy thừa: đạo hàm của xⁿ là n·xⁿ⁻¹. Với n = 2 ta được 2x." },
          { question: "Đường thẳng y = 3x + 2 có hệ số góc bằng bao nhiêu?", options: ["2", "3", "5", "1/3"], correctIndex: 1, rescueTip: "Ở dạng y = ax + b, hệ số góc chính là a – con số đứng trước x. Ở đây a = 3." },
          { question: "Khai triển (2 + h)² thành đa thức theo h, ta được kết quả nào?", options: ["4 + h²", "4 + 4h + h²", "4 + 2h + h²", "2 + 4h + h²"], correctIndex: 1, rescueTip: "Dùng hằng đẳng thức (a + b)² = a² + 2ab + b² với a = 2, b = h: được 4 + 4h + h²." }
        ],
        commonTraps: [
          { myth: "Vận tốc trung bình cả chuyến chính là vận tốc tức thời tại một thời điểm.", whyWrong: "Vận tốc trung bình san đều toàn bộ hành trình, còn vận tốc tức thời chỉ nói về đúng một khoảnh khắc. Xe có thể dừng đèn đỏ nửa chặng rồi chạy bù rất nhanh.", counterExample: "Cả chuyến 120 km đi 2 giờ cho trung bình 60 km/h, nhưng lúc vượt cầu đồng hồ tốc độ có thể chỉ 72 km/h hoặc 40 km/h.", correctWay: "Luôn hỏi rõ đang tính “trung bình trên đoạn nào” hay “tức thời tại điểm nào”; đạo hàm là giới hạn khi đoạn co về 0." },
          { myth: "Cứ thay h = 0 vào thương [f(x₀ + h) − f(x₀)] / h là ra đạo hàm.", whyWrong: "Thay h = 0 cho 0/0, mẫu bằng 0 nên phép chia không có nghĩa. Ta phải rút gọn h ở tử và mẫu trước rồi mới cho h tiến về 0.", counterExample: "Với f(x) = x², thương là (2x₀h + h²)/h = 2x₀ + h; nếu thay h = 0 ngay từ đầu sẽ không tính được gì.", correctWay: "Khai triển tử số, đặt nhân tử chung h, triệt tiêu với mẫu, rồi mới lấy giới hạn h → 0." },
          { myth: "Đồ thị có góc nhọn thì vẫn có tiếp tuyến duy nhất tại đỉnh góc.", whyWrong: "Tại điểm gấp khúc, hai phía của đồ thị có hai độ dốc khác nhau nên giới hạn của thương không tồn tại; không có một tiếp tuyến duy nhất.", counterExample: "f(x) = |x| tại x = 0: phía phải có độ dốc 1, phía trái có độ dốc −1, nên f'(0) không tồn tại.", correctWay: "Kiểm tra đạo hàm trái và đạo hàm phải; chỉ khi chúng bằng nhau mới kết luận có đạo hàm." }
        ],
        interactiveScenario: { prompt: "Kéo thanh trượt h để thay đổi khoảng thời gian quan sát quanh giây thứ 2. Quan sát tốc độ trung bình trên đoạn h nhỏ dần và tiến về con số trên đồng hồ tốc độ.", paramLabel: "Khoảng quan sát h quanh x₀ = 2", unit: "giây", min: 0.05, max: 1.5, step: 0.05, defaultValue: 0.5, formulaNote: "Với f(x) = x² − 2x + 1, độ dốc cát tuyến từ x₀ = 2 đến 2 + h là [f(2 + h) − f(2)]/h = 2 + h. Khi h → 0, con số này tiến về 2 – đúng bằng tốc độ tức thời f'(2)." }
      },
      "c1-ch3": {
        realWorldAnalogy: {
          title: "Bể nước đầy thất thường và chiếc bình gốm trên bàn xoay",
          story: "Bạn mở vòi nước vào một bể rỗng. Lúc đầu nước chảy rất mạnh, lát sau yếu dần, rồi có lúc mạnh trở lại vì áp lực thay đổi. Nếu chỉ ghi một con số duy nhất kiểu “trung bình mỗi phút 10 lít” thì sẽ tính sai lượng nước thực có, vì vòi không đều. Cách chắc chắn là chia toàn bộ thời gian thành những lát cực mỏng: trong mỗi lát, tưởng như vòi chảy đều với tốc độ đo được tại lát đó; nhân tốc độ với bề dày thời gian rồi cộng tất cả lại. Càng chia mỏng, tổng càng sát lượng nước thật: phép cộng dồn đó chính là tích phân. Chiếc bình gốm trên bàn xoay cũng vậy: người thợ không đắp cùng lúc cả chiếc bình mà kéo đất sét thành từng khoanh tròn mỏng xếp chồng lên nhau. Mỗi khoanh là một đĩa tròn có bán kính thay đổi theo chiều cao, và thể tích cả bình là tổng thể tích các khoanh mỏng ấy.",
          mapping: [
            { mathTerm: "Tích phân ∫ₐᵇ f(x) dx", everydayEquivalent: "Tổng lượng nước cộng dồn từ lúc bắt đầu đến lúc kết thúc" },
            { mathTerm: "dx", everydayEquivalent: "Bề dày rất mỏng của một lát thời gian hoặc một khoanh đất sét" },
            { mathTerm: "f(x)", everydayEquivalent: "Lưu lượng vòi tại thời điểm x, hoặc bán kính của khoanh bình tại độ cao x" },
            { mathTerm: "Nguyên hàm F(x)", everydayEquivalent: "Chiếc đồng hồ tổng đếm lượng nước đã chảy đến thời điểm x" },
            { mathTerm: "π∫[f(x)]² dx", everydayEquivalent: "Thể tích chiếc bình gốm khi xoay đường biên quanh trục" }
          ],
          whyItMatters: "Tích phân không chỉ để tính diện tích dưới cong. Nó là công cụ cộng dồn mọi thứ biến thiên liên tục: lượng nước, quãng đường, công của lực thay đổi, khối lượng của vật có mật độ không đều. Hiểu bản chất “cộng những lát mỏng” sẽ khiến mọi công thức ứng dụng trở nên dễ nhớ.",
        },
        plainExplanation: "Ta muốn tính lượng nước trong bể nhưng vòi chảy lúc mạnh lúc yếu. Hãy chia khoảng thời gian từ a đến b thành nhiều lát nhỏ đều nhau, mỗi lát dày Δt. Trong một lát rất ngắn, lưu lượng gần như không đổi, nên lượng nước trong lát xấp xỉ f(t)·Δt. Cộng tất cả các lát lại được tổng Riemann. Khi số lát tăng vô hạn và mỗi lát mỏng dần, tổng này tiến tới tích phân ∫ₐᵇ f(t) dt. Mối liên hệ kỳ diệu là: nếu gọi F(x) là lượng nước đã chảy tính đến thời điểm x, thì tốc độ tăng của F đúng bằng lưu lượng f(x), tức F'(x) = f(x). Vì thế chỉ cần tìm một nguyên hàm F rồi lấy F(b) − F(a) là ra tổng lượng nước. Với bình gốm, mỗi khoanh mỏng là một đĩa tròn bán kính f(x), dày dx, có thể tích xấp xỉ π·f(x)²·dx; cộng các khoanh lại thành π∫f(x)² dx.",
        symbolGlossary: [
          { symbol: "∫", pronunciation: "“tích phân” – dấu cộng dồn (integral sign)", plainMeaning: "Ký hiệu kéo dài chữ S của chữ “sum”, nghĩa là cộng dồn vô số lát mỏng", example: "∫₀² x² dx là tổng các lát x²·dx từ 0 đến 2" },
          { symbol: "∫ₐᵇ", pronunciation: "“tích phân từ a đến b” – tích phân xác định (definite integral)", plainMeaning: "Cộng dồn trên đoạn từ a tới b và cho ra một con số cụ thể", example: "∫₀² x² dx = 8/3" },
          { symbol: "dx", pronunciation: "“đê x” – vi phân của x (differential)", plainMeaning: "Bề dày vô cùng nhỏ của một lát cắt theo trục x", example: "Mỗi lát là hình chữ nhật cao f(x), rộng dx" },
          { symbol: "F(x)", pronunciation: "“ép của x” – nguyên hàm (antiderivative)", plainMeaning: "Hàm có đạo hàm bằng f(x), dùng để tính nhanh tích phân", example: "Nếu f(x) = x² thì F(x) = x³/3 + C" },
          { symbol: "C", pronunciation: "“xê” – hằng số tích phân (constant of integration)", plainMeaning: "Các nguyên hàm khác nhau chỉ khác một hằng số vì đạo hàm của hằng số bằng 0", example: "∫x² dx = x³/3 + C" }
        ],
        prerequisiteCheck: [
          { question: "Một nguyên hàm của f(x) = x² là hàm nào?", options: ["2x", "x³/3", "x²/2", "3x²"], correctIndex: 1, rescueTip: "Công thức nguyên hàm lũy thừa: ∫xⁿ dx = xⁿ⁺¹/(n + 1) + C. Với n = 2, ta được x³/3." },
          { question: "Tích phân ∫₀² 1 dx (hàm hằng bằng 1 trên đoạn [0; 2]) bằng bao nhiêu?", options: ["0", "1", "2", "4"], correctIndex: 2, rescueTip: "Hàm hằng 1 có nguyên hàm x, nên ∫₀² 1 dx = 2 − 0 = 2. Hình học: diện tích hình chữ nhật cao 1, rộng 2." },
          { question: "Nếu F(x) = x³ thì đạo hàm F'(x) bằng gì?", options: ["3x²", "x²", "x³/3", "3x"], correctIndex: 0, rescueTip: "Đạo hàm xⁿ là n·xⁿ⁻¹, nên (x³)' = 3x². Nguyên hàm và đạo hàm là hai phép ngược nhau." }
        ],
        commonTraps: [
          { myth: "Tích phân luôn là diện tích nên không bao giờ âm.", whyWrong: "Khi đồ thị nằm dưới trục Ox, các lát f(x)·dx mang dấu âm và tích phân xác định sẽ âm. Muốn tính diện tích hình học phải lấy tích phân của |f(x)|.", counterExample: "∫₋₁¹ x dx = 0 dù hai tam giác hai bên trục Ox đều có diện tích 1/2.", correctWay: "Phân biệt “tích phân có dấu” và “diện tích”; tách đoạn tại các nghiệm để xử lý dấu khi cần diện tích." },
          { myth: "Công thức thể tích tròn xoay là π∫f(x) dx.", whyWrong: "Khi quay quanh trục Ox, mỗi lát cắt là một đĩa tròn bán kính f(x) nên diện tích đĩa là π·f(x)², không phải π·f(x). Thiếu bình phương sẽ ra con số hoàn toàn sai.", counterExample: "Quay f(x) = x² trên [0; 2]: V = π∫₀² x⁴ dx = 32π/5, trong khi π∫₀² x² dx = 8π/3 là kết quả sai.", correctWay: "Luôn vẽ một lát cắt mỏng, xác định hình dạng đĩa/vành khuyên, rồi mới viết diện tích mặt cắt nhân với dx." },
          { myth: "Khi tính nguyên hàm, khỏi cần viết hằng số C.", whyWrong: "Mọi hằng số đều có đạo hàm bằng 0, nên x³/3, x³/3 + 5 và x³/3 − 2 đều là nguyên hàm của x². Bỏ C sẽ mất vô số họ nguyên hàm khi làm bài tích phân không xác định.", counterExample: "∫x² dx = x³/3 + C; thiếu C là thiếu điều kiện đúng của họ nguyên hàm.", correctWay: "Với tích phân bất định luôn ghi + C; với tích phân xác định thì C tự triệt tiêu khi lấy F(b) − F(a)." }
        ],
        interactiveScenario: { prompt: "Kéo thanh trượt để thay đổi bán kính R của chiếc bình gốm được tiện trên bàn xoay. Xem thể tích nước mà chiếc bình giữ được thay đổi ra sao.", paramLabel: "Bán kính miệng bình R", unit: "dm", min: 0.5, max: 3, step: 0.1, defaultValue: 2, formulaNote: "Biên dạng bình là f(x) = x² quay quanh trục Ox trên đoạn [0; R]. Mỗi khoanh mỏng có thể tích πx⁴dx, nên V = π∫₀ᴿ x⁴ dx = πR⁵/5. Với R = 2 dm, V = 32π/5 ≈ 20,1 lít." }
      },
      "c1-ch4": {
        realWorldAnalogy: {
          title: "Màn hình radar sân bay và ngọn hải đăng",
          story: "Trên màn hình radar ở đài kiểm soát không lưu, người ta không báo vị trí máy bay bằng “cách trục ngang 30 km, cách trục dọc 40 km” mà bằng hai thông tin tự nhiên hơn: cách trạm radar bao xa và đang ở hướng nào. “Cách 50 km về phía 37 độ” dễ hình dung và dễ ra lệnh điều hướng hơn hẳn một cặp tọa độ ngang–dọc kiểu bàn cờ. Ngọn hải đăng cũng vậy: thủy thủ nhìn tia sáng quét quanh, ghi nhớ tàu mình cách đèn bao nhiêu hải lý và ánh sáng đang chĩnh ở góc nào; mỗi lần hải đăng quay một vòng, con tàu để lại một vệt trên biểu đồ mà đường đi của nó có thể là hình hoa, hình xoắn ốc. Tọa độ cực chính là ngôn ngữ “khoảng cách + góc” ấy, còn phương trình tham số giống như kịch bản chuyển động: tại mỗi thời điểm t, ta biết con tàu đang ở đâu mà không cần viết y theo x.",
          mapping: [
            { mathTerm: "Tọa độ cực (r; φ)", everydayEquivalent: "Vị trí tàu trên radar: khoảng cách tới trạm và góc quay của tia sáng" },
            { mathTerm: "r", everydayEquivalent: "Khoảng cách từ tàu tới ngọn hải đăng (bán kính)" },
            { mathTerm: "φ (theta)", everydayEquivalent: "Góc của tia sáng so với hướng mốc, ví dụ hướng Đông" },
            { mathTerm: "x = r cos φ, y = r sin φ", everydayEquivalent: "Đổi “cách bao xa, hướng nào” sang “cách bao nhiêu cây số theo trục Đông–Bắc”" },
            { mathTerm: "Phương trình tham số (x(t); y(t))", everydayEquivalent: "Nhật ký hải trình ghi vị trí con tàu theo từng mốc thời gian t" }
          ],
          whyItMatters: "Nhiều bài toán có tính quay tròn hoặc đối xứng quanh một tâm sẽ trở nên cực kỳ gọn trong tọa độ cực, thay vì phải viết căn thức phức tạp theo x. Phương trình tham số còn là chìa khóa để mô tả quỹ đạo chuyển động, đường xoắn ốc, và sau này là đường cong không gian trong Giải tích 2.",
        },
        plainExplanation: "Trong tọa độ Descartes quen thuộc, ta định vị một điểm bằng cách đi ngang x bước rồi đi dọc y bước, giống như tìm một ô trên bàn cờ. Trong tọa độ cực, ta đứng tại gốc O, quay một góc φ, rồi đi thẳng một đoạn r theo hướng đó. Hai cách mô tả cùng một điểm nên có liên hệ x = r cos φ và y = r sin φ; ngược lại r = √(x² + y²). Nếu r phụ thuộc vào φ theo một quy luật, ta được một đường cong: r = 2cos(3φ) cho hình hoa ba cánh vì khi φ quay, bán kính lúc dài lúc ngắn và lặp lại ba lần. Với phương trình tham số, ta không viết y theo x mà viết cả x và y theo một biến trung gian t, giống như đạo diễn ghi rõ tại phút thứ t con tàu nằm ở tọa độ nào. Muốn biết tàu đi nhanh hay chậm tại thời điểm t, chỉ cần xem tọa độ thay đổi nhanh đến mức nào khi t nhích lên một chút.",
        symbolGlossary: [
          { symbol: "r", pronunciation: "“a-rờ” – bán kính cực (radial distance)", plainMeaning: "Khoảng cách từ gốc tọa độ tới điểm đang xét", example: "r = 5 nghĩa là điểm cách trạm radar 5 hải lý" },
          { symbol: "φ (hoặc θ)", pronunciation: "“phi” hoặc “tê-ta” – góc cực (polar angle)", plainMeaning: "Góc quay từ trục mốc tới hướng của điểm", example: "φ = 60° nghĩa là hướng lệch 60 độ so với trục Ox" },
          { symbol: "cos φ, sin φ", pronunciation: "“cô-sin phi”, “sin phi” – lượng giác (cosine, sine)", plainMeaning: "Hai hàm chiếu bán kính r xuống trục ngang và trục dọc", example: "Tàu ở r = 10, φ = 30° có x = 10cos30° ≈ 8,66" },
          { symbol: "t", pronunciation: "“tê” – tham số (parameter)", plainMeaning: "Biến điều khiển, thường là thời gian, quyết định điểm đang ở đâu trên đường cong", example: "x(t) = cos t, y(t) = sin t vẽ đường tròn khi t chạy từ 0 đến 2π" },
          { symbol: "r = 2cos(3φ)", pronunciation: "“a-rờ bằng hai cô-sin ba phi” – đường hoa hồng (rose curve)", plainMeaning: "Đường cong cực có bán kính thay đổi tuần hoàn theo góc, tạo các cánh hoa", example: "Với φ = 0, r = 2; với φ = 30°, r = 0" }
        ],
        prerequisiteCheck: [
          { question: "Giá trị của cos 60° bằng bao nhiêu?", options: ["1/2", "√3/2", "√2/2", "1"], correctIndex: 0, rescueTip: "Ghi nhớ bảng lượng giác cơ bản: cos 60° = 1/2, sin 60° = √3/2. Có thể hình dung tam giác đều nửa cạnh." },
          { question: "Điểm nằm trên trục Oy dương, cách gốc 3 đơn vị, có tọa độ cực (r; φ) là gì?", options: ["(3; 0°)", "(3; 90°)", "(0; 3)", "(3; 180°)"], correctIndex: 1, rescueTip: "Trục Oy dương tương ứng góc 90° so với trục Ox, khoảng cách tới gốc là 3. Vậy (r; φ) = (3; 90°)." },
          { question: "Liên hệ nào đúng giữa tọa độ cực và tọa độ Descartes?", options: ["x = r sin φ, y = r cos φ", "x = r cos φ, y = r sin φ", "x = r + cos φ, y = r + sin φ", "x = r/ cos φ, y = r/ sin φ"], correctIndex: 1, rescueTip: "Chiếu bán kính r xuống trục Ox được cạnh kề r·cos φ, chiếu xuống Oy được cạnh đối r·sin φ." }
        ],
        commonTraps: [
          { myth: "Mỗi điểm chỉ có đúng một bộ tọa độ cực (r; φ).", whyWrong: "Cùng một hướng, quay thêm 360° vẫn tới cùng điểm; thậm chí r âm còn cho phép chỉ về hướng ngược lại. Tọa độ cực không duy nhất như tọa độ Descartes.", counterExample: "(2; 30°), (2; 390°) và (−2; 210°) đều mô tả cùng một điểm.", correctWay: "Khi biểu diễn đường cong cực, cần chỉ rõ miền giá trị của φ và chú ý các giá trị r = 0 hoặc r âm để không vẽ thừa, vẽ thiếu cánh." },
          { myth: "Phương trình tham số chỉ là cách viết khác của y = f(x).", whyWrong: "Nhiều đường cong không phải là đồ thị hàm số: đường tròn, hình hoa, đường xoắn đều có thể có hai hoặc nhiều giá trị y tại cùng một x. Tham số t còn mang ý nghĩa thời gian, giúp mô tả chuyển động.", counterExample: "x(t) = cos t, y(t) = sin t cho đường tròn kín; không thể viết gọn thành một hàm y = f(x) đơn trị.", correctWay: "Tách riêng hai hàm x(t) và y(t); khi cần khử tham số mới cố gắng rút t, còn không thì cứ khảo sát theo t." },
          { myth: "Trong r = 2cos(3φ), hệ số 3 chỉ làm hình vẽ to gấp ba.", whyWrong: "Hệ số 2 mới điều khiển kích thước (bán kính tối đa), còn hệ số 3 bên trong cos điều khiển tần số góc, tức số lần bán kính dao động khi φ quay một vòng, tạo ra 3 cánh hoa.", counterExample: "r = 2cos(φ) là đường tròn đường kính 2, còn r = 2cos(3φ) là hoa ba cánh.", correctWay: "Phân biệt hệ số ngoài (biên độ) và hệ số trong (tần số); với cos(nφ) và n lẻ sẽ có n cánh." }
        ],
        interactiveScenario: { prompt: "Kéo thanh trượt để xoay tia radar của ngọn hải đăng. Xem khoảng cách r tới con tàu trên đường hoa hồng thay đổi thế nào theo góc quay.", paramLabel: "Góc quay của tia radar φ", unit: "độ", min: 0, max: 180, step: 5, defaultValue: 20, formulaNote: "Quỹ đạo tàu là r = 2cos(3φ). Khi φ tăng, bán kính lúc dương lúc âm và trở về 0 tại các góc 30°, 90°, 150° – đó là lúc tàu đi ngang qua chân hải đăng." }
      },
      "c1-ch5": {
        realWorldAnalogy: {
          title: "Mỗi bước chỉ đi nửa quãng còn lại và chiếc thước thẳng thay đường cong",
          story: "Một người đứng cách bức tường 1 mét và đặt luật chơi: mỗi bước chỉ được đi đúng một nửa quãng đường còn lại. Bước đầu đi 0,5 m, bước hai đi 0,25 m, bước ba 0,125 m… Sau mười bước, người đó đã đi được 0,999 mét và chỉ còn cách tường chưa đầy 1 milimét. Dù không bước nào chạm hẳn vào tường, tổng độ dài các bước lại tiến sát 1 mét: đó là một chuỗi hội tụ. Còn khi muốn vẽ một đoạn cung tròn trong bản thiết kế, người ta có thể xấp xỉ nó bằng một đoạn thẳng ngắn tại điểm đang xét; đoạn thẳng ấy khớp vị trí và độ nghiêng, nhưng càng ra xa điểm tiếp xúc càng lệch. Thêm một đoạn parabol bám theo độ cong thì sai số thu nhỏ ngoạn mục. Khai triển Taylor chính là nghệ thuật “thay đường cong bằng những chiếc thước ngày càng khớp hơn” quanh một điểm.",
          mapping: [
            { mathTerm: "Chuỗi số Σ aₙ", everydayEquivalent: "Tổng độ dài tất cả các bước chân đã đi" },
            { mathTerm: "Hội tụ", everydayEquivalent: "Tổng các bước dừng lại ở một giới hạn hữu hạn (1 mét) thay vì chạy xa vô tận" },
            { mathTerm: "Số hạng tổng quát 1/2ⁿ", everydayEquivalent: "Độ dài bước thứ n: cứ mỗi lần lại ngắn đi một nửa" },
            { mathTerm: "Khai triển Taylor", everydayEquivalent: "Dùng thước thẳng (bậc 1) rồi thước parabol (bậc 2) để ôm đường cong quanh một điểm" },
            { mathTerm: "Bán kính hội tụ", everydayEquivalent: "Khoảng cách xa nhất mà chiếc thước xấp xỉ còn đáng tin" }
          ],
          whyItMatters: "Máy tính và điện thoại không tính sin, cos hay eˣ bằng phép màu; chúng cộng một số hữu hạn số hạng Taylor đủ tốt. Đồng thời, tư duy chuỗi giúp bạn hiểu vì sao một quá trình lặp mãi vẫn có thể cho kết quả ổn định, và phân biệt khi nào tổng vô hạn là hữu hạn hay bùng nổ.",
        },
        plainExplanation: "Hãy tưởng tượng cộng dồn các bước đi: S₁ = 1/2, S₂ = 1/2 + 1/4 = 3/4, S₃ = 7/8, S₄ = 15/16. Các tổng riêng này cứ nhích gần về 1, cụ thể Sₙ = 1 − 1/2ⁿ. Khoảng cách tới 1 là 1/2ⁿ, nhỏ dần về 0, nên giới hạn của dãy tổng riêng là 1. Đó là chuỗi hình học với công bội q = 1/2, và công thức tổng quát là 1/(1 − q). Nếu q ≥ 1 hoặc q ≤ −1 thì các số hạng không nhỏ dần đủ nhanh, tổng phân kỳ. Với khai triển Taylor, ta muốn xấp xỉ f quanh x₀ bằng đa thức. Bậc 0 chỉ khớp giá trị: f(x₀). Bậc 1 khớp thêm độ nghiêng: f(x₀) + f'(x₀)(x − x₀), đúng bằng tiếp tuyến. Bậc 2 khớp thêm độ cong: cộng f''(x₀)/2! · (x − x₀)². Mỗi bậc thêm vào khớp thêm một tầng biến thiên, nên đa thức bám đường cong ngày càng sát quanh x₀.",
        symbolGlossary: [
          { symbol: "Σ", pronunciation: "“xi-ma” – tổng (summation)", plainMeaning: "Lệnh cộng nhiều số hạng theo một quy luật", example: "Σ 1/2ⁿ = 1/2 + 1/4 + 1/8 + …" },
          { symbol: "aₙ", pronunciation: "“a en” – số hạng tổng quát (general term)", plainMeaning: "Số hạng thứ n của chuỗi, quyết định chuỗi lớn lên hay thu nhỏ", example: "Với aₙ = 1/2ⁿ, số hạng thứ 4 là 1/16" },
          { symbol: "|q| < 1", pronunciation: "“giá trị tuyệt đối của q nhỏ hơn 1” – điều kiện hội tụ (convergence condition)", plainMeaning: "Công bội phải nằm giữa −1 và 1 thì chuỗi hình học mới có tổng hữu hạn", example: "q = 1/2 thỏa mãn; q = 2 thì chuỗi phân kỳ" },
          { symbol: "f⁽ⁿ⁾(x₀)", pronunciation: "“đạo hàm bậc n của ép tại x không” – nth derivative", plainMeaning: "Đạo hàm được lấy n lần liên tiếp rồi thay x₀", example: "Với f(x) = eˣ, mọi f⁽ⁿ⁾(0) đều bằng 1" },
          { symbol: "n!", pronunciation: "“n giai thừa” – factorial", plainMeaning: "Tích các số từ 1 đến n; 3! = 1×2×3 = 6, quy ước 0! = 1", example: "Hệ số của x³ trong khai triển là f'''(x₀)/3!" }
        ],
        prerequisiteCheck: [
          { question: "Tổng 1/2 + 1/4 + 1/8 + … (vô hạn số hạng) bằng bao nhiêu?", options: ["1", "2", "Vô cực", "3/4"], correctIndex: 0, rescueTip: "Đây là cấp số nhân lùi vô hạn với số hạng đầu 1/2, công bội 1/2: tổng = (1/2)/(1 − 1/2) = 1." },
          { question: "Giá trị của 3! (3 giai thừa) bằng bao nhiêu?", options: ["3", "6", "9", "27"], correctIndex: 1, rescueTip: "n! là tích 1×2×…×n. Vậy 3! = 1 × 2 × 3 = 6." },
          { question: "Đạo hàm của sin x là hàm nào?", options: ["cos x", "−cos x", "sin x", "−sin x"], correctIndex: 0, rescueTip: "Quy tắc vòng tròn lượng giác: (sin x)' = cos x, (cos x)' = −sin x. Đây là kiến thức nền để khai triển Taylor của sin." }
        ],
        commonTraps: [
          { myth: "Nếu mỗi bước ngắn hơn bước trước thì chắc chắn không bao giờ tới đích.", whyWrong: "Không bước hữu hạn nào chạm tường, nhưng giới hạn của tổng vô hạn các bước lại đúng bằng 1 mét. Hội tụ nói về giới hạn, không nói về việc có bước nào chạm đích hay không.", counterExample: "Tổng riêng Sₙ = 1 − 1/2ⁿ luôn nhỏ hơn 1 nhưng tiến sát 1 không giới hạn.", correctWay: "Phân biệt “giá trị từng bước” với “tổng các bước”; với chuỗi hình học |q| < 1 dùng công thức a₁/(1 − q)." },
          { myth: "Chuỗi hội tụ chỉ cần các số hạng dần về 0.", whyWrong: "aₙ → 0 là điều kiện cần nhưng chưa đủ. Chuỗi điều hòa 1 + 1/2 + 1/3 + … có số hạng dần về 0 nhưng tổng vẫn tăng vô hạn.", counterExample: "aₙ = 1/n → 0 nhưng Σ 1/n phân kỳ.", correctWay: "Dùng tiêu chuẩn phù hợp (tỉ số, so sánh, tích phân…) thay vì chỉ kiểm tra số hạng tổng quát." },
          { myth: "Khai triển Taylor càng nhiều số hạng thì luôn đúng trên toàn bộ trục số.", whyWrong: "Mỗi chuỗi Taylor chỉ hội tụ trong một khoảng hữu hạn quanh x₀ (bán kính hội tụ), trừ một số hàm đặc biệt như eˣ, sin x, cos x. Ra ngoài khoảng đó đa thức xấp xỉ lệch rất xa.", counterExample: "1/(1 − x) = 1 + x + x² + … chỉ hội tụ khi |x| < 1; tại x = 2 chuỗi thành 1 + 2 + 4 + … phân kỳ trong khi hàm thật bằng −1.", correctWay: "Luôn xác định bán kính hội tụ trước khi dùng khai triển; chỉ tin đa thức xấp xỉ trong vùng hội tụ và đủ gần điểm khai triển." }
        ],
        interactiveScenario: { prompt: "Kéo thanh trượt để tăng số bước bạn thực hiện theo luật “đi nửa quãng còn lại”. Xem tổng quãng đường đã đi tiến sát bức tường ở mức nào.", paramLabel: "Số bước đã thực hiện n", unit: "bước", min: 1, max: 10, step: 1, defaultValue: 4, formulaNote: "Sau n bước, quãng đường còn lại là 1/2ⁿ mét và tổng đã đi là 1 − 1/2ⁿ mét. Khi n tăng, phần còn lại nhỏ dần về 0: chuỗi hình học với q = 1/2 hội tụ về đúng 1 mét." }
      },
      "c2-ch1": {
        realWorldAnalogy: {
          title: "Bốn vật thể quen thuộc quanh ta",
          story: "Hãy nhìn quanh phòng học. Quả bóng bầu dục hay trái bóng rugby có dạng thuôn dài ở hai đầu: đó là một ellipsoid, mọi lát cắt ngang hay dọc đều là đường tròn hoặc elip khép kín. Chiếc chảo thu sóng vệ tinh lắp trên ban công có lòng chảo cong lõm đều đặn: đó là một paraboloid, cắt ngang ra hình tròn còn cắt dọc ra hình parabol, và tín hiệu từ vệ tinh rơi vào đều hội tụ về một điểm. Một chiếc yên ngựa đặt trên khung: theo hướng trước sau lưng yên võng xuống, còn theo hướng hai bên đùi yên lại cong vồng lên; mặt cong vừa lõm vừa lồi ấy là paraboloid hypebol. Cuối cùng, tháp giải nhiệt của nhà máy điện có dáng eo thắt ở giữa rồi loe ra hai đầu: đó là một hyperboloid một tầng, được tạo bởi các đường thẳng xiên chạy quanh trục. Mặt bậc hai không phải hình vẽ trừu tượng; chúng là những khuôn mẫu mà kỹ sư và nhà thiết kế dùng hằng ngày.",
          mapping: [
            { mathTerm: "Ellipsoid", everydayEquivalent: "Quả bóng bầu dục/trái bóng rugby khép kín, thuôn ở hai đầu" },
            { mathTerm: "Paraboloid", everydayEquivalent: "Chảo thu sóng vệ tinh lõm đều, hứng tín hiệu về tiêu điểm" },
            { mathTerm: "Paraboloid hypebol", everydayEquivalent: "Chiếc yên ngựa: một hướng võng xuống, hướng vuông góc vồng lên" },
            { mathTerm: "Hyperboloid một tầng", everydayEquivalent: "Tháp giải nhiệt nhà máy điện thắt eo ở giữa, loe ở hai đầu" },
            { mathTerm: "Lát cắt (trace)", everydayEquivalent: "Mặt phẳng cắt ngang/ dọc vật thể để lộ ra đường tròn, elip hay parabol" }
          ],
          whyItMatters: "Nhận diện mặt bậc hai giúp bạn đọc bản vẽ kỹ thuật, thiết kế ăng-ten, mô phỏng chảo gương, và chuẩn bị nền tảng cho đạo hàm riêng, tích phân mặt. Khi biết “hình gì”, bạn biết ngay dùng hệ tọa độ nào cho gọn và lát cắt nào cho dễ tính.",
        },
        plainExplanation: "Mặt bậc hai là tập hợp các điểm (x; y; z) thỏa một phương trình bậc hai theo cả ba biến, ví dụ x²/a² + y²/b² + z²/c² = 1. Cách đọc dễ nhất là cắt vật thể bằng các mặt phẳng song song với mặt tọa độ rồi xem đường cắt có dạng gì. Với ellipsoid, cắt ngang ở độ cao z cố định ta được elip; cắt đúng giữa được elip lớn nhất; lên đỉnh elip teo thành một điểm. Với paraboloid z = x² + y², cắt ngang z = h > 0 luôn ra đường tròn bán kính √h, còn cắt dọc x = 0 ra parabol. Dấu của các số hạng quyết định hình dáng: ba dấu cộng với vế phải dương cho ellipsoid khép kín; một biến tách riêng thành bậc nhất cho paraboloid mở vô hạn; có dấu trừ thì xuất hiện hyperboloid hoặc yên ngựa. Quan trọng là nhìn phương trình, chuẩn hóa hệ số về 1, rồi đọc dấu và bậc của từng biến.",
        symbolGlossary: [
          { symbol: "x²/a² + y²/b² + z²/c² = 1", pronunciation: "“phương trình chính tắc của ellipsoid”", plainMeaning: "Mặt khép kín có ba bán trục a, b, c theo ba hướng", example: "Với a = b = 1, c = 2 được ellipsoid kéo dài theo trục Oz" },
          { symbol: "z = x² + y²", pronunciation: "“dê bằng x bình cộng y bình” – paraboloid elliptic", plainMeaning: "Mặt lõm hình chén, đáy tại gốc, mở lên trên", example: "Cắt ngang z = 4 được đường tròn bán kính 2" },
          { symbol: "z = x² − y²", pronunciation: "“dê bằng x bình trừ y bình” – paraboloid hypebol (saddle)", plainMeaning: "Mặt yên ngựa: theo trục x thì cong lên, theo trục y thì võng xuống", example: "Tại gốc là điểm yên ngựa, không phải cực trị thật" },
          { symbol: "x²/a² + y²/b² − z²/c² = 1", pronunciation: "“hyperboloid một tầng” (one-sheet hyperboloid)", plainMeaning: "Mặt thắt eo ở giữa như tháp giải nhiệt, kéo dài vô hạn hai phía", example: "Cắt ngang mỗi z đều cho elip, nhỏ nhất tại z = 0" },
          { symbol: "Lát cắt (trace)", pronunciation: "“lát cắt”", plainMeaning: "Đường giao giữa mặt cong và một mặt phẳng tọa độ", example: "Cắt z = x² + y² bởi y = 0 được parabol z = x²" }
        ],
        prerequisiteCheck: [
          { question: "Trong mặt phẳng, phương trình x² + y² = 9 là đường gì?", options: ["Parabol", "Đường tròn bán kính 3", "Elip bán trục 9", "Hyperbol"], correctIndex: 1, rescueTip: "x² + y² = R² là đường tròn tâm gốc bán kính R = √9 = 3. Đây là lát cắt ngang cơ bản của nhiều mặt bậc hai." },
          { question: "Điền vào chỗ trống: x² + 4y² = 4 tương đương với x²/4 + y²/… = 1.", options: ["1", "2", "4", "16"], correctIndex: 0, rescueTip: "Chia cả hai vế cho 4: x²/4 + y² = 1, nên mẫu của y² là 1. Đây là elip bán trục 2 và 1." },
          { question: "Nếu z = x² + y² thì tại điểm (x; y) = (1; 2), giá trị z bằng bao nhiêu?", options: ["3", "5", "9", "1"], correctIndex: 1, rescueTip: "Thay x = 1, y = 2: z = 1² + 2² = 1 + 4 = 5. Điểm này nằm trên chảo paraboloid." }
        ],
        commonTraps: [
          { myth: "Hễ thấy phương trình có x², y², z² là chắc chắn ellipsoid.", whyWrong: "Hình dạng phụ thuộc vào dấu của các hệ số và việc thiếu hay đủ biến. Dấu trừ có thể tạo hyperboloid hoặc yên ngựa; thiếu một biến bình phương có thể là paraboloid; vế phải bằng 0 có thể là mặt nón.", counterExample: "z = x² + y² chỉ có hai biến bình phương nên là paraboloid mở vô hạn, không khép kín như ellipsoid.", correctWay: "Chuẩn hóa phương trình về dạng chính tắc, đếm số biến bình phương và xét dấu từng số hạng trước khi kết luận." },
          { myth: "Mặt bậc hai lúc nào cũng là một mặt kín như quả bóng.", whyWrong: "Chỉ ellipsoid là khép kín và bị chặn. Paraboloid, hyperboloid, mặt nón đều trải dài ra vô hạn theo ít nhất một hướng.", counterExample: "Chảo vệ tinh z = x² + y² cao mãi không có nắp; tháp giải nhiệt cũng kéo dài vô hạn hai đầu trong mô hình lý thuyết.", correctWay: "Xem lát cắt ngang ở độ cao lớn: nếu bán kính tăng mãi hoặc phương trình mất dấu hiệu khép kín thì mặt không bị chặn." },
          { myth: "Paraboloid hypebol (yên ngựa) có điểm thấp nhất tại gốc tọa độ.", whyWrong: "Tại gốc, theo hướng x hàm tăng nhưng theo hướng y hàm lại giảm. Vì thế gốc là điểm yên ngựa, không phải cực tiểu hay cực đại: quanh nó có cả điểm cao hơn lẫn thấp hơn.", counterExample: "Với z = x² − y², điểm (0,1;-0,1) có z = −0,01 < 0 trong khi (0,1;0) có z = 0,01 > 0.", correctWay: "Kiểm tra dấu theo từng hướng độc lập; điểm dừng chỉ là cực trị khi mọi hướng đều tăng hoặc đều giảm." }
        ],
        interactiveScenario: { prompt: "Kéo thanh trượt để thay đổi độ cao z và quan sát lát cắt ngang của quả bóng bầu dục (ellipsoid) thu nhỏ dần về hai đầu.", paramLabel: "Độ cao lát cắt z", unit: "dm", min: 0, max: 2, step: 0.1, defaultValue: 1, formulaNote: "Với ellipsoid x²/4 + y² + z²/4 = 1, lát cắt ngang tại độ cao z là elip x²/4 + y² = 1 − z²/4. Bán trục ngang bằng 2√(1 − z²/4), bán trục dọc bằng √(1 − z²/4): càng lên gần đỉnh z = 2, lát cắt càng teo nhỏ." }
      },
      "c2-ch2": {
        realWorldAnalogy: {
          title: "Bản đồ địa hình leo núi",
          story: "Khi mua một tấm bản đồ địa hình để leo núi, bạn thấy những đường cong uốn lượn xếp lớp, trên đó ghi các con số độ cao: 200 m, 400 m, 600 m… Đó là các đường đồng mức. Nếu bạn men theo một đường đồng mức, dù đi bộ hàng cây số bạn vẫn giữ nguyên độ cao, không leo lên mà cũng chẳng tụt xuống: tốn sức ngang như đi trên mặt phẳng. Muốn lên đỉnh nhanh nhất, bạn phải rời đường đồng mức và bước theo hướng vuông góc với nó, hướng về phía các đường đồng mức dày đặc hơn. Mũi tên chỉ hướng dốc nhất ấy chính là vectơ gradient. Gió và dòng nước cũng hành xử y hệt: chúng chảy xuống theo hướng ngược gradient của độ cao, vuông góc với đường đồng mức.",
          mapping: [
            { mathTerm: "Đường đồng mức f(x; y) = c", everydayEquivalent: "Đường mòn trên bản đồ nối các điểm cùng độ cao" },
            { mathTerm: "Đi dọc đường đồng mức", everydayEquivalent: "Đi ngang sườn núi, không tốn sức leo" },
            { mathTerm: "Gradient ∇f", everydayEquivalent: "Mũi tên chỉ hướng dốc nhất lên đỉnh núi tại chỗ bạn đứng" },
            { mathTerm: "∇f vuông góc với đường đồng mức", everydayEquivalent: "Hướng leo dốc nhất luôn vuông góc với đường đi ngang sườn" },
            { mathTerm: "Điểm dừng ∇f = 0", everydayEquivalent: "Mặt đất phẳng nơi đỉnh núi, đáy thung lũng hoặc đèo yên ngựa" }
          ],
          whyItMatters: "Gradient là “la bàn” của tối ưu hóa: thuật toán huấn luyện mạng nơ-ron hay tìm phương án tiết kiệm chi phí đều đi ngược hoặc xuôi gradient. Hiểu nó như mũi tên dốc nhất giúp bạn không nhầm dấu khi cần leo lên hay tụt xuống.",
        },
        plainExplanation: "Hàm hai biến f(x; y) có thể hình dung như một địa hình: mỗi điểm (x; y) có một độ cao z = f(x; y). Đạo hàm riêng theo x, ký hiệu fₓ, cho biết nếu chỉ bước theo hướng trục x thì độ cao thay đổi nhanh thế nào; tương tự f_y cho hướng trục y. Ghép hai con số đó thành một mũi tên (fₓ; f_y) ta được gradient. Tại sao nó vuông góc với đường đồng mức? Vì dọc theo đường đồng mức độ cao không đổi, nên mũi tên chỉ hướng thay đổi mạnh nhất không thể có thành phần dọc theo đường đó; nó buộc phải chĩa thẳng ra ngoài. Độ dài của gradient cho biết mức dốc: mũi tên càng dài, đường đồng mức quanh đó càng sít nhau, leo càng mệt. Còn khi đi theo một hướng bất kỳ tạo với gradient góc α, tốc độ thay đổi của độ cao đúng bằng |∇f|·cos α, lớn nhất khi α = 0 và bằng 0 khi α = 90°.",
        symbolGlossary: [
          { symbol: "∂f/∂x", pronunciation: "“đạo hàm riêng của ép theo x” – partial derivative", plainMeaning: "Tốc độ đổi của f theo hướng x khi giữ y đứng yên", example: "Với f = x² + 3xy, ∂f/∂x = 2x + 3y" },
          { symbol: "∇f (grad f)", pronunciation: "“gra-đi-en của ép” – gradient", plainMeaning: "Vectơ ghép các đạo hàm riêng, chỉ hướng tăng nhanh nhất của f", example: "f = x² + y² tại (1; 2) có ∇f = (2; 4)" },
          { symbol: "∇f ⟂ đường đồng mức", pronunciation: "“vuông góc” – orthogonal", plainMeaning: "Gradient vuông góc với đường mà trên đó giá trị f không đổi", example: "Tại (1; 2), đường đồng mức x² + y² = 5 có tiếp tuyến vuông góc với (2; 4)" },
          { symbol: "Dᵤf = ∇f · u", pronunciation: "“đạo hàm theo hướng” – directional derivative", plainMeaning: "Tốc độ đổi của f khi bước theo hướng vectơ đơn vị u", example: "u tạo 60° với gradient thì Dᵤf = |∇f|·cos60° = |∇f|/2" },
          { symbol: "Hàm nhiều biến (multivariable function)", pronunciation: "“hàm nhiều biến”", plainMeaning: "Hàm nhận nhiều hơn một biến đầu vào và trả về một giá trị, ví dụ độ cao theo kinh độ và vĩ độ", example: "f(x; y) = x² + 2y²" }
        ],
        prerequisiteCheck: [
          { question: "Với f(x; y) = x² + 3xy, đạo hàm riêng ∂f/∂x bằng biểu thức nào?", options: ["2x + 3y", "2x + 3xy", "3x", "2x"], correctIndex: 0, rescueTip: "Khi lấy đạo hàm riêng theo x, coi y là hằng số. Đạo hàm của x² là 2x, còn 3xy coi y là số nên có đạo hàm 3y. Cộng lại: 2x + 3y." },
          { question: "Tích vô hướng của hai vectơ (2; 4) và (1; 0) bằng bao nhiêu?", options: ["2", "4", "6", "0"], correctIndex: 0, rescueTip: "Tích vô hướng (a; b)·(c; d) = ac + bd. Vậy 2×1 + 4×0 = 2. Đây là cách tính đạo hàm theo hướng." },
          { question: "Vectơ nào sau đây có độ dài (độ lớn) bằng 1?", options: ["(1; 1)", "(3; 4)", "(3/5; 4/5)", "(2; 0)"], correctIndex: 2, rescueTip: "Vectơ đơn vị phải có độ dài √(a² + b²) = 1. Với (3/5; 4/5), độ dài là √(9/25 + 16/25) = √1 = 1." }
        ],
        commonTraps: [
          { myth: "Gradient luôn vuông góc với mọi đường cong đi qua điểm đang xét.", whyWrong: "Gradient chỉ vuông góc với đường đồng mức (đường mức của chính hàm f). Với một đường bất kỳ khác, góc giữa chúng phụ thuộc vào hướng của đường đó.", counterExample: "Tại (1; 2) với f = x² + y², gradient (2; 4) vuông góc với tiếp tuyến đường tròn x² + y² = 5, nhưng không vuông góc với đường thẳng y = x đi qua điểm gần đó.", correctWay: "Xác định đúng đường đồng mức f = const trước, rồi mới dùng tính chất vuông góc." },
          { myth: "Gradient chỉ hướng xuống dốc nhanh nhất vì giống dòng nước chảy.", whyWrong: "Gradient là hướng tăng nhanh nhất (leo dốc). Dòng nước chảy theo hướng ngược lại, tức −∇f. Nhầm dấu này sẽ biến bài toán leo lên đỉnh thành tụt xuống đáy.", counterExample: "f = x² + y² có ∇f = (2x; 2y) luôn chĩa ra xa gốc, tức lên trên; nước chảy về gốc theo −∇f.", correctWay: "Nhớ: ∇f hướng lên dốc (ascent); −∇f hướng xuống dốc (descent); kiểm tra bằng một bước nhỏ f(x + ε∇f) > f(x)." },
          { myth: "Đi dọc đường đồng mức thì độ cao vẫn thay đổi đôi chút nên vẫn mệt.", whyWrong: "Theo định nghĩa, mọi điểm trên một đường đồng mức đều có cùng giá trị f, nên độ cao không đổi. Thành phần thay đổi dọc đường đúng bằng 0.", counterExample: "Trên đường x² + y² = 5, các điểm (1; 2), (√5; 0), (0; √5) đều cho f = 5.", correctWay: "Phân biệt “đi dọc tiếp tuyến đường đồng mức” (f không đổi) với “đi lệch khỏi đường” (f thay đổi)." }
        ],
        interactiveScenario: { prompt: "Bạn đang đứng trên sườn núi tại điểm (1; 1) của địa hình T(x; y) = x² + 2y². Kéo thanh trượt để chọn hướng bước đi và xem bạn leo nhanh nhất ở hướng nào.", paramLabel: "Hướng bước đi θ so với trục Đông", unit: "độ", min: 0, max: 180, step: 15, defaultValue: 45, formulaNote: "Tại (1; 1), gradient là ∇T = (2; 4), hướng dốc nhất θ ≈ 63°. Độ dốc theo hướng θ là 2cosθ + 4sinθ; đạt lớn nhất √20 ≈ 4,47 khi đi đúng hướng gradient và bằng 0 khi đi dọc đường đồng mức (θ ≈ 153°)." }
      },
      "c2-ch3": {
        realWorldAnalogy: {
          title: "Hồ nước sâu chỗ nông và chiếc bánh pizza rắc nhân không đều",
          story: "Một cái hồ không phải lòng chảo đáy bằng phẳng: chỗ giữa sâu 4 mét, gần bờ chỉ sâu nửa mét, lại có mỏm đá ngầm nhô lên. Muốn biết hồ chứa bao nhiêu mét khối nước, bạn không thể lấy độ sâu trung bình nhân diện tích một cách thô sơ; hãy tưởng tượng kẻ lên mặt hồ một tấm lưới ô vuông thật nhỏ. Mỗi ô có đáy gần như bằng phẳng ở độ sâu đo được, nên lượng nước dưới ô xấp xỉ độ sâu × diện tích ô. Cộng hàng nghìn ô nhỏ lại, càng thu nhỏ lưới tổng càng chính xác: đó là tích phân bội hai lớp. Chiếc bánh pizza cũng vậy: đầu bếp rắc phô mai dày kín ở giữa rồi thưa dần ra viền. Muốn tính khối lượng phô mai, ta chia bánh thành những ô vuông nhỏ, mỗi ô cân được gần đúng theo mật độ tại tâm ô, rồi cộng tất cả lại. Nếu bánh tròn, dùng các ô theo tọa độ cực (vòng tròn và tia) sẽ tự nhiên hơn lưới vuông.",
          mapping: [
            { mathTerm: "∬_D f(x; y) dA", everydayEquivalent: "Tổng lượng nước dưới đáy hồ, hoặc tổng khối lượng phô mai trên bánh" },
            { mathTerm: "dA = dx dy", everydayEquivalent: "Một ô lưới nhỏ xíu phủ trên mặt hồ/mặt bánh" },
            { mathTerm: "f(x; y)", everydayEquivalent: "Độ sâu của nước tại ô, hoặc mật độ phô mai tại ô" },
            { mathTerm: "Miền lấy tích phân D", everydayEquivalent: "Đường viền mặt hồ hoặc chu vi chiếc bánh" },
            { mathTerm: "dA = r dr dφ (tọa độ cực)", everydayEquivalent: "Ô lưới hình quạt: bề rộng góc nhân bề dày vòng tròn, phải nhớ hệ số r" }
          ],
          whyItMatters: "Tích phân bội là công cụ tính các đại lượng tổng hợp trên vật thể có mật độ hoặc hình dáng thay đổi: khối lượng, trọng tâm, mô-men quán tính, xác suất trên miền. Nó cũng là bước đệm tới tích phân mặt và định lý Stokes, Green, Gauss trong Giải tích 2.",
        },
        plainExplanation: "Với một biến, ta cộng các lát mỏng dọc theo trục x. Với hai biến, ta cộng các cột nhỏ dựng trên từng ô lưới trên mặt phẳng: mỗi cột có đáy dx·dy và chiều cao f(x; y), thể tích xấp xỉ f(x; y)·dx·dy. Cộng dồn theo hai lượt: trước hết cộng dọc theo y để gom thành một hàng, rồi cộng các hàng theo x. Tương ứng ta tính tích phân lặp: lấy tích phân theo y trước (coi x là hằng số), sau đó lấy tích phân kết quả theo x. Điều quan trọng là cận của tích phân trong: có thể phụ thuộc vào biến còn lại nếu miền không phải hình chữ nhật. Khi miền là hình tròn hoặc có đối xứng quay, đổi sang x = r cos φ, y = r sin φ; nhưng phải nhớ yếu tố diện tích đổi thành r dr dφ, vì một ô nhỏ ở xa tâm rộng hơn ô gần tâm.",
        symbolGlossary: [
          { symbol: "∬", pronunciation: "“hai lớp tích phân” – double integral", plainMeaning: "Cộng dồn các khối nhỏ trên một miền phẳng hai chiều", example: "∬_D f dA = khối lượng nếu f là mật độ" },
          { symbol: "∭", pronunciation: "“ba lớp tích phân” – triple integral", plainMeaning: "Cộng dồn các ô nhỏ trong một miền không gian ba chiều", example: "∭_V 1 dV = thể tích khối V" },
          { symbol: "dA", pronunciation: "“đê a” – yếu tố diện tích (area element)", plainMeaning: "Một mẩu diện tích vô cùng nhỏ, bằng dx dy trong tọa độ Descartes", example: "Diện tích miền D = ∬_D dA" },
          { symbol: "r dr dφ", pronunciation: "“a-rờ đê a-rờ đê phi” – yếu tố diện tích cực", plainMeaning: "Diện tích ô lưới hình quạt trong tọa độ cực; hệ số r bắt buộc phải có", example: "Hình tròn bán kính R: diện tích = ∫₀²π ∫₀ᴿ r dr dφ = πR²" },
          { symbol: "Miền D (domain)", pronunciation: "“miền D”", plainMeaning: "Tập hợp các điểm trên mặt phẳng mà ta lấy tổng", example: "Bánh pizza bán kính 20 cm có miền D: 0 ≤ r ≤ 20" }
        ],
        prerequisiteCheck: [
          { question: "Tích phân ∫₀² 2x dx bằng bao nhiêu?", options: ["2", "4", "8", "16"], correctIndex: 1, rescueTip: "Nguyên hàm của 2x là x². Vậy ∫₀² 2x dx = 2² − 0² = 4. Đây là bước cộng dồn một chiều trước khi làm tích phân lặp." },
          { question: "Tính ∫₀¹ (x + y) dy (coi x là hằng số).", options: ["x + 1/2", "1/2", "x", "x²/2"], correctIndex: 0, rescueTip: "Nguyên hàm theo y của x + y là x·y + y²/2. Thay cận 1 và 0: (x + 1/2) − 0 = x + 1/2." },
          { question: "Diện tích hình tròn bán kính R là bao nhiêu?", options: ["2πR", "πR²", "πR", "4πR²"], correctIndex: 1, rescueTip: "Diện tích hình tròn là πR². Đây là kết quả tiêu chuẩn của tích phân bội trong tọa độ cực." }
        ],
        commonTraps: [
          { myth: "Tích phân bội luôn bằng tích của hai tích phân một biến.", whyWrong: "Chỉ đúng khi f(x; y) tách được thành g(x)·h(y) và miền là hình chữ nhật độc lập. Với miền cong hoặc hàm ràng buộc hai biến, không thể tách như vậy.", counterExample: "Trên miền tam giác 0 ≤ y ≤ x ≤ 1, cận của y phụ thuộc x nên không thể viết thành tích hai tích phân rời rạc.", correctWay: "Xác định đúng miền D, vẽ hình, chọn thứ tự tích phân và cận trong theo biến còn lại." },
          { myth: "Đổi sang tọa độ cực chỉ cần thay x² + y² bằng r², còn dA giữ nguyên.", whyWrong: "Diện tích ô lưới cực không phải dr dφ mà là r dr dφ. Quên hệ số r sẽ ra sai số nghiêm trọng, thậm chí tính diện tích hình tròn ra 2πR thay vì πR².", counterExample: "∫₀²π ∫₀ᴿ dr dφ = 2πR (chu vi, sai); ∫₀²π ∫₀ᴿ r dr dφ = πR² (đúng).", correctWay: "Mỗi lần đổi biến phải tính hệ số Jacobian; với tọa độ cực hệ số là r." },
          { myth: "Mọi tích phân bội đều phải chọn cận từ 0 đến 1 hoặc cận đối xứng.", whyWrong: "Cận hoàn toàn do miền D quyết định. Tự ý lấy cận đẹp sẽ tính tổng trên miền khác với đề bài.", counterExample: "Miền bánh pizza bán kính 20 cm có r chạy từ 0 đến 20, không phải 0 đến 1.", correctWay: "Vẽ miền và chiếu lên trục để đọc cận; cận trong có thể là hàm của biến ngoài." }
        ],
        interactiveScenario: { prompt: "Kéo thanh trượt để thay đổi bán kính chiếc bánh pizza có lớp phô mai dày ở giữa và thưa dần ra viền. Xem tổng khối lượng phô mai thay đổi thế nào.", paramLabel: "Bán kính bánh pizza R", unit: "cm", min: 10, max: 30, step: 1, defaultValue: 20, formulaNote: "Mật độ phô mai σ(r) = 0,1 + 0,02r (g/cm²). Khối lượng M = ∫₀²π ∫₀ᴿ σ(r)·r dr dφ = 2π(0,05R² + 0,02R³/3) = πR²(0,1 + 0,04R/3) gam. Bánh R = 20 cm cần khoảng 461 g phô mai." }
      },
      "c2-ch4": {
        realWorldAnalogy: {
          title: "Bản đồ hướng gió và xoáy nước quanh miệng cống",
          story: "Mỗi tối trên bản tin thời tiết, ngoài đường đi của bão người ta còn chiếu một tấm bản đồ dày đặc những mũi tên: mỗi mũi tên đặt tại một trạm khí tượng cho biết gió đang thổi về hướng nào và mạnh đến đâu. Tại chỗ này gió nhẹ hắt, nơi kia gió giật mạnh hơn, nhưng tất cả cùng tạo thành một bức tranh có quy luật: đó là trường vectơ. Trên mặt sông, dòng chảy cũng vậy: thả một chiếc lá, nó trôi theo mũi tên tại đúng chỗ nó đang nằm, rồi sang chỗ mới lại theo mũi tên mới. Đến gần miệng cống thoát nước, nước không chảy thẳng mà lượn thành những vòng xoáy tròn; độ mạnh của vòng xoáy ấy chính là “độ xoáy” (curl). Còn nếu bạn căng một tấm lưới chắn ngang dòng chảy, lượng nước đi xuyên qua trong một giây gọi là thông lượng: hình ảnh của tích phân mặt.",
          mapping: [
            { mathTerm: "Trường vectơ F(x; y)", everydayEquivalent: "Bản đồ gió: tại mỗi điểm có một mũi tên hướng và độ mạnh" },
            { mathTerm: "Độ lớn |F|", everydayEquivalent: "Sức gió tại trạm, đo bằng mét trên giây" },
            { mathTerm: "Độ phân kỳ (divergence)", everydayEquivalent: "Nước đang tỏa ra từ một nguồn hay bị hút vào một hố" },
            { mathTerm: "Độ xoáy (curl)", everydayEquivalent: "Mức độ nước lượn thành vòng xoáy quanh miệng cống" },
            { mathTerm: "Thông lượng (flux)", everydayEquivalent: "Lượng nước đi qua một tấm lưới đặt ngang dòng chảy" }
          ],
          whyItMatters: "Trường vectơ là ngôn ngữ của vật lý trường: điện trường, từ trường, trường vận tốc chất lỏng, lực hấp dẫn. Các định lý Green, Stokes, Gauss biến những tích phân đường, tích phân mặt phức tạp thành tích phân miền đơn giản hơn, và đều được diễn giải qua phân kỳ, độ xoáy, thông lượng.",
        },
        plainExplanation: "Một trường vectơ trong mặt phẳng là một quy tắc gán cho mỗi điểm (x; y) một vectơ F(x; y) = (P(x; y); Q(x; y)): P là thành phần ngang, Q là thành phần dọc. Hãy tưởng tượng đặt một chiếc lá nhỏ tại mỗi điểm và xem nó bị đẩy về đâu. Nếu các mũi tên chỉ đều ra xa một tâm, trường đang “phân kỳ” dương tại đó, như vòi nước đang xả; nếu chúng chụm vào một điểm, phân kỳ âm, như nước rút xuống cống. Phân kỳ được tính bằng ∂P/∂x + ∂Q/∂y. Nếu các mũi tên xoay quanh một tâm, trường có độ xoáy; với trường phẳng, độ xoáy theo trục z là ∂Q/∂x − ∂P/∂y. Ví dụ F = (−y; x): tại (1; 0) mũi tên hướng lên (0; 1), tại (0; 1) hướng sang trái (−1; 0), cứ thế xoay ngược chiều kim đồng hồ. Độ xoáy của nó bằng 1 − (−1) = 2 ở mọi nơi, nước xoáy đều quanh gốc.",
        symbolGlossary: [
          { symbol: "F(x; y) = (P; Q)", pronunciation: "“ép của x y bằng P Q” – trường vectơ (vector field)", plainMeaning: "Quy tắc gán một mũi tên cho mỗi điểm trên mặt phẳng", example: "F = (−y; x) tạo dòng xoáy quanh gốc" },
          { symbol: "div F = ∂P/∂x + ∂Q/∂y", pronunciation: "“đi-véc-giăng của ép” – divergence", plainMeaning: "Đo mức độ trường phun ra hay hút vào tại một điểm", example: "F = (x; y) có div F = 2: phun đều ra mọi hướng" },
          { symbol: "curl F = ∂Q/∂x − ∂P/∂y", pronunciation: "“cơ-rồ của ép” – curl (rotor)", plainMeaning: "Đo mức độ trường xoáy quanh một điểm", example: "F = (−y; x) có curl F = 2 tại mọi điểm" },
          { symbol: "∫_C F · dr", pronunciation: "“tích phân đường của ép” – line integral", plainMeaning: "Công do trường đẩy một vật dọc theo đường cong C", example: "Đi một vòng quanh gốc trong trường xoáy cho công khác 0" },
          { symbol: "∬_S F · n dS", pronunciation: "“thông lượng” – flux", plainMeaning: "Lượng trường xuyên qua một mặt theo hướng pháp tuyến n", example: "Thông lượng gió qua cánh buồm" }
        ],
        prerequisiteCheck: [
          { question: "Độ lớn của vectơ (3; 4) bằng bao nhiêu?", options: ["7", "5", "12", "25"], correctIndex: 1, rescueTip: "Độ lớn vectơ (a; b) là √(a² + b²). Vậy √(3² + 4²) = √25 = 5." },
          { question: "Tích vô hướng (1; 2)·(3; 4) bằng bao nhiêu?", options: ["6", "8", "11", "14"], correctIndex: 2, rescueTip: "Nhân từng thành phần rồi cộng: 1×3 + 2×4 = 3 + 8 = 11." },
          { question: "Với F = (P; Q) = (−y; x), đạo hàm riêng ∂Q/∂x bằng bao nhiêu?", options: ["−1", "0", "1", "x"], correctIndex: 2, rescueTip: "Q = x nên lấy đạo hàm theo x được 1; P = −y nên ∂P/∂y = −1. Do đó curl = 1 − (−1) = 2." }
        ],
        commonTraps: [
          { myth: "Trường vectơ chỉ là một mũi tên duy nhất trên hình.", whyWrong: "Trường vectơ là cả một họ mũi tên, mỗi điểm một mũi tên. Một mũi tên đơn lẻ chỉ là giá trị của trường tại một điểm.", counterExample: "Bản đồ gió có hàng nghìn mũi tên; F = (−y; x) cho mũi tên khác nhau tại mỗi tọa độ.", correctWay: "Vẽ nhiều mũi tên tại các điểm mẫu và quan sát quy luật hướng/độ dài chung." },
          { myth: "Mũi tên gió càng dài càng cho biết hướng gió chính xác hơn, còn độ lớn không quan trọng.", whyWrong: "Hướng và độ lớn là hai thông tin độc lập. Mũi tên ngắn vẫn có hướng nhưng sức gió yếu; bỏ qua độ lớn sẽ không tính được thông lượng hay công.", counterExample: "Hai trạm cùng gió hướng Đông, trạm A 2 m/s, trạm B 20 m/s: hướng giống nhau nhưng tác động hoàn toàn khác.", correctWay: "Đọc cả hướng (góc của mũi tên) lẫn độ lớn (độ dài) và ghi nhớ độ dài trên hình thường được vẽ theo tỉ lệ quy ước." },
          { myth: "Nước chảy thẳng thì không có độ xoáy, còn hễ có độ xoáy thì mũi tên phải xoay vòng quanh một tâm lớn.", whyWrong: "Độ xoáy là đại lượng cục bộ: một dòng có thể cong nhẹ hoặc có gradient vận tốc vẫn tạo xoáy nhỏ tại từng điểm. Ngược lại, dòng chảy trong ống thẳng có thể có curl bằng 0 dù trông như nhiều mũi tên song song.", counterExample: "Trường F = (−y; x) có curl bằng 2 ở mọi điểm kể cả điểm xa tâm, dù mũi tên ở đó gần như song song.", correctWay: "Tính curl bằng đạo hàm riêng thay vì chỉ nhìn hình vẽ tổng thể." }
        ],
        interactiveScenario: { prompt: "Kéo thanh trượt để đưa một chiếc lá nhỏ ra xa tâm xoáy nước ở miệng cống. Xem tốc độ xoáy và hướng dòng chảy thay đổi ra sao.", paramLabel: "Khoảng cách tới miệng cống r", unit: "m", min: 1, max: 10, step: 0.5, defaultValue: 4, formulaNote: "Trường dòng xoáy F(x; y) = (−y; x) có tốc độ tại điểm cách tâm r đúng bằng r: càng xa cống nước xoáy càng nhanh. Curl của trường bằng 2 ở mọi nơi, còn div bằng 0 vì nước chỉ xoay mà không phun ra hay rút vào thêm." }
      },
      "c2-ch5": {
        realWorldAnalogy: {
          title: "Tàu lượn siêu tốc và cầu thang xoắn ốc",
          story: "Bạn đang ngồi trên tàu lượn siêu tốc. Ở mỗi giây, vị trí của toa tách rời mặt đất được ghi bằng ba con số: ngang bao xa, dọc bao xa, cao bao nhiêu. Gộp lại thành một mũi tên r(t) từ gốc tọa độ tới toa tàu. Khi tàu lao đi, mũi tên vị trí thay đổi; tốc độ thay đổi ấy là r'(t), vectơ vận tốc luôn chĩa theo phương tiếp tuyến với đường ray tại đúng chỗ tàu đang chạy. Đến khúc cua gắt, dù đồng hồ tốc độ giữ nguyên, bạn vẫn bị ép chặt vào ghế: đó là gia tốc r''(t), mũi tên chỉ vào phía trong của khúc cua. Cầu thang xoắn ốc trong tòa nhà cũng là một đường cong không gian: vừa quay quanh trục, vừa lên cao đều, nên mỗi bước đi vừa đổi hướng ngang vừa đổi độ cao.",
          mapping: [
            { mathTerm: "r(t) = (x(t); y(t); z(t))", everydayEquivalent: "Vị trí của toa tàu lượn tại giây thứ t" },
            { mathTerm: "r'(t) – vectơ vận tốc", everydayEquivalent: "Hướng lao tới và tốc độ của tàu tại giây thứ t" },
            { mathTerm: "|r'(t)| – tốc độ (speed)", everydayEquivalent: "Con số hiện trên đồng hồ tốc độ của tàu" },
            { mathTerm: "r''(t) – vectơ gia tốc", everydayEquivalent: "Cảm giác bị ép vào ghế khi tàu tăng tốc hoặc vào cua" },
            { mathTerm: "Độ cong và độ xoắn", everydayEquivalent: "Mức đường ray bẻ gắt và mức đường ray vặn khỏi mặt phẳng" }
          ],
          whyItMatters: "Mô tả chuyển động bằng hàm vectơ cho phép tính vận tốc, gia tốc, quãng đường đi được và lực cần thiết cho mọi quỹ đạo trong không gian. Đây là nền tảng của cơ học, thiết kế đường ray, robot và đồ họa chuyển động.",
        },
        plainExplanation: "Một đường cong trong không gian thường khó viết dưới dạng hệ phương trình theo x, y. Thay vào đó ta dùng một biến t làm “đồng hồ”: tại thời điểm t, cả ba tọa độ được tính theo t, gộp thành r(t). Cho t chạy, đầu mút của mũi tên r(t) vạch ra đường cong. Muốn biết tức thời vật đang đi về đâu và nhanh bao nhiêu, lấy đạo hàm từng thành phần: r'(t) = (x'(t); y'(t); z'(t)). Vectơ này tiếp tuyến với đường cong, còn độ dài của nó |r'(t)| là tốc độ. Lấy đạo hàm lần nữa được r''(t), cho biết vận tốc đang đổi cả hướng lẫn độ lớn thế nào; ngay cả khi tốc độ không đổi, trên đường tròn r''(t) vẫn khác 0 và luôn hướng vào tâm, tạo cảm giác bị đẩy ngược ra ngoài. Với đường xoắn ốc r(t) = (cos t; sin t; t), mỗi đơn vị thời gian tàu quay một góc 1 radian quanh trục và leo cao thêm 1 đơn vị, nên vận tốc có độ lớn không đổi √2 và gia tốc luôn hướng ngang vào trục.",
        symbolGlossary: [
          { symbol: "r(t)", pronunciation: "“a-rờ của tê” – hàm vectơ vị trí (position vector)", plainMeaning: "Mũi tên từ gốc tọa độ tới vị trí vật tại thời điểm t", example: "r(t) = (cos t; sin t; t)" },
          { symbol: "r'(t)", pronunciation: "“a-rờ phẩy của tê” – vận tốc (velocity vector)", plainMeaning: "Đạo hàm của vị trí, chĩa theo phương tiếp tuyến của quỹ đạo", example: "Với r = (cos t; sin t; t) thì r' = (−sin t; cos t; 1)" },
          { symbol: "|r'(t)|", pronunciation: "“độ lớn của a-rờ phẩy” – tốc độ (speed)", plainMeaning: "Độ dài vectơ vận tốc, là con số dương trên đồng hồ tốc độ", example: "|r'| = √(sin²t + cos²t + 1) = √2" },
          { symbol: "r''(t)", pronunciation: "“a-rờ hai phẩy của tê” – gia tốc (acceleration vector)", plainMeaning: "Đạo hàm của vận tốc, đo sự đổi hướng và đổi tốc độ", example: "r'' = (−cos t; −sin t; 0) luôn chĩa vào trục xoắn ốc" },
          { symbol: "κ (kappa), τ (tau)", pronunciation: "“cáp-pa” – độ cong (curvature), “tao” – độ xoắn (torsion)", plainMeaning: "κ đo mức đường cong bẻ khỏi đường thẳng, τ đo mức nó vặn khỏi một mặt phẳng", example: "Đường xoắn ốc đều có κ = 1/2 và τ = 1/2" }
        ],
        prerequisiteCheck: [
          { question: "Đạo hàm của hàm vectơ r(t) = (cos t; sin t; t) là gì?", options: ["(−sin t; cos t; 1)", "(sin t; −cos t; 1)", "(−sin t; −cos t; 0)", "(cos t; sin t; 0)"], correctIndex: 0, rescueTip: "Lấy đạo hàm từng thành phần: (cos t)' = −sin t, (sin t)' = cos t, (t)' = 1. Ghép lại được (−sin t; cos t; 1)." },
          { question: "Độ lớn của vectơ (3; 4; 0) bằng bao nhiêu?", options: ["7", "5", "12", "25"], correctIndex: 1, rescueTip: "Độ lớn vectơ (a; b; c) là √(a² + b² + c²) = √(9 + 16 + 0) = 5." },
          { question: "Đạo hàm của sin(2t) theo t là hàm nào?", options: ["cos(2t)", "2cos(2t)", "−2cos(2t)", "−sin(2t)"], correctIndex: 1, rescueTip: "Dùng quy tắc hàm hợp: đạo hàm sin u là cos u · u'. Với u = 2t, u' = 2 nên kết quả là 2cos(2t)." }
        ],
        commonTraps: [
          { myth: "Vectơ vận tốc luôn cùng hướng với vectơ gia tốc.", whyWrong: "Gia tốc đo sự thay đổi của vận tốc, nên nó có thể vuông góc với vận tốc khi vật chuyển động tròn đều: tốc độ không đổi nhưng hướng vận tốc đổi liên tục.", counterExample: "Trên đường tròn r(t) = (cos t; sin t; 0), vận tốc (−sin t; cos t; 0) vuông góc với gia tốc (−cos t; −sin t; 0) tại mọi t.", correctWay: "Phân biệt thành phần gia tốc tiếp tuyến (đổi tốc độ) và pháp tuyến (đổi hướng); chúng vuông góc nhau." },
          { myth: "r'(t) chính là tốc độ của vật.", whyWrong: "r'(t) là một vectơ gồm ba thành phần, còn tốc độ là một số không âm bằng độ dài của vectơ đó. Nói “vận tốc bằng (−sin t; cos t; 1)” mà bỏ dấu vectơ và độ lớn là thiếu.", counterExample: "Với r(t) = (cos t; sin t; t), vectơ vận tốc thay đổi theo t nhưng tốc độ luôn bằng √2.", correctWay: "Viết r'(t) cho vận tốc vectơ và |r'(t)| cho tốc độ; phân biệt rõ khi đề hỏi hướng hay độ lớn." },
          { myth: "Đường cong không gian lúc nào cũng nằm gọn trong một mặt phẳng nào đó.", whyWrong: "Đường xoắn ốc liên tục vừa quay vừa đi lên nên không thể ép phẳng; độ xoắn τ đo mức nó vặn ra khỏi mọi mặt phẳng. Chỉ khi τ = 0 ở mọi điểm thì đường cong mới phẳng.", counterExample: "r(t) = (cos t; sin t; t) có τ = 1/2 ≠ 0 nên không nằm trong bất kỳ mặt phẳng nào.", correctWay: "Kiểm tra bằng độ xoắn hoặc thử tìm một phương trình mặt phẳng chứa mọi r(t); nếu không tồn tại thì đường cong thực sự ba chiều." }
        ],
        interactiveScenario: { prompt: "Kéo thanh trượt thời gian t để cho tàu lượn chạy dọc đường xoắn ốc. Xem vị trí, vận tốc và cảm giác ép vào ghế thay đổi theo từng khoảnh khắc.", paramLabel: "Thời điểm t trên hành trình", unit: "giây", min: 0, max: 6.28, step: 0.1, defaultValue: 1, formulaNote: "Quỹ đạo r(t) = (cos t; sin t; t). Vận tốc r'(t) = (−sin t; cos t; 1) có tốc độ luôn bằng √2 ≈ 1,41 m/s; gia tốc r''(t) = (−cos t; −sin t; 0) luôn chĩa vào trục xoắn ốc với độ lớn 1 m/s² – chính là lực ép bạn vào ghế khi vào cua." }
      }
    };

  const courseIdByName = {
    "Giải tích 1": "c1",
    "Giải tích 2": "c2",
    "Đại số tuyến tính": "c3",
    "Xác suất và thống kê": "c4",
    "Phương trình vi phân": "c5",
    "Ôn tập Giải tích THPT": "c6"
  };

  const instructorIdsByCourse = {
    c1: ["u-002", "u-102"],
    c2: ["u-002", "u-104"],
    c3: ["u-108"],
    c4: ["u-106"],
    c5: ["u-102"],
    c6: ["u-104"]
  };

  const assignmentExamIds = {
    a2: "exam-gk1",
    a4: "exam-draft-1",
    a19: "exam-cxl-1"
  };

  const lectureDeepContent = {
    l1: {
      realWorldAnalogy: {
        title: "Đồng hồ tốc độ và đèn pha xe máy khi ôm cua",
        story: "Bạn đi xe khách từ Hà Nội tới Hải Phòng dài 120 km trong 2 giờ. Nói “tốc độ trung bình 60 km/h” không có nghĩa lúc nào xe cũng chạy đúng 60. Có đoạn tắc đường kim chỉ 10 km/h, có đoạn cao tốc vọt lên 90 km/h. Con số duy nhất trên đồng hồ tốc độ tại đúng giây xe đi ngang cột mốc thứ 17 mới là “tốc độ tức thời” — và đó chính là đạo hàm. Khi ôm cua, chùm đèn pha xe máy không rọi về phía sau mà rọi thẳng theo phương tiếp tuyến của khúc cua tại đúng điểm bánh xe đang chạm đường.",
        mapping: [
          { mathTerm: "Tốc độ trung bình Δs/Δt", everydayEquivalent: "Lấy quãng đường cả chuyến chia thời gian cả chuyến, ví dụ 120 km ÷ 2 giờ = 60 km/h" },
          { mathTerm: "Đạo hàm f'(x₀)", everydayEquivalent: "Con số hiện trên đồng hồ tốc độ tại đúng thời điểm xe đi ngang cột mốc x₀" },
          { mathTerm: "Δx → 0", everydayEquivalent: "Thu khoảng thời gian đo ngắn dần: 10 phút, 1 phút, 1 giây, 0,01 giây" },
          { mathTerm: "Tiếp tuyến tại x₀", everydayEquivalent: "Chùm đèn pha rọi thẳng theo hướng xe đang lao tới tại đúng điểm đó" }
        ],
        whyItMatters: "Hiểu đạo hàm là một khoảnh khắc chứ không phải cả hành trình, em sẽ không còn nhầm tốc độ trung bình với vận tốc tức thời khi làm bài chuyển động và không bối rối trước câu hỏi “tại thời điểm t = 2 giây”."
      },
      commonTraps: [
        {
          myth: "Đạo hàm tại một điểm chính là tốc độ trung bình của cả quãng đường.",
          whyWrong: "Tốc độ trung bình lấy tổng quãng đường chia tổng thời gian nên đã “xóa nhòa” mọi lúc nhanh chậm. Đạo hàm chỉ quan tâm khoảng thời gian vô cùng nhỏ ngay quanh điểm đang xét.",
          counterExample: "Xe đi 120 km trong 2 giờ có tốc độ trung bình 60 km/h, nhưng lúc dừng đèn đỏ vận tốc tức thời bằng 0 km/h.",
          correctWay: "Viết thương số [f(x₀ + Δx) − f(x₀)] / Δx rồi cho Δx → 0 để lấy giới hạn tại đúng x₀."
        },
        {
          myth: "Tiếp tuyến là đường thẳng chỉ được phép chạm đồ thị tại đúng một điểm.",
          whyWrong: "“Chạm một điểm” chỉ là hình ảnh trực giác ở đường cong lồi. Định nghĩa đúng là đường thẳng có hệ số góc bằng đạo hàm và đi qua điểm tiếp xúc; nó hoàn toàn có thể cắt đồ thị ở nơi khác.",
          counterExample: "Với y = x³, tiếp tuyến tại x = 0 là trục hoành y = 0: nó chạm và cắt ngang đồ thị tại điểm uốn.",
          correctWay: "Dùng công thức y − f(x₀) = f'(x₀)(x − x₀); kiểm tra “chạm hay cắt” chỉ để vẽ hình, không dùng để kết luận."
        },
        {
          myth: "Cứ thấy ký hiệu Δx ở mẫu thì có thể thay bằng 0 ngay để tính nhanh.",
          whyWrong: "Thay Δx = 0 trước khi rút gọn sẽ cho dạng 0/0 không xác định, làm mất đúng phần thông tin cần tìm.",
          counterExample: "Với f(x) = x², [f(2 + Δx) − f(2)] / Δx = 4 + Δx. Nếu thay 0 ngay từ đầu em chỉ thấy 0/0, còn rút gọn xong mới thấy giới hạn là 4.",
          correctWay: "Khai triển, rút gọn để khử Δx ở mẫu trước, sau đó mới cho Δx → 0."
        }
      ]
    },
    l2: {
      realWorldAnalogy: {
        title: "Cây cầu sứt đúng một viên gạch và khoảnh khắc kim xe dừng",
        story: "Trên cây cầu đi bộ có một viên gạch bị mất đúng ở giữa lối. Nếu hỏi “đứng đúng chỗ viên gạch đó thì cao bao nhiêu?”, câu trả lời là không xác định vì chỗ ấy là cái hố. Nhưng nếu đi từ phía đông lại gần mép hố, mặt cầu vẫn dẫn bạn tới một độ cao rất rõ ràng; đi từ phía tây cũng vậy. Giới hạn chính là độ cao mà mặt cầu “đang hướng tới”, còn liên tục là khi mặt cầu không có hố nào cả — bước tới đúng chỗ đó vẫn đứng vững.",
        mapping: [
          { mathTerm: "Giới hạn lim(x→a) f(x) = L", everydayEquivalent: "Độ cao mặt cầu khi bạn tiến sát mép hố từ một phía" },
          { mathTerm: "f(a) không xác định", everydayEquivalent: "Viên gạch bị mất nên tại đúng vị trí đó không có mặt cầu để đứng" },
          { mathTerm: "Hàm liên tục tại a", everydayEquivalent: "Mặt cầu liền mạch, không sứt viên nào tại a" },
          { mathTerm: "lim(x→a) f(x) = f(a)", everydayEquivalent: "Độ cao bạn tiến tới đúng bằng độ cao viên gạch thật khi bước lên" }
        ],
        whyItMatters: "Giới hạn không hỏi “tại điểm đó có gì” mà hỏi “tiến gần đó thì điều gì xảy ra”. Nắm được điều này, em sẽ không hoảng khi gặp biểu thức 0/0 và biết cách phân biệt giới hạn với giá trị hàm."
      },
      commonTraps: [
        {
          myth: "Hàm không xác định tại a thì không thể có giới hạn khi x → a.",
          whyWrong: "Giới hạn chỉ quan sát các điểm lân cận a, hoàn toàn không phụ thuộc giá trị hay sự tồn tại của f(a).",
          counterExample: "f(x) = (x² − 1)/(x − 1) không xác định tại x = 1, nhưng với x ≠ 1 thì f(x) = x + 1 nên lim(x→1) f(x) = 2.",
          correctWay: "Rút gọn biểu thức trên miền x ≠ a rồi mới tính giới hạn; đừng thay x = a vào phân thức ban đầu."
        },
        {
          myth: "Giới hạn khi x → a luôn bằng giá trị f(a).",
          whyWrong: "Điều đó chỉ đúng khi hàm liên tục tại a. Một hàm có thể bị “khoét lỗ” hoặc nhảy bậc tại a nên giá trị thực khác hẳn giới hạn.",
          counterExample: "f(x) = 1 khi x ≠ 0 và f(0) = 0 có lim(x→0) f(x) = 1 nhưng f(0) = 0.",
          correctWay: "Tính giới hạn trước, sau đó so sánh với f(a) để kết luận liên tục hay không."
        },
        {
          myth: "Giới hạn hai phía luôn tồn tại chỉ cần một phía có giới hạn.",
          whyWrong: "Giới hạn tại a tồn tại đòi hỏi giới hạn bên trái và bên phải cùng tồn tại và bằng nhau.",
          counterExample: "Hàm dấu sign(x): khi x → 0⁻ giới hạn là −1, khi x → 0⁺ giới hạn là 1, nên không có giới hạn tại 0.",
          correctWay: "Với hàm chứa giá trị tuyệt đối, phân thức hoặc căn thức, hãy xét riêng x → a⁻ và x → a⁺ rồi so sánh."
        }
      ]
    },
    l3: {
      realWorldAnalogy: {
        title: "Dây chuyền sản xuất lồng nhiều công đoạn",
        story: "Một xưởng làm bánh có hai công đoạn: máy cán bột biến khối bột thô thành lá bột với tốc độ riêng, rồi máy cắt biến lá bột thành từng chiếc bánh với tốc độ riêng. Sản lượng cuối cùng thay đổi theo tốc độ của cả hai khâu nhân với nhau. Quy tắc hàm hợp cũng vậy: nếu đầu vào thay đổi làm khâu trong đổi nhanh bao nhiêu, rồi khâu ngoài khuếch đại thay đổi đó lên bao nhiêu, thì tốc độ tổng là tích của hai hệ số.",
        mapping: [
          { mathTerm: "u(x) · v(x)", everydayEquivalent: "Hai công đoạn cùng góp vào một sản phẩm, cả hai đều thay đổi theo thời gian" },
          { mathTerm: "Quy tắc tích (uv)' = u'v + uv'", everydayEquivalent: "Tốc độ tổng = tốc độ khâu 1 nhân sản lượng khâu 2, cộng sản lượng khâu 1 nhân tốc độ khâu 2" },
          { mathTerm: "Quy tắc hàm hợp (f(g(x)))' = f'(g(x))·g'(x)", everydayEquivalent: "Hệ số truyền của hai bánh răng lồng nhau: nhân tỉ số truyền của từng khâu" },
          { mathTerm: "Hàm thương (u/v)'", everydayEquivalent: "Chia sản phẩm cho thời gian: tử thay đổi thì chia đều, mẫu thay đổi thì phải trừ đi phần đã chia" }
        ],
        whyItMatters: "Phần lớn lỗi tính đạo hàm của học sinh nằm ở việc bê nguyên quy tắc cộng sang tích, thương và hàm hợp. Hình dung dây chuyền giúp em nhớ đúng cấu trúc công thức thay vì học vẹt."
      },
      commonTraps: [
        {
          myth: "Đạo hàm của tích bằng tích các đạo hàm: (u·v)' = u'·v'.",
          whyWrong: "Khi cả hai khâu cùng tăng, sản lượng tăng theo cả phần do khâu đầu đóng góp lẫn phần do khâu sau đóng góp; bỏ mất một số hạng là bỏ mất một nguồn thay đổi.",
          counterExample: "u = x, v = x: (x·x)' = (x²)' = 2x, nhưng u'·v' = 1·1 = 1.",
          correctWay: "Luôn dùng (uv)' = u'v + uv'; với ba nhân tử thì lấy đạo hàm lần lượt từng thừa số rồi cộng lại."
        },
        {
          myth: "Với hàm hợp, (f(g(x)))' = f'(g(x)) hay (f(g(x)))' = f'(g'(x)).",
          whyWrong: "Đạo hàm ngoài được tính tại g(x) nhưng còn phải nhân với tốc độ thay đổi của lớp bên trong. Thiếu g'(x) là quên bánh răng thứ hai.",
          counterExample: "(sin(x²))' = cos(x²)·2x, không phải cos(x²).",
          correctWay: "Đặt u = g(x), tính f'(u) rồi nhân thêm u' theo quy tắc chuỗi."
        },
        {
          myth: "Đạo hàm của thương chỉ cần chia hai đạo hàm: (u/v)' = u'/v'.",
          whyWrong: "Mẫu số thay đổi làm toàn bộ phần đã chia bị ảnh hưởng theo chiều ngược lại, nên công thức phải có phép trừ.",
          counterExample: "u = x², v = x: (x²/x)' = (x)' = 1, còn u'/v' = 2x/1 = 2x.",
          correctWay: "Dùng (u/v)' = (u'v − uv')/v² và kiểm tra lại bằng cách rút gọn trước nếu có thể."
        }
      ]
    },
    l4: {
      realWorldAnalogy: {
        title: "Lát cắt bồn nước và chồng đĩa CD thành chiếc bình",
        story: "Một bồn nước được bơm thất thường: lúc vòi mở to, lúc nhỏ giọt. Muốn biết tổng lượng nước sau 3 giờ, ta không thể lấy lưu lượng lúc 9 giờ nhân cho cả buổi. Cách làm là chia 3 giờ thành những lát rất ngắn, mỗi lát lấy lưu lượng gần như cố định rồi cộng dồn — đó là tích phân xác định. Tương tự, muốn tính thể tích chiếc bình gốm, ta hình dung xếp thật nhiều đĩa tròn mỏng có bán kính bằng bán kính bình tại từng độ cao; cộng thể tích các đĩa lại chính là π∫f(x)² dx.",
        mapping: [
          { mathTerm: "Tích phân ∫ₐᵇ f(x) dx", everydayEquivalent: "Tổng lượng nước cộng dồn từng lát thời gian từ giờ a đến giờ b" },
          { mathTerm: "Lát cắt [xᵢ, xᵢ₊₁] độ rộng Δx", everydayEquivalent: "Mỗi khoảng thời gian ngắn mà lưu lượng vòi gần như không đổi" },
          { mathTerm: "Tổng Riemann Σ f(xᵢ)Δx", everydayEquivalent: "Cộng “lưu lượng × thời gian” của từng lát để ước lượng tổng nước" },
          { mathTerm: "V = π∫ f(x)² dx", everydayEquivalent: "Xếp chồng các đĩa tròn mỏng bán kính f(x) để ráp thành chiếc bình gốm" }
        ],
        whyItMatters: "Hiểu tích phân là “cộng dồn lát mỏng” giúp em dựng đúng công thức cho bài toán diện tích, thể tích, quãng đường, công việc — thay vì đoán mò xem nên bình phương hay không."
      },
      commonTraps: [
        {
          myth: "Diện tích hình phẳng giữa đồ thị và trục hoành luôn bằng ∫ₐᵇ f(x) dx.",
          whyWrong: "Tích phân có dấu: phần đồ thị nằm dưới trục hoành được cộng vào như số âm nên có thể triệt tiêu bớt phần dương.",
          counterExample: "∫₋₁¹ x dx = 0 trong khi diện tích hai tam giác hai bên trục hoành là 1.",
          correctWay: "Diện tích luôn dùng ∫|f(x)| dx hoặc tách khoảng theo dấu của f rồi cộng trị tuyệt đối từng phần."
        },
        {
          myth: "Thể tích vật thể tròn xoay quanh trục Ox là V = π∫ₐᵇ f(x) dx.",
          whyWrong: "Mỗi lát cắt là một đĩa tròn có diện tích π·(bán kính)², nên phải bình phương f(x) trước khi lấy tích phân.",
          counterExample: "Quay y = x trên [0, 1] quanh Ox được hình nón thể tích π/3; công thức thiếu bình phương cho π/2 sai.",
          correctWay: "Viết V = π∫ₐᵇ [f(x)]² dx; nếu quay quanh Oy thì đổi vai trò biến và dùng phương pháp đĩa/trụ tương ứng."
        },
        {
          myth: "Tích phân của một tích thì bằng tích các tích phân.",
          whyWrong: "Tích phân là phép cộng dồn có giới hạn; nó không phân phối qua phép nhân hàm số.",
          counterExample: "∫₀¹ x · x dx = 1/3, còn (∫₀¹ x dx)² = (1/2)² = 1/4.",
          correctWay: "Khai triển biểu thức, dùng tích phân từng phần hoặc đổi biến để đưa về dạng tích phân cơ bản."
        }
      ]
    },
    l5: {
      realWorldAnalogy: {
        title: "Tháo một cỗ máy rỉ sét: chọn phần nào dễ bong trước",
        story: "Bạn có một mối nối bị rỉ chặt cứng, gồm hai phần: phần “cứng đầu” như mũ ốc lâu ngày và phần “mềm” như thân bu-lông. Thay vì cố xoay cả khối, bạn xịt dung dịch làm mềm đúng phần dễ xử lý trước; khi phần đó bong ra, phần còn lại tự nhiên dễ tháo hơn rất nhiều. Tích phân từng phần là nghệ thuật chọn “phần nào đưa vào u để lấy đạo hàm làm nó đơn giản đi” và “phần nào đưa vào dv vì dễ lấy nguyên hàm”; sau một vòng ∫u dv = uv − ∫v du, bài toán còn lại phải nhẹ hơn ban đầu.",
        mapping: [
          { mathTerm: "Chọn u", everydayEquivalent: "Chọn phần mà khi lấy đạo hàm sẽ ngắn gọn hơn: đa thức, ln x, x" },
          { mathTerm: "Chọn dv = phần còn lại", everydayEquivalent: "Phần bạn biết nguyên hàm ngay: eˣ dx, sin x dx, dx" },
          { mathTerm: "uv", everydayEquivalent: "Phần đã tháo rời được ngay sau lần xử lý đầu tiên" },
          { mathTerm: "−∫v du", everydayEquivalent: "Phần còn lại nhưng đã mềm hơn, dễ xử lý tiếp" }
        ],
        whyItMatters: "Tích phân từng phần xuất hiện dày đặc với x·eˣ, x·sin x, ln x. Chọn đúng u theo thứ tự ưu tiên giúp em không đi vòng vòng và tránh mất dấu."
      },
      commonTraps: [
        {
          myth: "Chọn u thế nào cũng được, vì mọi cách đều cho cùng độ khó.",
          whyWrong: "Chọn sai u có thể làm tích phân mới phức tạp hơn tích phân ban đầu, thậm chí quay lại chính biểu thức cũ.",
          counterExample: "Với ∫x·eˣ dx, nếu đặt u = eˣ, dv = x dx thì ∫v du = ∫(x²/2)eˣ dx khó hơn hẳn; đặt u = x, dv = eˣ dx thì còn ∫eˣ dx.",
          correctWay: "Ưu tiên u theo thứ tự: ln x → đa thức → lượng giác → eˣ; còn dv là phần còn lại dễ nguyên hàm."
        },
        {
          myth: "Công thức là ∫u dv = uv + ∫v du, hoặc quên dấu trừ khi thay.",
          whyWrong: "Từ quy tắc (uv)' = u'v + uv' suy ra uv = ∫v du + ∫u dv, nên ∫u dv = uv − ∫v du. Dấu trừ là bắt buộc.",
          counterExample: "∫x·eˣ dx = x·eˣ − ∫eˣ dx = x·eˣ − eˣ + C; nếu đổi dấu thành cộng sẽ ra (x + 1)eˣ sai khi lấy đạo hàm.",
          correctWay: "Viết rõ khung u, dv, du, v trước khi thay; thử lại bằng cách lấy đạo hàm kết quả."
        },
        {
          myth: "Nguyên hàm v không cần hằng số, và kết quả cuối không cần + C.",
          whyWrong: "Với tích phân bất định, quên + C làm sai họ nguyên hàm; còn khi tính ∫u dv = uv − ∫v du nếu du có hệ số thì phải nhân đúng.",
          counterExample: "∫ln x dx: đặt u = ln x, dv = dx cho du = dx/x, v = x, kết quả x ln x − x + C; thiếu C là thiếu vô số nguyên hàm.",
          correctWay: "Luôn kết thúc bằng + C với nguyên hàm bất định và kiểm tra bằng đạo hàm hai vế."
        }
      ]
    },
    l6: {
      realWorldAnalogy: {
        title: "Bản đồ leo núi: mỗi hướng đi cho một độ dốc riêng",
        story: "Bạn đứng trên sườn núi và nhìn bản đồ địa hình có hai trục: hướng Đông và hướng Bắc. Muốn biết “nếu chỉ dịch sang phải một chút thì cao thêm bao nhiêu?”, bạn phải giữ nguyên vị trí Bắc–Nam rồi đo độ dốc theo hướng Đông — đó là đạo hàm riêng theo x. Tương tự, giữ nguyên Đông–Tây để đo độ dốc theo hướng Bắc — đạo hàm riêng theo y. Còn nếu muốn leo nhanh nhất, hãy đi theo hướng mũi tên gradient: nó ghép cả hai độ dốc lại và chỉ đúng nơi dốc nhất.",
        mapping: [
          { mathTerm: "f(x, y)", everydayEquivalent: "Độ cao mặt núi tại toạ độ (Đông, Bắc) = (x, y)" },
          { mathTerm: "Đạo hàm riêng ∂f/∂x", everydayEquivalent: "Độ dốc khi chỉ bước sang hướng Đông, giữ nguyên toạ độ Bắc" },
          { mathTerm: "Đạo hàm riêng ∂f/∂y", everydayEquivalent: "Độ dốc khi chỉ bước lên hướng Bắc, giữ nguyên toạ độ Đông" },
          { mathTerm: "Gradient ∇f = (f′x, f′y)", everydayEquivalent: "Mũi tên chỉ hướng leo dốc nhất, độ dài bằng độ dốc lớn nhất tại điểm đó" }
        ],
        whyItMatters: "Đạo hàm riêng biến bài toán nhiều biến thành nhiều bài toán một biến quen thuộc. Hiểu bản đồ leo núi giúp em nhớ gradient vuông góc với đường đồng mức và biết chọn hướng tăng nhanh nhất."
      },
      commonTraps: [
        {
          myth: "Khi tính ∂f/∂x, cứ xem y là hằng số nên bỏ qua mọi số hạng chứa y.",
          whyWrong: "y được giữ nguyên như một hằng số, nhưng các số hạng như x·y hay y·sin x vẫn phụ thuộc x nên phải đạo hàm bình thường theo x.",
          counterExample: "f(x, y) = x²y + y³: ∂f/∂x = 2xy (không phải 2x), còn ∂f/∂y = x² + 3y².",
          correctWay: "Che biến kia lại, coi nó là tham số, rồi lấy đạo hàm theo biến đang xét như một biến duy nhất."
        },
        {
          myth: "Hàm có đạo hàm riêng tại một điểm thì liên tục tại điểm đó.",
          whyWrong: "Đạo hàm riêng chỉ kiểm tra hai hướng trục toạ độ; hàm vẫn có thể bị đứt gãy hoặc dao động dọc theo đường chéo.",
          counterExample: "f(x, y) = xy/(x² + y²) (bằng 0 tại gốc) có cả hai đạo hàm riêng tại (0,0) bằng 0 nhưng không liên tục tại gốc vì dọc y = x giá trị luôn là 1/2.",
          correctWay: "Muốn kết luận liên tục phải xét giới hạn theo mọi đường tiến tới điểm; điều kiện đủ là các đạo hàm riêng liên tục trong lân cận."
        },
        {
          myth: "Gradient chỉ đúng hướng leo dốc nhất nên cũng là hướng đi dọc theo đường đồng mức.",
          whyWrong: "Đường đồng mức là tập các điểm cùng độ cao; đi dọc theo nó thì độ cao không đổi nên độ dốc bằng 0. Gradient lại vuông góc với đường đồng mức.",
          counterExample: "Với f(x, y) = x² + 2y² tại (1, 1), đường đồng mức có tiếp tuyến vuông góc với ∇f = (2, 4).",
          correctWay: "Nhớ cặp quan hệ: dọc đường đồng mức → độ cao không đổi; theo gradient → thay đổi nhanh nhất; hai hướng vuông góc nhau."
        }
      ]
    },
    l7: {
      realWorldAnalogy: {
        title: "Màn hình radar sân bay báo khoảng cách và góc quay",
        story: "Người kiểm soát không lưu không nói “máy bay cách 3 ô ngang, 4 ô dọc”. Họ báo: “cách 5 hải lý, hướng 37 độ”. Vị trí trên màn hình radar được mô tả bằng hai con số rất tự nhiên với chuyển động quay: bán kính r (xa gần bao nhiêu) và góc θ (quay bao nhiêu độ). Đó chính là toạ độ cực. Một ngọn hải đăng quét luồng sáng cũng vậy: ánh sáng chỉ phụ thuộc vào góc quay, còn độ xa của con tàu là bán kính tại góc đó, ví dụ r = 2cos(3θ).",
        mapping: [
          { mathTerm: "Điểm cực (r, θ)", everydayEquivalent: "Vị trí tàu trên radar: cách trạm r hải lý, theo hướng góc θ" },
          { mathTerm: "r = hằng số", everydayEquivalent: "Vẽ vòng tròn đồng tâm quanh trạm radar" },
          { mathTerm: "θ = hằng số", everydayEquivalent: "Một tia sáng từ ngọn hải đăng quét ra theo đúng hướng đó" },
          { mathTerm: "r = 2cos(3θ)", everydayEquivalent: "Vệt sáng ba cánh hoa quanh hải đăng, mỗi hướng cho một khoảng cách khác nhau" }
        ],
        whyItMatters: "Nhiều đường cong trong Giải tích 1–2 (đường tròn, hoa hồng, xoắn ốc) được viết gọn bằng toạ độ cực. Hiểu radar giúp em đọc đúng bán kính theo góc thay vì cố dịch sang ngang–dọc một cách máy móc."
      },
      commonTraps: [
        {
          myth: "Công thức đổi toạ độ là x = r·sin θ và y = r·cos θ.",
          whyWrong: "Góc θ được đo từ chiều dương trục Ox nên hình chiếu ngang là cạnh kề của góc θ, còn hình chiếu dọc là cạnh đối.",
          counterExample: "Với r = 1, θ = 0 (trên trục Ox) phải cho x = 1, y = 0; nếu dùng x = sin θ, y = cos θ sẽ ra (0, 1) sai hẳn.",
          correctWay: "Nhớ x = r·cos θ, y = r·sin θ; kiểm tra nhanh bằng θ = 0 và θ = π/2."
        },
        {
          myth: "Mỗi điểm chỉ có đúng một cặp toạ độ cực (r, θ).",
          whyWrong: "Góc quay thêm 2π cho cùng một tia, và bán kính âm còn cho phép quay thêm nửa vòng. Toạ độ cực biểu diễn cùng một điểm theo nhiều cách.",
          counterExample: "(r, θ) = (2, 0), (2, 2π) và (−2, π) đều là cùng điểm (x, y) = (2, 0).",
          correctWay: "Khi cần kiểm tra hình học, hãy đổi về (x, y); nhớ nếu r < 0 thì điểm nằm về hướng ngược lại của góc θ."
        },
        {
          myth: "Muốn vẽ r = f(θ) chỉ cần lấy θ từ 0 đến π/2 là đủ cho mọi đường cong.",
          whyWrong: "Nhiều đường cong đối xứng hoặc có nhiều cánh cần quét θ trên khoảng rộng hơn; vẽ thiếu góc sẽ mất cánh hoặc cắt cụt hình.",
          counterExample: "r = 2cos(3θ) có ba cánh hoa và chỉ khép kín đầy đủ khi θ chạy hết 0 → π (hoặc 0 → 2π tùy cách kể).",
          correctWay: "Tìm chu kỳ của hàm theo θ, lập bảng giá trị tại các góc đặc biệt rồi mới vẽ và kiểm tra tính khép kín."
        }
      ]
    },
    l8: {
      realWorldAnalogy: {
        title: "Tiến tới bức tường bằng một nửa quãng đường còn lại",
        story: "Bạn đứng cách bức tường 1 mét. Bước thứ nhất đi đúng nửa quãng đường còn lại (0,5 m); bước thứ hai đi tiếp một nửa phần còn lại (0,25 m); bước thứ ba 0,125 m… Mỗi bước vẫn ngắn dần nhưng tổng quãng đường sau n bước là 1 − 1/2ⁿ, luôn nhỏ hơn 1 và ngày càng áp sát 1 mét. Chuỗi hội tụ chính là câu chuyện “cộng mãi mà vẫn không vượt quá bức tường”. Ngược lại, chuỗi 1 + 1/2 + 1/3 + 1/4 + … mỗi số hạng vẫn nhỏ dần về 0 nhưng tổng cứ phình mãi vô hạn, giống như xếp ngày càng nhiều lon nước vào một balô không đáy.",
        mapping: [
          { mathTerm: "Số hạng aₙ", everydayEquivalent: "Độ dài bước đi thứ n: 1/2, 1/4, 1/8, …" },
          { mathTerm: "Tổng riêng Sₙ", everydayEquivalent: "Quãng đường đã đi được sau n bước: 1 − 1/2ⁿ" },
          { mathTerm: "Chuỗi hội tụ", everydayEquivalent: "Tổng tiến dần tới một giới hạn hữu hạn (bức tường cách 1 mét)" },
          { mathTerm: "Tỉ số |aₙ₊₁ / aₙ|", everydayEquivalent: "Đèn báo mỗi bước rút ngắn còn bao nhiêu lần so với bước trước" }
        ],
        whyItMatters: "Trong Giải tích 2, chuỗi và khai triển Taylor là nền tảng của xấp xỉ. Phân biệt được “số hạng nhỏ dần” với “tổng hội tụ” giúp em chọn đúng tiêu chuẩn và không kết luận sai về bán kính hội tụ."
      },
      commonTraps: [
        {
          myth: "Nếu số hạng tổng quát aₙ → 0 thì chuỗi Σaₙ hội tụ.",
          whyWrong: "aₙ → 0 là điều kiện cần nhưng không đủ; tổng các số hạng dương rất nhỏ vẫn có thể cộng dồn thành vô hạn.",
          counterExample: "Chuỗi điều hòa Σ1/n có 1/n → 0 nhưng phân kỳ (nhóm theo khối 2ᵏ số hạng đều lớn hơn 1/2).",
          correctWay: "Dùng đúng điều kiện: nếu aₙ không tiến về 0 thì chắc chắn phân kỳ; còn khi aₙ → 0 phải xét thêm so sánh, tỉ số, tích phân…"
        },
        {
          myth: "Chuỗi hình học Σqⁿ hội tụ với mọi tỉ số q.",
          whyWrong: "Tổng riêng (1 − qⁿ⁺¹)/(1 − q) chỉ ổn định khi qⁿ → 0, tức |q| < 1; khi |q| ≥ 1 chuỗi phân kỳ.",
          counterExample: "q = 2: 1 + 2 + 4 + 8 + … tăng vô hạn; q = −1: 1 − 1 + 1 − 1 + … dao động không có giới hạn.",
          correctWay: "Ghi nhớ: chuỗi hình học hội tụ khi và chỉ khi |q| < 1, khi đó tổng bằng a/(1 − q)."
        },
        {
          myth: "Khai triển Taylor luôn xấp xỉ hàm đúng ở mọi điểm một khi chọn đủ nhiều số hạng.",
          whyWrong: "Chuỗi Taylor chỉ xấp xỉ tốt trong bán kính hội tụ; ra ngoài vùng đó đa thức có thể lệch rất xa, và một số hàm không bằng chuỗi Taylor của nó tại mọi điểm.",
          counterExample: "ln(1 + x) có bán kính hội tụ 1; tại x = 2 chuỗi 1 − 2 + 4 − 8 + … phân kỳ dù ln 3 hoàn toàn xác định.",
          correctWay: "Luôn xác định tâm khai triển và bán kính hội tụ trước khi dùng xấp xỉ; ước lượng sai số bằng phần dư nếu cần."
        }
      ]
    }
  };

  function toIso(value) {
    if (!value) {
      return null;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  courses.forEach(function (course) {
    course.instructorIds = (instructorIdsByCourse[course.id] || []).slice();
    course.archivedAt = null;
    course.closedAt = null;
  });

  chapters.forEach(function (chapter) {
    chapter.status = "active";
    chapter.cancelledAt = null;
    if (chapterDeepContent[chapter.id] && chapter.content) {
      Object.assign(chapter.content, JSON.parse(JSON.stringify(chapterDeepContent[chapter.id])));
    }
  });

  accounts.forEach(function (account) {
    const joinedDate = new Date(account.joinedAt + "T00:00:00.000Z");
    const joinedIso = Number.isNaN(joinedDate.getTime()) ? new Date().toISOString() : joinedDate.toISOString();
    account.createdAt = account.createdAt || joinedIso;
    account.approvedAt = account.status === "approved" ? (account.approvedAt || joinedIso) : null;
    account.cancelledAt = account.status === "cancelled" ? (account.cancelledAt || "2026-06-19T03:00:00.000Z") : null;
    account.cancelledReason = account.status === "cancelled" ? (account.cancelledReason || "Thông tin đăng ký chưa khớp với hồ sơ đào tạo.") : "";
    if (account.role === "student") {
      account.studentCode = account.studentCode || "";
      account.className = account.className || "";
      account.targetCourseIds = account.targetCourseIds || ["c1"];
      account.learningGoal = account.learningGoal || "good";
      account.learningGoalLabel = account.learningGoalLabel || "Nắm chắc để đạt điểm khá";
    } else if (account.role === "teacher") {
      account.teacherCode = account.teacherCode || "GV" + String(account.id).replace(/\D/g, "");
      account.department = account.department || "Bộ môn Toán";
      account.academicTitle = account.academicTitle || "ThS.";
      account.teachingSubjects = account.teachingSubjects || ["Giải tích 1"];
    } else if (account.role === "admin") {
      account.adminDepartment = account.adminDepartment || "Phòng Đào tạo";
      account.inviteVerified = account.inviteVerified !== false;
    }
  });

  notifications.forEach(function (item) {
    item.createdAt = item.createdAt || "2026-12-20T02:00:00.000Z";
    item.courseId = item.courseId || "";
    item.userId = item.userId || "";
    item.read = item.read === true;
  });

  assignments.forEach(function (item) {
    item.courseId = courseIdByName[item.course] || "";
    item.archivedAt = null;
    item.closedAt = item.status === "closed" ? toIso(item.dueAt || "2026-11-30T17:00:00") : null;
    if (item.type === "exam") {
      item.examId = assignmentExamIds[item.id] || "";
    }
    const linkedExam = item.examId ? exams.find(function (exam) {
      return exam.id === item.examId;
    }) : null;
    if (linkedExam) {
      item.questionCount = linkedExam.questionCount;
      item.minutes = Math.round(linkedExam.durationSec / 60);
    }
  });

  submissions.forEach(function (item) {
    item.courseId = item.courseId || "c1";
    item.submittedAt = toIso(item.submittedAt) || item.submittedAt;
    item.disabledAt = typeof item.disabledAt === "string" ? item.disabledAt : null;
    item.disabledReason = typeof item.disabledReason === "string" ? item.disabledReason : "";
    item.gradedAt = item.status === "pending" ? null : item.submittedAt;
  });

  lectures.forEach(function (lecture) {
    lecture.courseId = lecture.courseId || courseIdByName[lecture.course] || "";
    lecture.updatedAt = toIso(lecture.updatedAt) || new Date().toISOString();
    lecture.closedAt = lecture.status === "closed" ? lecture.updatedAt : null;
    lecture.archivedAt = null;
    if (lectureDeepContent[lecture.id]) {
      const deep = lectureDeepContent[lecture.id];
      if (!lecture.realWorldAnalogy) {
        lecture.realWorldAnalogy = JSON.parse(JSON.stringify(deep.realWorldAnalogy));
      }
      if (!Array.isArray(lecture.commonTraps) || !lecture.commonTraps.length) {
        lecture.commonTraps = JSON.parse(JSON.stringify(deep.commonTraps));
      }
    }
  });

  questionBank.forEach(function (item) {
    item.status = item.archived ? "archived" : "active";
    item.archivedAt = item.archived ? "2026-11-26T04:00:00.000Z" : null;
    delete item.archived;
  });

  return {
    accounts: accounts,
    courses: courses,
    chapters: chapters,
    practiceQuestions: practiceQuestions,
    exams: exams,
    assignments: assignments,
    submissions: submissions,
    lectures: lectures,
    questionBank: questionBank,
    flashcards: flashcards,
    progress: progress,
    notifications: notifications,
    analytics: analytics,
    systemConfig: systemConfig,
    demoAccounts: [
      { code: "demo.sv", role: "student", label: "Học sinh" },
      { code: "demo.gv", role: "teacher", label: "Giáo viên" },
      { code: "demo.admin", role: "admin", label: "Quản trị viên" }
    ]
  };
})();
