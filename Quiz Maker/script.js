// QuizMaker project (client-side only)
// saves quizzes in localStorage, lets you take them
// note: not super optimized but works fine for now :)

const quizKey = 'quizmaker_v1'
let quizzes = loadQuizzes() // load from localStorage if any

// grabbing DOM elements (from html)
const createBtn = document.getElementById('createBtn')
const createModal = document.getElementById('createModal')
const closeCreate = document.getElementById('closeCreate')
const createForm = document.getElementById('createForm')
const questionsContainer = document.getElementById('questionsContainer')
const addQuestion = document.getElementById('addQuestion')
const quizList = document.getElementById('quizList')
const mainArea = document.getElementById('mainArea')
const resetStorage = document.getElementById('resetStorage')

// event listeners
createBtn.addEventListener('click', () => openCreate())
closeCreate.addEventListener('click', () => createModal.classList.remove('active'))
addQuestion.addEventListener('click', addQuestionCard)
createForm.addEventListener('submit', saveQuiz)
resetStorage.addEventListener('click', () => {
  if (confirm('Clear all quizzes?')) {
    localStorage.removeItem(quizKey)
    quizzes = []
    renderQuizList()
    mainArea.innerHTML = '<h2>All quizzes cleared</h2>'
  }
})

// first render
renderQuizList()


// ===== functions =====

// load from storage
function loadQuizzes() {
  try {
    return JSON.parse(localStorage.getItem(quizKey) || '[]')
  } catch (e) {
    return []
  }
}

function saveQuizzes() {
  localStorage.setItem(quizKey, JSON.stringify(quizzes))
}

// render sidebar list
function renderQuizList() {
  quizList.innerHTML = quizzes.map((q, i) =>
    `<li data-id="${i}">${escapeHtml(q.title)} <div class="small">(${q.questions.length} Qs)</div></li>`
  ).join('')

  // attach click
  quizList.querySelectorAll('li').forEach(li => {
    li.addEventListener('click', () => openQuiz(Number(li.dataset.id)))
  })
}

// open modal for creating new quiz
function openCreate() {
  questionsContainer.innerHTML = ''
  // add one default question by default
  addQuestionCard()
  createModal.classList.add('active')
}

// add question block inside form
function addQuestionCard(pref = {}) {
  const idx = questionsContainer.children.length
  const div = document.createElement('div')
  div.className = 'question-card'
  div.innerHTML = `
    <label>Question ${idx + 1}</label>
    <input name="qtext" placeholder="Question text" value="${escapeAttr(pref.qtext || '')}" required />
    <div class="form-row">
      <input name="opt1" placeholder="Option 1 (correct if chosen below)" value="${escapeAttr(pref.options ? pref.options[0] : '')}" />
      <input name="opt2" placeholder="Option 2" value="${escapeAttr(pref.options ? pref.options[1] : '')}" />
    </div>
    <div class="form-row">
      <input name="opt3" placeholder="Option 3 (optional)" value="${escapeAttr(pref.options ? pref.options[2] : '')}" />
      <input name="opt4" placeholder="Option 4 (optional)" value="${escapeAttr(pref.options ? pref.options[3] : '')}" />
    </div>
    <label class="small">Correct answer:</label>
    <select name="correct">
      <option value="0">Option 1</option>
      <option value="1">Option 2</option>
      <option value="2">Option 3</option>
      <option value="3">Option 4</option>
    </select>
    <div style="display:flex;gap:.4rem;margin-top:.4rem;">
      <button type="button" class="btn remove">Remove</button>
    </div>
  `
  questionsContainer.appendChild(div)

  // remove button
  div.querySelector('.remove').addEventListener('click', () => {
    div.remove()
    refreshQuestionLabels()
  })
}

// fix labels after removing questions
function refreshQuestionLabels() {
  questionsContainer.querySelectorAll('.question-card').forEach((c, i) => {
    c.querySelector('label').textContent = `Question ${i + 1}`
  })
}

