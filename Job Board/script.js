// Simple Job Board thing (college internship project)
// Might add more features later if I get time

// sample data just to test things
const sampleJobs = [
  { id: 1, title: "Frontend Developer", company: "Astra Labs", location: "Bengaluru", remote: true, desc: "Build modern UIs with React and CSS.", posted: new Date('2025-08-01') },
  { id: 2, title: "Backend Engineer", company: "BytePulse", location: "Hyderabad", remote: false, desc: "Design scalable APIs and DBs.", posted: new Date('2025-07-26') },
  { id: 3, title: "UI/UX Designer", company: "Luma", location: "Remote", remote: true, desc: "Design delightful interfaces and prototypes.", posted: new Date('2025-07-20') }
];

const jobsKey = 'jobboard_jobs_v1';
let jobs = loadJobs(); // load from storage if any, else use sample

// just grabbing elements
const jobsList   = document.getElementById('jobsList');
const search     = document.getElementById('search');
const remoteFilter = document.getElementById('remoteFilter');
const sortSelect = document.getElementById('sortSelect');

const jobModal   = document.getElementById('jobModal');
const jobDetail  = document.getElementById('jobDetail');
const closeModal = document.getElementById('closeModal');
const applyBtn   = document.getElementById('applyBtn');

const newJobBtn  = document.getElementById('newJobBtn');
const postModal  = document.getElementById('postModal');
const closePost  = document.getElementById('closePost');
const cancelPost = document.getElementById('cancelPost');
const jobForm    = document.getElementById('jobForm');

// initial render
renderJobs();

// ===== events =====

// search/filter
search.addEventListener('input', renderJobs)
remoteFilter.addEventListener('change', renderJobs)
sortSelect.addEventListener('change', renderJobs)

// modal close/open stuff
closeModal.addEventListener('click', () => jobModal.classList.remove('active'))
closePost.addEventListener('click', () => postModal.classList.remove('active'))
cancelPost.addEventListener('click', () => postModal.classList.remove('active'))
newJobBtn.addEventListener('click', () => postModal.classList.add('active'))

// form submit new job
jobForm.addEventListener('submit', e=>{
  e.preventDefault()
  const fd = new FormData(jobForm)

  // TODO: validate inputs better?
  const job = {
    id: Date.now(),
    title: fd.get('title'),
    company: fd.get('company'),
    location: fd.get('location') || 'Remote',
    remote: fd.get('remote') === 'on',
    desc: fd.get('desc'),
    applyUrl: fd.get('applyUrl'),
    posted: new Date()
  }
  // will Put new jobs at top instead, easier to see
  jobs.unshift(job)
  saveJobs()

  jobForm.reset()
  postModal.classList.remove('active')
  renderJobs()
})

// fake apply button
applyBtn.addEventListener('click', ()=>{
  alert('just simulating an application... in real site this would send resume')
  jobModal.classList.remove('active')
})


// ===== functions =====

// load from localStorage
function loadJobs(){
  try {
    const raw = localStorage.getItem(jobsKey)
    if(raw) return JSON.parse(raw).map(j=>({...j, posted:new Date(j.posted)}))
  } catch(e) {
    // Will deal with errors after learning more
  }
  return [...sampleJobs]
}

function saveJobs(){
  localStorage.setItem(jobsKey, JSON.stringify(jobs))
}

// main render function
function renderJobs(){
  const q = search.value.trim().toLowerCase()
  let out = jobs.slice()

  // filter: if remote
  if(remoteFilter.checked){
    out = out.filter(j => j.remote || (j.location && j.location.toLowerCase().includes('remote')))
  }

  // filter: used search text
  if(q){
    out = out.filter(j => (j.title + ' ' + j.company + ' ' + j.location + ' ' + j.desc).toLowerCase().includes(q))
  }

  // sort
  const sort = sortSelect.value
  if(sort === 'new') out.sort((a,b)=> b.posted - a.posted)
  else if(sort === 'title') out.sort((a,b)=> a.title.localeCompare(b.title))

  // render html
  jobsList.innerHTML = out.map(j => `
    <article class="job glass" data-id="${j.id}">
      <div class="left">
        <div class="logo">${(j.company||'C').slice(0,1)}</div>
        <div class="meta">
          <h4>${escapeHtml(j.title)}</h4>
          <p>${escapeHtml(j.company)} • ${escapeHtml(j.location)} ${j.remote? '• Remote':''}</p>
        </div>
      </div>
      <div class="right">
        <small style="color:var(--muted)">${timeAgo(j.posted)}</small>
      </div>
    </article>
  `).join('')

  // attach click listeners
  document.querySelectorAll('.job').forEach(card=>{
    card.addEventListener('click', ()=>{
      const id = Number(card.dataset.id)
      openJob(id)
    })
  })

  // empty case
  if(out.length === 0){
    jobsList.innerHTML = `<div style="padding:1.25rem;color:var(--muted)">No jobs found — maybe change filters or add one yourself.</div>`
  }
}

// open job details
function openJob(id){
  const j = jobs.find(x=>x.id===id)
  if(!j) return

  jobDetail.innerHTML = `
    <h2>${escapeHtml(j.title)}</h2>
    <p style="color:var(--muted)">${escapeHtml(j.company)} • ${escapeHtml(j.location)} ${j.remote? '• Remote':''}</p>
    <p style="margin-top:.6rem">${escapeHtml(j.desc)}</p>
    <p style="margin-top:.6rem"><small>Posted: ${j.posted.toLocaleDateString()}</small></p>
    ${j.applyUrl? `<p style="margin-top:.6rem"><a href="${escapeAttr(j.applyUrl)}" target="_blank" rel="noopener">Apply here</a></p>`:''}
  `
  jobModal.classList.add('active')
}

// helper fns
function timeAgo(d){
  const s = Math.floor((Date.now() - d)/1000)
  if(s < 60) return `${s}s ago`
  if(s < 3600) return `${Math.floor(s/60)}m ago`
  if(s < 86400) return `${Math.floor(s/3600)}h ago`
  return `${Math.floor(s/86400)}d ago`
}

// basic html escaping
function escapeHtml(str){
  if(!str) return ''
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}
function escapeAttr(s){ return escapeHtml(s).replace(/"/g,'&quot;') }
