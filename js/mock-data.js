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
    maintenanceMode: false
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