// save quiz to storage
function saveQuiz(e) {
  e.preventDefault()
  const fd = new FormData(createForm)
  const title = fd.get('title')?.trim() || 'Untitled Quiz'

  const cards = Array.from(questionsContainer.querySelectorAll('.question-card'))
  if (cards.length === 0) {
    alert('Add at least one question')
    return
  }

  const questions = cards.map(card => {
    const qtext = card.querySelector('input[name="qtext"]').value.trim()
    const opts = [
      card.querySelector('input[name="opt1"]').value.trim(),
      card.querySelector('input[name="opt2"]').value.trim(),
      card.querySelector('input[name="opt3"]').value.trim(),
      card.querySelector('input[name="opt4"]').value.trim()
    ].filter(Boolean) // remove empty ones
    const correct = Number(card.querySelector('select[name="correct"]').value)
    return { qtext, options: opts, correct: Math.min(correct, opts.length - 1) }
  })

  quizzes.push({ title, questions, created: Date.now() })
  saveQuizzes()
  createModal.classList.remove('active')
  renderQuizList()
  mainArea.innerHTML = `<h2>Saved quiz: ${escapeHtml(title)}</h2><p class="small">${questions.length} questions</p>`
}

// open quiz for taking
function openQuiz(index) {
  const quiz = quizzes[index]
  if (!quiz) return

  // render quiz taking ui
  mainArea.innerHTML = `<h2>${escapeHtml(quiz.title)}</h2><div id="quizContent"></div>`
  const qc = document.getElementById('quizContent')
  let current = 0
  const userAnswers = new Array(quiz.questions.length).fill(null)

  function renderQuestion() {
    const q = quiz.questions[current]
    qc.innerHTML = `
      <div class="question">
        <h3>Q${current + 1}. ${escapeHtml(q.qtext)}</h3>
        <div class="opts">
          ${q.options.map((o, i) => `<div class="option" data-i="${i}">${escapeHtml(o)}</div>`).join('')}
        </div>
        <div style="margin-top:.6rem;display:flex;justify-content:space-between;">
          <div>
            <button id="prevBtn" class="btn">Prev</button>
            <button id="nextBtn" class="btn">Next</button>
          </div>
          <div><button id="submitQuiz" class="btn primary">Submit Quiz</button></div>
        </div>
      </div>
    `
    // attach click for options
    qc.querySelectorAll('.option').forEach(opt => {
      opt.addEventListener('click', () => {
        const i = Number(opt.dataset.i)
        userAnswers[current] = i
        qc.querySelectorAll('.option').forEach(o => o.classList.remove('selected'))
        opt.classList.add('selected')
      })

      // restore selected if user already chose
      const chosen = userAnswers[current]
      if (chosen !== null) {
        const sel = qc.querySelector(`.option[data-i="${chosen}"]`)
        if (sel) sel.classList.add('selected')
      }
    })

    // prev/next
    document.getElementById('prevBtn').disabled = current === 0
    document.getElementById('prevBtn').onclick = () => { current = Math.max(0, current - 1); renderQuestion() }
    document.getElementById('nextBtn').onclick = () => { current = Math.min(quiz.questions.length - 1, current + 1); renderQuestion() }
    document.getElementById('submitQuiz').onclick = submitQuiz
  }

  // submit answers
  function submitQuiz() {
    let score = 0
    const results = quiz.questions.map((q, i) => {
      const correct = q.correct
      const chosen = userAnswers[i]
      const ok = chosen === correct
      if (ok) score++
      return { q, chosen, ok }
    })

    qc.innerHTML = `
      <h3>Result: ${score} / ${quiz.questions.length}</h3>
      ${results.map((r, idx) => `
        <div class="question-card ${r.ok ? 'result-correct' : 'result-wrong'}">
          <strong>Q${idx + 1}.</strong> ${escapeHtml(r.q.qtext)}<br/>
          <div class="small">Your answer: ${r.chosen === null ? '<em>None</em>' : escapeHtml(r.q.options[r.chosen] || '')}</div>
          <div class="small">Correct answer: ${escapeHtml(r.q.options[r.q.correct] || '')}</div>
        </div>
      `).join('')}
      <div style="margin-top:.6rem">
        <button id="closeResult" class="btn">Close</button>
      </div>
    `
    document.getElementById('closeResult').onclick = () => {
      mainArea.innerHTML = `<h2>${escapeHtml(quiz.title)}</h2><p class="small">Select a quiz from the left to take it again.</p>`
    }
  }

  renderQuestion()
}


// ===== helpers =====

// escape html (so user input doesn’t break layout)
function escapeHtml(str) {
  if (!str) return ''
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]))
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/"/g, '&quot;')
}
