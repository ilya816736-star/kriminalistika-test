const views = {
  start: document.querySelector("#start-view"),
  test: document.querySelector("#test-view"),
  result: document.querySelector("#result-view"),
};

const elements = {
  loading: document.querySelector("#loading"),
  startButton: document.querySelector("#start-button"),
  retryButton: document.querySelector("#retry-button"),
  previousButton: document.querySelector("#previous-button"),
  nextButton: document.querySelector("#next-button"),
  attemptBadge: document.querySelector("#attempt-badge"),
  questionTitle: document.querySelector("#question-title"),
  questionCategory: document.querySelector("#question-category"),
  questionText: document.querySelector("#question-text"),
  options: document.querySelector("#options"),
  progressBar: document.querySelector("#progress-bar"),
  progressPercent: document.querySelector("#progress-percent"),
  scoreRing: document.querySelector("#score-ring"),
  scorePercent: document.querySelector("#score-percent"),
  resultStatus: document.querySelector("#result-status"),
  resultMessage: document.querySelector("#result-message"),
  correctCount: document.querySelector("#correct-count"),
  incorrectCount: document.querySelector("#incorrect-count"),
  reviewList: document.querySelector("#review-list"),
};

let questionBank = [];
let currentQuestions = [];
let answers = [];
let currentIndex = 0;
let attemptNumber = 1;

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function showView(name) {
  Object.entries(views).forEach(([key, element]) => {
    element.hidden = key !== name;
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function loadQuestions() {
  elements.loading.classList.add("visible");
  try {
    const response = await fetch("./materials/merged-questions.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`Ошибка загрузки базы: ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data) || data.length < 30) throw new Error("Недостаточно вопросов");
    questionBank = data;
  } catch (error) {
    elements.loading.textContent = "Не удалось загрузить базу вопросов";
    console.error(error);
  } finally {
    if (questionBank.length >= 30) elements.loading.classList.remove("visible");
  }
}

function beginAttempt() {
  if (questionBank.length < 30) {
    elements.loading.textContent = "База вопросов недоступна";
    elements.loading.classList.add("visible");
    return;
  }

  currentQuestions = shuffled(questionBank).slice(0, 30);
  answers = Array(30).fill(null);
  currentIndex = 0;
  elements.attemptBadge.textContent = `Попытка ${attemptNumber}`;
  showView("test");
  renderQuestion();
}

function renderQuestion() {
  const question = currentQuestions[currentIndex];
  elements.questionTitle.textContent = `Вопрос ${currentIndex + 1} из 30`;
  elements.questionCategory.textContent = question.category || "Криминалистика";
  elements.questionText.textContent = question.text;
  elements.options.replaceChildren();

  question.options.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option-button";
    button.setAttribute("role", "radio");
    button.setAttribute("aria-checked", answers[currentIndex] === option.id ? "true" : "false");
    if (answers[currentIndex] === option.id) button.classList.add("selected");

    const letter = document.createElement("span");
    letter.className = "option-letter";
    letter.textContent = option.id.toUpperCase();

    const text = document.createElement("span");
    text.className = "option-text";
    text.textContent = option.text;

    button.append(letter, text);
    button.addEventListener("click", () => {
      answers[currentIndex] = option.id;
      renderQuestion();
    });
    elements.options.append(button);
  });

  const answered = answers.filter((answer) => answer !== null).length;
  const progress = Math.round((answered / 30) * 100);
  elements.progressBar.style.width = `${progress}%`;
  elements.progressPercent.textContent = `${progress}%`;
  elements.previousButton.disabled = currentIndex === 0;
  elements.nextButton.disabled = answers[currentIndex] === null;
  elements.nextButton.querySelector("span").textContent =
    currentIndex === 29 ? "Завершить тест" : "Следующий вопрос";
}

function finishAttempt() {
  if (answers.some((answer) => answer === null)) return;
  const correct = currentQuestions.reduce(
    (total, question, index) => total + (answers[index] === question.correct ? 1 : 0),
    0,
  );
  const incorrect = 30 - correct;
  const percent = Math.round((correct / 30) * 100);

  elements.scorePercent.textContent = `${percent}%`;
  elements.scoreRing.style.setProperty("--score", `${percent}%`);
  elements.correctCount.textContent = String(correct);
  elements.incorrectCount.textContent = String(incorrect);

  if (percent >= 75) {
    elements.resultStatus.textContent = "Тест выполнен";
    elements.resultMessage.textContent = "Отличный результат! Вы уверенно справились с тестовыми заданиями.";
  } else if (percent >= 50) {
    elements.resultStatus.textContent = "Частично пройден";
    elements.resultMessage.textContent = "Есть хорошие результаты, но отдельные темы стоит повторить.";
  } else {
    elements.resultStatus.textContent = "Тест не пройден";
    elements.resultMessage.textContent = "Повторите материал и пройдите тест ещё раз.";
  }

  renderReview();
  showView("result");
}

function optionById(question, id) {
  return question.options.find((option) => option.id === id);
}

function renderReview() {
  elements.reviewList.replaceChildren();

  currentQuestions.forEach((question, index) => {
    const selectedId = answers[index];
    const correct = selectedId === question.correct;
    const selected = optionById(question, selectedId);
    const right = optionById(question, question.correct);

    const card = document.createElement("article");
    card.className = `review-card ${correct ? "correct" : "incorrect"}`;

    const summary = document.createElement("button");
    summary.type = "button";
    summary.className = "review-summary";

    const number = document.createElement("span");
    number.className = "review-number";
    number.textContent = String(index + 1).padStart(2, "0");

    const title = document.createElement("span");
    title.className = "review-question";
    title.textContent = question.text;

    const status = document.createElement("span");
    status.className = "review-status";
    status.textContent = correct ? "Верно" : "Ошибка";

    summary.append(number, title, status);
    summary.addEventListener("click", () => card.classList.toggle("open"));

    const detail = document.createElement("div");
    detail.className = "review-detail";

    const chosen = document.createElement("p");
    chosen.className = "review-answer user-answer";
    chosen.innerHTML = `<span>Ваш ответ:</span> ${selected ? `${selected.id.toUpperCase()}) ${selected.text}` : "Ответ не выбран"}`;

    const rightAnswer = document.createElement("p");
    rightAnswer.className = "review-answer correct-answer";
    rightAnswer.innerHTML = `<span>Правильный ответ:</span> ${right.id.toUpperCase()}) ${right.text}`;

    const explanation = document.createElement("p");
    explanation.className = "explanation";
    explanation.textContent = correct
      ? `Выбранный вариант «${selected.text}» соответствует формулировке вопроса и отмечен как правильный в объединённой базе.`
      : `Вы выбрали «${selected ? selected.text : "нет ответа"}», но в базе правильным вариантом является «${right.text}». Выбор отмечен как неправильный по принципу одного правильного ответа.`;

    detail.append(chosen, rightAnswer, explanation);
    card.append(summary, detail);
    elements.reviewList.append(card);
  });
}

elements.startButton.addEventListener("click", beginAttempt);
elements.retryButton.addEventListener("click", () => {
  attemptNumber += 1;
  beginAttempt();
});
elements.previousButton.addEventListener("click", () => {
  if (currentIndex > 0) {
    currentIndex -= 1;
    renderQuestion();
  }
});
elements.nextButton.addEventListener("click", () => {
  if (answers[currentIndex] === null) return;
  if (currentIndex < 29) {
    currentIndex += 1;
    renderQuestion();
  } else {
    finishAttempt();
  }
});

loadQuestions();
