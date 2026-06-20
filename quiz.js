/* Shared MCQ quiz engine. Reads window.QUIZ_DATA_FILE, renders questions into #quizArea,
   gives immediate per-question feedback, tracks score/progress, and builds a recap on submit. */
(function () {
  "use strict";

  var quizData = null;
  var userAnswers = [];
  var locked = [];

  function byId(id) {
    return document.getElementById(id);
  }

  function init() {
    var dataFile = window.QUIZ_DATA_FILE;
    fetch(dataFile)
      .then(function (res) {
        if (!res.ok) {
          throw new Error("HTTP " + res.status);
        }
        return res.json();
      })
      .then(function (data) {
        quizData = data;
        userAnswers = new Array(quizData.questions.length).fill(null);
        locked = new Array(quizData.questions.length).fill(false);
        renderHero();
        renderQuestions();
        updateStats();
        byId("submitBtn").addEventListener("click", onSubmit);
      })
      .catch(function (err) {
        var area = byId("quizArea");
        area.textContent = "";
        var p = document.createElement("p");
        p.textContent = "Could not load quiz data (" + dataFile + "): " + err.message;
        area.appendChild(p);
      });
  }

  function renderHero() {
    byId("heroTitle").textContent = quizData.title || "Quiz";
    byId("heroSubtitle").textContent = quizData.subtitle || "";
    byId("totalText").textContent = String(quizData.questions.length);
  }

  function renderQuestions() {
    var area = byId("quizArea");
    area.textContent = "";

    quizData.questions.forEach(function (q, qi) {
      var card = document.createElement("div");
      card.className = "question-card";
      card.id = "q-card-" + qi;

      var meta = document.createElement("div");
      meta.className = "q-meta";

      var numTag = document.createElement("span");
      numTag.className = "q-number";
      numTag.textContent = "Question " + (qi + 1) + " of " + quizData.questions.length;
      meta.appendChild(numTag);

      if (q.category) {
        var catTag = document.createElement("span");
        catTag.className = "q-tag";
        catTag.textContent = q.category;
        meta.appendChild(catTag);
      }

      if (q.level) {
        var lvlTag = document.createElement("span");
        lvlTag.className = "q-tag level-" + q.level;
        lvlTag.textContent = q.level;
        meta.appendChild(lvlTag);
      }

      card.appendChild(meta);

      var qText = document.createElement("div");
      qText.className = "q-text";
      qText.textContent = q.question;
      card.appendChild(qText);

      var opts = document.createElement("div");
      opts.className = "q-options";

      q.options.forEach(function (opt, oi) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "q-option";
        btn.textContent = opt;
        btn.addEventListener("click", function () {
          selectOption(qi, oi);
        });
        opts.appendChild(btn);
      });

      card.appendChild(opts);

      var explain = document.createElement("div");
      explain.className = "q-explain";
      explain.id = "explain-" + qi;
      explain.textContent = q.explanation || "";
      card.appendChild(explain);

      area.appendChild(card);
    });
  }

  function selectOption(qi, oi) {
    if (locked[qi]) {
      return;
    }
    locked[qi] = true;
    userAnswers[qi] = oi;

    var q = quizData.questions[qi];
    var card = byId("q-card-" + qi);
    var buttons = card.querySelectorAll(".q-option");

    buttons.forEach(function (btn, idx) {
      btn.disabled = true;
      if (idx === q.answerIndex) {
        btn.classList.add("correct");
      } else if (idx === oi) {
        btn.classList.add("incorrect");
      }
    });

    byId("explain-" + qi).classList.add("show");
    updateStats();
  }

  function currentScore() {
    var score = 0;
    userAnswers.forEach(function (a, idx) {
      if (a !== null && a === quizData.questions[idx].answerIndex) {
        score++;
      }
    });
    return score;
  }

  function updateStats() {
    var total = quizData.questions.length;
    var answered = userAnswers.filter(function (a) {
      return a !== null;
    }).length;

    byId("answeredText").textContent = String(answered);
    byId("scoreText").textContent = String(currentScore());
    byId("progressBar").style.width = (total ? Math.round((answered / total) * 100) : 0) + "%";
  }

  function onSubmit() {
    var total = quizData.questions.length;
    var answered = userAnswers.filter(function (a) {
      return a !== null;
    }).length;

    if (answered < total) {
      var proceed = window.confirm(
        "Only " + answered + " of " + total + " questions answered. Submit anyway?"
      );
      if (!proceed) {
        return;
      }
    }

    byId("statusText").textContent = "Completed";
    byId("submitBtn").disabled = true;

    renderResults();
    var results = byId("resultsSection");
    results.classList.add("show");
    results.scrollIntoView({ behavior: "smooth" });
  }

  function renderResults() {
    var total = quizData.questions.length;
    var score = currentScore();
    var pct = total ? Math.round((score / total) * 100) : 0;

    var catStats = {};
    quizData.questions.forEach(function (q, idx) {
      var cat = q.category || "General";
      if (!catStats[cat]) {
        catStats[cat] = { correct: 0, total: 0 };
      }
      catStats[cat].total++;
      if (userAnswers[idx] === q.answerIndex) {
        catStats[cat].correct++;
      }
    });

    var section = byId("resultsSection");
    section.textContent = "";

    // Summary card
    var summary = document.createElement("div");
    summary.className = "result-card";

    var h2 = document.createElement("h2");
    h2.textContent = "Results";
    summary.appendChild(h2);

    var scoreLine = document.createElement("p");
    scoreLine.className = "result-score";
    scoreLine.textContent = score + " / " + total + " correct (" + pct + "%)";
    summary.appendChild(scoreLine);

    var msg = document.createElement("p");
    msg.className = "result-message";
    msg.textContent = resultMessage(pct);
    summary.appendChild(msg);

    section.appendChild(summary);

    // Category breakdown card
    var catCard = document.createElement("div");
    catCard.className = "result-card";

    var h3 = document.createElement("h3");
    h3.textContent = "Score by category";
    catCard.appendChild(h3);

    Object.keys(catStats).forEach(function (cat) {
      var s = catStats[cat];
      var p = s.total ? Math.round((s.correct / s.total) * 100) : 0;

      var row = document.createElement("div");
      row.className = "cat-row";

      var label = document.createElement("span");
      label.className = "cat-label";
      label.textContent = cat + " (" + s.correct + "/" + s.total + ")";
      row.appendChild(label);

      var barWrap = document.createElement("div");
      barWrap.className = "cat-bar-wrap";
      var bar = document.createElement("div");
      bar.className = "cat-bar";
      bar.style.width = p + "%";
      barWrap.appendChild(bar);
      row.appendChild(barWrap);

      var pctLabel = document.createElement("span");
      pctLabel.className = "cat-pct";
      pctLabel.textContent = p + "%";
      row.appendChild(pctLabel);

      catCard.appendChild(row);
    });

    section.appendChild(catCard);

    // Review of missed questions
    var reviewCard = document.createElement("div");
    reviewCard.className = "result-card";

    var h3b = document.createElement("h3");
    h3b.textContent = "Review";
    reviewCard.appendChild(h3b);

    var missed = quizData.questions.filter(function (q, idx) {
      return userAnswers[idx] !== q.answerIndex;
    });

    if (missed.length === 0) {
      var allCorrect = document.createElement("p");
      allCorrect.textContent = "All questions answered correctly.";
      reviewCard.appendChild(allCorrect);
    } else {
      quizData.questions.forEach(function (q, idx) {
        if (userAnswers[idx] === q.answerIndex) {
          return;
        }

        var item = document.createElement("div");
        item.className = "review-item";

        var qLine = document.createElement("p");
        qLine.className = "review-question";
        qLine.textContent = (idx + 1) + ". " + q.question;
        item.appendChild(qLine);

        var givenLine = document.createElement("p");
        givenLine.className = "review-given";
        var givenText =
          userAnswers[idx] === null ? "No answer selected" : q.options[userAnswers[idx]];
        givenLine.textContent = "Selected: " + givenText;
        item.appendChild(givenLine);

        var correctLine = document.createElement("p");
        correctLine.className = "review-correct";
        correctLine.textContent = "Correct answer: " + q.options[q.answerIndex];
        item.appendChild(correctLine);

        if (q.explanation) {
          var explainLine = document.createElement("p");
          explainLine.className = "review-explain";
          explainLine.textContent = q.explanation;
          item.appendChild(explainLine);
        }

        reviewCard.appendChild(item);
      });
    }

    section.appendChild(reviewCard);
  }

  function resultMessage(pct) {
    if (pct >= 90) {
      return "Excellent command of the material.";
    }
    if (pct >= 75) {
      return "Solid understanding, a few gaps to close.";
    }
    if (pct >= 50) {
      return "Halfway there - review the missed categories below.";
    }
    return "Significant review needed before the test.";
  }

  document.addEventListener("DOMContentLoaded", init);
})();
