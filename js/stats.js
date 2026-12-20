window.CLStats = (function () {
  function round1(value) {
    return Math.round((Number(value) || 0) * 10) / 10;
  }

  function mean(values) {
    const list = (values || []).filter(function (value) {
      return typeof value === "number" && Number.isFinite(value);
    });
    if (!list.length) {
      return 0;
    }
    const total = list.reduce(function (sum, value) {
      return sum + value;
    }, 0);
    return total / list.length;
  }

  function percent(part, total) {
    if (!total) {
      return 0;
    }
    return Math.round(part / total * 100);
  }

  function gradeLabel(score) {
    if (score >= 8.5) {
      return "Xuất sắc";
    }
    if (score >= 7) {
      return "Hoàn thành";
    }
    if (score >= 5) {
      return "Đạt";
    }
    return "Cần cố gắng";
  }

  function gradeTone(score) {
    if (score >= 8.5) {
      return "success";
    }
    if (score >= 7) {
      return "primary";
    }
    if (score >= 5) {
      return "warning";
    }
    return "danger";
  }

  function practiceRecords(submissions) {
    return (submissions || []).filter(function (item) {
      return item && item.type === "practice";
    });
  }

  function compute(progress, submissions, examResults) {
    const base = progress || {};
    const practice = practiceRecords(submissions);
    const exams = examResults || [];
    const extraExercises = practice.length;
    const allScores = [].concat(
      startWith(base.average || 0),
      exams.map(function (item) {
        return Number(item.score);
      })
    );
    const average = round1(mean(allScores));
    const completedLessons = Number(base.completedLessons) || 0;
    const totalLessons = Number(base.totalLessons) || 1;
    const completion = percent(completedLessons, totalLessons);
    return {
      average: exams.length ? average : round1(base.average),
      averageDelta: base.averageDelta || 0,
      completionPercent: completion,
      completedLessons: completedLessons,
      totalLessons: totalLessons,
      exercises: (Number(base.exercises) || 0) + extraExercises,
      weeklyExercises: (Number(base.weeklyExercises) || 0) + extraExercises,
      studyHours: round1((Number(base.studyHours) || 0) + extraExercises * 0.1),
      goalPercent: base.goalPercent || 0,
      streakDays: base.streakDays || 0,
      weeklyGoal: base.weeklyGoal || { done: 0, total: 1 },
      recentScores: (base.recentScores || []).slice(-8),
      mastery: base.mastery || [],
      recentExams: exams.slice(0, 3).map(function (item) {
        return {
          id: item.id,
          title: item.title,
          date: String(item.submittedAt || "").slice(0, 10),
          score: item.score,
          result: gradeLabel(item.score)
        };
      }).concat(base.recentExams || []).slice(0, 4)
    };
  }

  function startWith(value) {
    return typeof value === "number" && value > 0 ? [value] : [];
  }

  function chart(scores) {
    const list = (scores || []).map(function (value) {
      return Number(value) || 0;
    });
    return list.map(function (value, index) {
      const isLatest = index === list.length - 1;
      return {
        value: value,
        label: value.toFixed(1).replace(".0", ""),
        height: Math.max(4, Math.round(value / 10 * 100)),
        latest: isLatest,
        tone: isLatest ? "primary" : "soft"
      };
    });
  }

  function examSummaryText(score, total) {
    return round1(score) + " / " + round1(total);
  }

  return {
    mean: mean,
    round1: round1,
    percent: percent,
    gradeLabel: gradeLabel,
    gradeTone: gradeTone,
    practiceRecords: practiceRecords,
    compute: compute,
    chart: chart,
    examSummaryText: examSummaryText
  };
})();
