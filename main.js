/* ═══════════════════════════════════════════════════════════
   CarbonTrace Pro v4 — main.js
   All logic: calculator, charts, commitments, AI, offsets,
   certificate, i18n, accessibility, compare
   ═══════════════════════════════════════════════════════════ */

import Chart from 'chart.js/auto'

// ── API KEY ──────────────────────────────────────────────
const API_KEY = null

// ── CONSTANTS ────────────────────────────────────────────
const GRID = { world:0.233, in:0.708, us:0.386, uk:0.228, de:0.366, fr:0.056, cn:0.555, au:0.656, no:0.026 }
const FAC  = { car:0.21, gas:0.202, beef:3.2, chicken:0.8, plant:0.15, fly_s:180, fly_l:900, shop:4.5 }
const CAT_COLORS = ['#5B9CF6','#00E87A','#FFB547','#E4619D','#A78BFA']
const BENCHMARKS = [
  { name:'1.5°C target', tpy:2.5, color:'#00E87A' },
  { name:'India avg',    tpy:1.9, color:'#FFB547' },
  { name:'World avg',    tpy:4.7, color:'#5B9CF6' },
  { name:'EU avg',       tpy:7.6, color:'#A78BFA' },
  { name:'US avg',       tpy:14.5,color:'#E4619D' },
]
const ACTIONS = [
  { id:'a01', title:'Skip one flight — take the train', desc:'A return short-haul flight emits ~360 kg CO₂e. Rail is 15× cleaner for the same journey.', save:'−360 kg/trip', annual:360, cat:'transport', impact:'high', done:false },
  { id:'a02', title:'Replace beef with legumes once/week', desc:'Swapping beef for lentils saves ~3.2 kg CO₂e per meal — small habit, big impact.', save:'−13 kg/month', annual:156, cat:'food', impact:'high', done:true },
  { id:'a03', title:'Switch to a renewable electricity tariff', desc:'100% renewable electricity can eliminate up to 50 kg CO₂e/month for an average home.', save:'−50 kg/month', annual:600, cat:'home', impact:'high', done:false },
  { id:'a04', title:'Commute by bike or foot 3 days/week', desc:'Each car trip replaced saves ~2.1 kg CO₂e. Cycling 3 days/week saves ~25 kg/month.', save:'−25 kg/month', annual:300, cat:'transport', impact:'high', done:false },
  { id:'a05', title:'Eat plant-based on weekdays', desc:'A plant-forward weekday diet cuts food emissions by roughly 40% vs average.', save:'−20 kg/month', annual:240, cat:'food', impact:'med', done:true },
  { id:'a06', title:'Lower thermostat by 1°C', desc:'Each degree cooler reduces heating energy 5–10%, saving ~6 kg CO₂e/month.', save:'−6 kg/month', annual:72, cat:'home', impact:'med', done:false },
  { id:'a07', title:'Buy secondhand for next clothing item', desc:'Manufacturing a garment emits 10–30 kg CO₂e. Secondhand avoids manufacturing entirely.', save:'−15 kg/item', annual:90, cat:'shopping', impact:'med', done:false },
  { id:'a08', title:'Turn off appliances on standby', desc:'Standby power accounts for 5–10% of home electricity — about 4 kg CO₂e/month.', save:'−4 kg/month', annual:48, cat:'home', impact:'low', done:true },
  { id:'a09', title:'Line-dry laundry instead of tumble dry', desc:'Each tumble dry uses ~2.5 kWh. Line drying is free and zero-carbon.', save:'−5 kg/month', annual:60, cat:'home', impact:'low', done:false },
  { id:'a10', title:'Use public transit for weekly errands', desc:'One car trip replaced per week = ~8 kg CO₂e saved monthly.', save:'−8 kg/month', annual:96, cat:'transport', impact:'low', done:false },
]
const PROJECTS = [
  { id:'p1', icon:'🌳', name:'Amazon Reforestation', type:'Forestry', desc:'Replanting native trees in degraded Amazon zones to capture carbon and restore biodiversity.', rate:15, unit:'20 trees planted', funded:false },
  { id:'p2', icon:'💨', name:'Wind Energy Expansion', type:'Renewables', desc:'Funding utility-scale wind turbines in regional grids to displace coal-fired electricity generation.', rate:10, unit:'4.2 MWh clean energy', funded:false },
  { id:'p3', icon:'🍳', name:'Clean Cookstoves Initiative', type:'Social Impact', desc:'Distributing efficient biomass cookstoves to rural communities to reduce firewood and indoor pollution.', rate:8, unit:'Saves 1.1 wood cords', funded:false },
]
const PROMPTS = [
  "What's my single biggest lever for reducing emissions?",
  "Give me a 30-day carbon reduction plan",
  "How does my footprint compare globally?",
  "Which food change saves the most CO₂?",
  "Explain the 1.5°C climate target simply",
  "How much would going car-free save per year?",
]
const I18N = {
  en: { dashboard:'Dashboard', calculator:'Calculator', commitments:'Commitments', ai:'AI Advisor', offsets:'Offsets', compare:'Compare', certificate:'Certificate' },
  hi: { dashboard:'डैशबोर्ड', calculator:'कैलकुलेटर', commitments:'प्रतिबद्धताएं', ai:'AI सलाहकार', offsets:'ऑफसेट', compare:'तुलना', certificate:'प्रमाणपत्र' },
  es: { dashboard:'Panel', calculator:'Calculadora', commitments:'Compromisos', ai:'Asesor IA', offsets:'Compensar', compare:'Comparar', certificate:'Certificado' },
  fr: { dashboard:'Tableau', calculator:'Calculateur', commitments:'Engagements', ai:'Conseiller IA', offsets:'Compenser', compare:'Comparer', certificate:'Certificat' },
  de: { dashboard:'Dashboard', calculator:'Rechner', commitments:'Engagements', ai:'KI-Berater', offsets:'Ausgleich', compare:'Vergleich', certificate:'Zertifikat' },
  zh: { dashboard:'仪表板', calculator:'计算器', commitments:'承诺', ai:'AI顾问', offsets:'碳抵消', compare:'对比', certificate:'证书' },
}

// ── STATE ────────────────────────────────────────────────
const S = {
  sliders: { car:12, pt:4, bike:2, elec:220, gas:40, renew:20, beef:3, meat:4, plant:9, fly:2, long:0, shop:3 },
  country: 'in',
  lang: 'en',
  actions: ACTIONS.map(a => ({ ...a })),
  chatHistory: [],
  offsetPct: 50,
  charts: {},
}

// ── HELPERS ──────────────────────────────────────────────
const $ = id => document.getElementById(id)
const fmt = (n, d=0) => Number(n).toFixed(d)

function calcEmissions() {
  const rf = 1 - S.sliders.renew / 100
  const gi = GRID[S.country] ?? GRID.world
  const transport = Math.round(S.sliders.car * FAC.car * 30)
  const food      = Math.round((S.sliders.beef * FAC.beef + S.sliders.meat * FAC.chicken + S.sliders.plant * FAC.plant) * 4)
  const home      = Math.round(S.sliders.elec * gi * rf + S.sliders.gas * FAC.gas)
  const shopping  = Math.round(S.sliders.shop * FAC.shop)
  const flights   = Math.round((S.sliders.fly * FAC.fly_s + S.sliders.long * FAC.fly_l) / 12)
  const total     = transport + food + home + shopping + flights
  return { transport, food, home, shopping, flights, total }
}

function calcScenarios(em) {
  const rf = 1 - S.sliders.renew / 100
  const gi = GRID[S.country] ?? GRID.world
  const base    = em.total
  const noCar   = base - em.transport + 0
  const vegan   = base - em.food + Math.round(S.sliders.plant * FAC.plant * 4 * 3)
  const renewEl = base - em.home + Math.round(S.sliders.elec * gi * 0 + S.sliders.gas * FAC.gas)
  const all     = Math.round(0 + Math.round(S.sliders.plant * FAC.plant * 4 * 3) + Math.round(S.sliders.elec * gi * 0 + S.sliders.gas * FAC.gas) + em.shopping + em.flights)
  return [base, Math.max(0,noCar), Math.max(0,vegan), Math.max(0,renewEl), Math.max(0,all)]
}

function getGrade(total) {
  const score = Math.round(Math.max(0, Math.min(100, 100 - total / 10)))
  const grade = score >= 85 ? 'A+' : score >= 75 ? 'A' : score >= 65 ? 'B+' : score >= 55 ? 'B' : score >= 45 ? 'C+' : score >= 35 ? 'C' : 'D'
  return { score, grade }
}

function getImpactText(key, val) {
  const gi = GRID[S.country] ?? GRID.world
  const rf = 1 - S.sliders.renew / 100
  const m = {
    car:   `~${fmt(val * FAC.car * 30)} kg CO₂e/month`,
    pt:    val > 5 ? '✓ Great — saves ~6× vs car' : 'Add more transit trips',
    bike:  val > 0 ? '✓ Zero emissions!' : 'Try adding a walk/cycle day',
    elec:  `~${fmt(val * gi * rf)} kg CO₂e/month`,
    gas:   `~${fmt(val * FAC.gas, 1)} kg CO₂e/month`,
    renew: `Saves ${val}% of electricity emissions`,
    beef:  `~${fmt(val * FAC.beef * 4)} kg CO₂e/month`,
    meat:  `~${fmt(val * FAC.chicken * 4)} kg CO₂e/month`,
    plant: `~${fmt(val * FAC.plant * 4, 1)} kg CO₂e/month ✓ low impact`,
    fly:   `~${fmt(val * FAC.fly_s / 12)} kg CO₂e/month`,
    long:  `~${fmt(val * FAC.fly_l / 12)} kg CO₂e/month`,
    shop:  `~${fmt(val * FAC.shop)} kg CO₂e/month`,
  }
  return m[key] ?? ''
}

function showToast(msg) {
  const t = $('toast')
  if (t) {
    t.textContent = msg
    t.classList.add('show')
    setTimeout(() => t.classList.remove('show'), 3000)
  }
}

// ── MAIN UPDATE ──────────────────────────────────────────
function update() {
  const em = calcEmissions()
  const { score, grade } = getGrade(em.total)
  const saved = Math.max(0, 376 - em.total)
  const annualT = +(em.total * 12 / 1000).toFixed(1)
  const doneCount = S.actions.filter(a => a.done).length

  // Dashboard KPIs
  $('heroTotal').textContent = em.total
  $('ecoScore').textContent  = score
  $('scoreNum').textContent  = score
  $('scoreFill').style.width = score + '%'
  $('scoreFill').parentElement.setAttribute('aria-valuenow', score)
  $('gradeLetter').textContent = grade
  $('gradeCircle').setAttribute('aria-label', `Climate grade: ${grade}`)
  $('kTrans').textContent  = em.transport
  $('kFood').textContent   = em.food
  $('kHome').textContent   = em.home
  $('kShop').textContent   = em.shopping
  $('kFlight').textContent = em.flights
  $('sPace').textContent   = annualT + 't'
  $('sSaved').textContent  = saved + ' kg'
  $('sActions').textContent = `${doneCount}/${S.actions.length}`
  $('sTrees').textContent  = fmt(saved / 21, 1)

  // Paris progress
  const myPct = Math.min(100, Math.round(annualT / 4.7 * 100))
  $('parisMyBar').style.width = myPct + '%'
  $('parisPace').textContent  = annualT + ' t/yr'

  // Calculator live
  $('liveTotal').textContent = em.total
  $('lbFill').style.width    = Math.min(100, Math.round(em.total / 1000 * 100)) + '%'
  $('cTrans').textContent    = em.transport + ' kg'
  $('cHome').textContent     = em.home + ' kg'
  $('cFood').textContent     = em.food + ' kg'
  $('cOther').textContent    = (em.shopping + em.flights) + ' kg'

  // Insights (guarded in case some cards are not rendered)
  if ($('ihTrees')) $('ihTrees').textContent = fmt(saved / 21, 1)
  if ($('ihWater')) $('ihWater').textContent = (saved * 68).toLocaleString()
  if ($('ihSaved')) $('ihSaved').textContent = saved
  if ($('ihPace')) $('ihPace').textContent  = annualT + 't'
  if ($('dcNum')) $('dcNum').textContent   = em.total

  // Offsets
  updateOffsets(em, annualT)

  // Compare scenarios
  const scens = calcScenarios(em)
  const maxS  = Math.max(...scens)
  ;['sc0','sc1','sc2','sc3','sc4'].forEach((id, i) => {
    $(id).textContent = scens[i] + ' kg'
    $('scb' + i).style.width = Math.round(scens[i] / maxS * 100) + '%'
  })

  // Certificate stats
  $('certTotal').textContent   = em.total + ' kg'
  $('certGrade').textContent   = grade
  $('certActions').textContent = `${doneCount}/${S.actions.length}`
  $('certSaved').textContent   = saved + ' kg'

  // Charts
  updateCharts(em, scens)
  updateCommitmentsProgress()
}

// ── OFFSETS ──────────────────────────────────────────────
function updateOffsets(em, annualT) {
  const pct    = S.offsetPct / 100
  const offset = +(annualT * pct).toFixed(2)
  const remain = +(annualT - offset).toFixed(2)
  $('ocCurrent').textContent = annualT + ' t/yr'
  $('ocOffset').textContent  = offset + ' t'
  $('ocRemain').textContent  = remain + ' t'
  $('impTons').textContent   = offset
  $('impTrees').textContent  = Math.round(offset * 50)
  $('impMiles').textContent  = Math.round(offset * 2190).toLocaleString()
  $('impBags').textContent   = Math.round(offset * 43)
}

function renderProjects() {
  const grid = $('projectsGrid')
  if (!grid) return
  grid.innerHTML = PROJECTS.map(p => `
    <div class="proj-card" role="listitem">
      <div class="proj-icon" aria-hidden="true">${p.icon}</div>
      <div class="proj-name">${p.name}</div>
      <div class="proj-type">${p.type}</div>
      <div class="proj-desc">${p.desc}</div>
      <div class="proj-cost">$${p.rate} <span style="font-size:12px;color:var(--text3);font-weight:400">/ ton</span></div>
      <div class="proj-detail" aria-label="Impact: ${p.unit}">${p.unit}</div>
      <button class="proj-btn ${p.funded ? 'funded' : ''}" data-proj="${p.id}"
        aria-label="${p.funded ? 'Already funded: ' + p.name : 'Fund project: ' + p.name}">
        ${p.funded ? '✓ Funded' : 'Fund Project'}
      </button>
    </div>`).join('')

  grid.querySelectorAll('.proj-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const proj = PROJECTS.find(p => p.id === btn.dataset.proj)
      if (proj) {
        proj.funded = !proj.funded
        renderProjects()
        showToast(proj.funded ? `✓ Funded: ${proj.name}` : `Unfunded: ${proj.name}`)
      }
    })
  })
}

// ── CHARTS ───────────────────────────────────────────────
const TICK = { color:'#8FA99E', font:{ family:'Space Grotesk', size:11 } }

function updateCharts(em, scens) {
  // Breakdown
  const bCtx = $('breakChart')
  if (bCtx) {
    if (S.charts.break) S.charts.break.destroy()
    S.charts.break = new Chart(bCtx, {
      type: 'bar',
      data: {
        labels: ['Transport','Food','Home','Shopping','Flights'],
        datasets: [{
          data: [em.transport, em.food, em.home, em.shopping, em.flights],
          backgroundColor: CAT_COLORS.map(c => c + 'BB'),
          borderColor: CAT_COLORS,
          borderWidth: 2, borderRadius: 8, borderSkipped: false,
        }],
      },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: i => ` ${i.raw} kg CO₂e` } } },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,.04)' }, ticks: { ...TICK, callback: v => v + 'kg' } },
          y: { grid: { display: false }, ticks: TICK },
        },
      },
    })
  }

  // Trend
  const tCtx = $('trendChart')
  if (tCtx && !S.charts.trend) {
    const days = Array.from({ length: 30 }, (_, i) => i + 1)
    const vals = days.map(d => Math.round(15 - d * 0.22 + Math.sin(d * 0.7) * 1.8))
    S.charts.trend = new Chart(tCtx, {
      type: 'line',
      data: {
        labels: days.map(d => d % 5 === 0 ? `D${d}` : ''),
        datasets: [{
          data: vals,
          borderColor: '#00E87A',
          backgroundColor: 'rgba(0,232,122,.07)',
          fill: true, tension: 0.4, pointRadius: 0, borderWidth: 2.5,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { title: i => `Day ${i[0].dataIndex + 1}`, label: i => ` ${i.raw} kg` } } },
        scales: {
          x: { grid: { display: false }, ticks: TICK },
          y: { grid: { color: 'rgba(255,255,255,.04)' }, ticks: { ...TICK, callback: v => v + 'kg' } },
        },
      },
    })
  }

  // Donut
  const dCtx = $('donutChart')
  if (dCtx) {
    if (S.charts.donut) {
      S.charts.donut.data.datasets[0].data = [em.transport, em.food, em.home, em.shopping, em.flights]
      S.charts.donut.update('active')
    } else {
      S.charts.donut = new Chart(dCtx, {
        type: 'doughnut',
        data: {
          labels: ['Transport','Food','Home','Shopping','Flights'],
          datasets: [{
            data: [em.transport, em.food, em.home, em.shopping, em.flights],
            backgroundColor: CAT_COLORS.map(c => c + 'CC'),
            borderColor: CAT_COLORS, borderWidth: 2, hoverOffset: 10,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false, cutout: '62%',
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: i => ` ${i.label}: ${i.raw} kg (${Math.round(i.raw / em.total * 100)}%)` } } },
        },
      })
    }
  }

  // Compare
  const cCtx = $('compareChart')
  if (cCtx) {
    if (S.charts.compare) S.charts.compare.destroy()
    const colors = ['#FFB547','#5B9CF6','#00E87A','#A78BFA','#00E87A']
    S.charts.compare = new Chart(cCtx, {
      type: 'bar',
      data: {
        labels: ['Current','Car-Free','Plant-Based','Renewables','All Changes'],
        datasets: [{
          data: scens,
          backgroundColor: colors.map(c => c + 'AA'),
          borderColor: colors, borderWidth: 2, borderRadius: 10, borderSkipped: false,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: i => ` ${i.raw} kg CO₂e/month` } } },
        scales: {
          x: { grid: { display: false }, ticks: { ...TICK, font: { ...TICK.font, size: 11 } } },
          y: { grid: { color: 'rgba(255,255,255,.04)' }, ticks: { ...TICK, callback: v => v + 'kg' } },
        },
        animation: { duration: 700, easing: 'easeOutBounce' },
      },
    })
  }
}

// ── SLIDERS ──────────────────────────────────────────────
const SLIDER_CFG = [
  { id:'Car',   key:'car',   unit:'km',     label:'Car km/day' },
  { id:'Pt',    key:'pt',    unit:'trips',  label:'Transit trips/week' },
  { id:'Bike',  key:'bike',  unit:'days',   label:'Cycling days/week' },
  { id:'Elec',  key:'elec',  unit:'kWh',    label:'Electricity kWh' },
  { id:'Gas',   key:'gas',   unit:'units',  label:'Gas units' },
  { id:'Renew', key:'renew', unit:'%',      label:'Renewables %' },
  { id:'Beef',  key:'beef',  unit:'meals',  label:'Beef meals' },
  { id:'Meat',  key:'meat',  unit:'meals',  label:'Meat meals' },
  { id:'Plant', key:'plant', unit:'meals',  label:'Plant meals' },
  { id:'Fly',   key:'fly',   unit:'flights',label:'Short flights' },
  { id:'Long',  key:'long',  unit:'flights',label:'Long flights' },
  { id:'Shop',  key:'shop',  unit:'items',  label:'Items/month' },
]

function initSliders() {
  SLIDER_CFG.forEach(({ id, key, unit }) => {
    const slider = $(`s${id}`)
    const valEl  = $(`v${id}`)
    const impEl  = $(`i${id}`)
    if (!slider) return

    if (impEl) impEl.textContent = getImpactText(key, S.sliders[key])

    slider.addEventListener('input', () => {
      const v = Number(slider.value)
      S.sliders[key] = v
      slider.setAttribute('aria-valuenow', v)
      if (valEl) valEl.textContent = Math.round(v) + ' ' + unit
      if (impEl) impEl.textContent = getImpactText(key, v)
      update()
    })
  })
}

// ── COMMITMENTS ──────────────────────────────────────────
function renderCommitments(filter = 'all') {
  const grid = $('actionGrid')
  if (!grid) return

  const list = filter === 'big'
    ? S.actions.filter(a => a.impact === 'high')
    : filter === 'all' ? S.actions
    : S.actions.filter(a => a.cat === filter)

  grid.innerHTML = list.map(a => `
    <div class="ac ${a.done ? 'done' : ''}" role="listitem" aria-label="${a.title}${a.done ? ' (committed)' : ''}">
      <button class="ac-chk ${a.done ? 'on' : ''}" data-id="${a.id}"
        aria-label="${a.done ? 'Remove commitment: ' : 'Commit to: '}${a.title}"
        aria-pressed="${a.done}">
        ${a.done ? '✓' : ''}
      </button>
      <div class="ac-body">
        <div class="ac-title" style="text-decoration:${a.done ? 'line-through' : 'none'}">${a.title}</div>
        <div class="ac-desc">${a.desc}</div>
        <div class="ac-meta">
          <span class="ac-save" aria-label="Savings: ${a.save}">${a.save}</span>
          <span class="ac-cat">${a.cat}</span>
          <span class="ac-imp imp-${a.impact}" aria-label="${a.impact} impact">${{ high:'High', med:'Medium', low:'Low' }[a.impact]} impact</span>
        </div>
      </div>
    </div>`).join('')

  grid.querySelectorAll('.ac-chk').forEach(btn => {
    btn.addEventListener('click', () => {
      const ac = S.actions.find(a => a.id === btn.dataset.id)
      if (ac) {
        ac.done = !ac.done
        showToast(ac.done ? `✓ Committed: ${ac.title}` : `Removed: ${ac.title}`)
        renderCommitments(document.querySelector('.fb.active')?.dataset.f || 'all')
        update()
      }
    })
  })
}

function updateCommitmentsProgress() {
  const done  = S.actions.filter(a => a.done).length
  const total = S.actions.length
  const pct   = Math.round(done / total * 100)
  const circ  = 2 * Math.PI * 32
  const offset = circ * (1 - pct / 100)
  const fill = $('prFill')
  if (fill) {
    fill.style.strokeDashoffset = offset
    fill.parentElement.setAttribute('aria-valuenow', pct)
  }
  const pt = $('prText'); if (pt) pt.textContent = pct + '%'
  const pn = $('progNum'); if (pn) pn.textContent = `${done}/${total}`

  // Reduction tracker
  const annualSavings = S.actions
    .filter(a => a.done)
    .reduce((sum, a) => sum + (a.annual || 0), 0)
  const em = calcEmissions()
  const projected = Math.max(0, em.total - Math.round(annualSavings / 12))
  const redPct    = em.total > 0 ? Math.round((1 - projected / em.total) * 100) : 0

  const rs = $('rtStart');     if (rs) rs.textContent = em.total + ' kg/mo'
  const rv = $('rtSavings');   if (rv) rv.textContent = annualSavings + ' kg/yr'
  const rp = $('rtProjected'); if (rp) rp.textContent = projected + ' kg/mo'
  const rf = $('rtpFill');     if (rf) rf.style.width = Math.min(100, redPct) + '%'
  const rb = $('rtProgressBar'); if (rb) rb.setAttribute('aria-valuenow', redPct)
}

// ── AI CHAT ──────────────────────────────────────────────
function renderPromptChips() {
  const row = $('promptChips')
  if (!row) return
  row.innerHTML = PROMPTS.map(p => `
    <button class="prompt-chip" role="listitem" aria-label="Ask: ${p}">${p}</button>`).join('')
  row.querySelectorAll('.prompt-chip').forEach(btn => {
    btn.addEventListener('click', () => sendChat(btn.textContent))
  })
}

async function sendChat(text) {
  if (!text.trim()) return

  const win = $('chatWin')

  // user message box
  const userDiv = document.createElement('div')
  userDiv.className = 'msg user'
  userDiv.innerHTML =
    `<div class="msg-av usr">👤</div>
     <div class="msg-bbl usr">${escapeHtml(text)}</div>`

  win.appendChild(userDiv)

  // demo AI responses
  const responses = [
    "Reducing car usage can lower your emissions significantly.",
    "Switching to renewable electricity improves sustainability score.",
    "Using public transport reduces transport emissions.",
    "Plant based meals can reduce food related emissions.",
    "Lower shopping frequency helps reduce manufacturing carbon output."
  ]

  const randomReply =
    responses[Math.floor(Math.random() * responses.length)]

  setTimeout(() => {
    appendAIMessage(win, randomReply)
  }, 800)

  win.scrollTop = win.scrollHeight
}

function appendAIMessage(win, text) {
  const div = document.createElement('div')
  div.className = 'msg'
  div.setAttribute('aria-label', 'AI response')
  div.innerHTML = `<div class="msg-av ai" aria-hidden="true">✦</div><div class="msg-bbl ai">${mdToHtml(text)}</div>`
  win.appendChild(div)
  win.scrollTop = win.scrollHeight
}

function mdToHtml(text) {
  return text
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,'<em>$1</em>')
    .split(/\n{2,}/)
    .map(p => {
      p = p.trim(); if (!p) return ''
      const lines = p.split('\n')
      if (lines.every(l => /^[-•]/.test(l.trim()))) {
        return `<ul>${lines.map(l => `<li>${l.replace(/^[-•]\s*/,'')}</li>`).join('')}</ul>`
      }
      return `<p>${p.replace(/\n/g,'<br>')}</p>`
    }).filter(Boolean).join('')
}

function escapeHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
}

// ── CERTIFICATE ──────────────────────────────────────────
function generateCertificate() {
  const name = $('certName').value.trim()
  if (!name) { showToast('⚠️ Please enter your name'); $('certName').focus(); return }
  const org = $('certOrg').value.trim()
  $('certDisplayName').textContent = name
  $('certOrgDisplay').textContent  = org || ''
  $('certDate').textContent = new Date().toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric' })
  $('certPreview').style.display = 'block'
  $('certPreview').scrollIntoView({ behavior: 'smooth' })
  showToast('🎉 Certificate generated!')
}

function downloadCertificate() {
  const doc = $('certDoc')
  if (!doc) return
  const w = window.open('', '_blank')
  w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
    <title>CarbonTrace Certificate</title>
    <style>
      body{font-family:'Space Grotesk',sans-serif;background:#fff;color:#1a2820;margin:0;padding:40px}
      .cert{max-width:700px;margin:0 auto;border:2px solid #00E87A;border-radius:16px;padding:48px;position:relative}
      .cert::before{content:'';position:absolute;top:0;left:0;right:0;height:6px;background:linear-gradient(90deg,#00B85F,#00E87A,#00B85F);border-radius:16px 16px 0 0}
      .cert-header{text-align:center;margin-bottom:32px;padding-bottom:24px;border-bottom:2px solid rgba(0,232,122,.2)}
      .cert-logo{font-size:40px;margin-bottom:8px}
      .cert-brand{font-size:24px;font-weight:800;color:#0D1714}
      .cert-tagline{font-size:13px;color:#4D6B61;text-transform:uppercase;letter-spacing:.1em}
      .cert-body{text-align:center;margin-bottom:32px}
      .cert-pre{font-size:14px;color:#4D6B61;margin-bottom:8px}
      .cert-name{font-size:2.2rem;font-weight:800;color:#0D1714;margin-bottom:4px}
      .cert-from{font-size:14px;color:#4D6B61;margin-bottom:16px}
      .cert-text{font-size:14px;color:#2D4A3E;line-height:1.7;max-width:500px;margin:0 auto 24px}
      .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;background:rgba(0,232,122,.06);border-radius:12px;padding:20px}
      .stat-num{font-size:1.2rem;font-weight:700;color:#0D1714;margin-bottom:4px}
      .stat-num.g{color:#00B85F}
      .stat-lbl{font-size:11px;color:#4D6B61}
      .cert-footer{display:flex;justify-content:space-between;padding-top:24px;border-top:1px solid rgba(0,232,122,.2)}
      @media print{body{padding:0}.cert{border:none}}
    </style></head><body>
    ${doc.outerHTML.replace('class="cert-doc"','class="cert"')}
    <script>window.print()<\/script>
  </body></html>`)
  w.document.close()
}

// ── LANGUAGE ─────────────────────────────────────────────
function setLang(lang) {
  S.lang = lang
  const t = I18N[lang] || I18N.en
  document.querySelectorAll('.sn').forEach(btn => {
    const tab = btn.dataset.tab
    if (t[tab]) btn.querySelector('.sn-txt').textContent = t[tab]
  })
  document.documentElement.lang = lang
  document.documentElement.dir  = lang === 'ar' ? 'rtl' : 'ltr'
}

// ── TAB NAVIGATION ────────────────────────────────────────
function initTabs() {
  const tabTitles = {
    dashboard: 'Dashboard', calculator: 'Calculator', commitments: 'Commitments',
    ai: 'AI Advisor', offsets: 'Offsets', compare: 'Compare', certificate: 'Certificate',
  }
  document.querySelectorAll('.sn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab

      document.querySelectorAll('.sn').forEach(b => {
        b.classList.remove('active')
        b.removeAttribute('aria-current')
      })
      btn.classList.add('active')
      btn.setAttribute('aria-current', 'page')

      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'))
      const page = $(`page-${tab}`)
      if (page) {
        page.classList.add('active')
        page.focus()
      }

      const t = I18N[S.lang] || I18N.en
      $('tbTitle').textContent = t[tab] || tabTitles[tab] || tab

      // Close mobile sidebar
      if (window.innerWidth < 900) $('sidebar').classList.remove('open')
    })
  })
}

// ── INIT ─────────────────────────────────────────────────
async function init() {
  // Loading messages
  const msgs = ['Calculating your footprint…','Loading AI features…','Rendering charts…','Almost ready…']
  let i = 0
  const msgEl = $('ldMsg')
  const interval = setInterval(() => { if (msgEl && msgs[i]) msgEl.textContent = msgs[i++]; if (i >= msgs.length) clearInterval(interval) }, 500)

  // Init all components
  initTabs()
  initSliders()
  renderCommitments()
  renderPromptChips()
  renderProjects()

  // Filter buttons
  document.querySelectorAll('.fb').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.fb').forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      renderCommitments(btn.dataset.f)
    })
  })

  // Country selector
  $('countrySel').addEventListener('change', e => {
    S.country = e.target.value
    update()
  })

  // Language selector
  $('langSel').addEventListener('change', e => setLang(e.target.value))

  // Mobile menu
  $('menuBtn').addEventListener('click', () => {
    const sb = $('sidebar')
    const open = sb.classList.toggle('open')
    $('menuBtn').setAttribute('aria-expanded', open)
  })

  // Offset slider
  $('offsetPct').addEventListener('input', e => {
    S.offsetPct = Number(e.target.value)
    $('offsetPctVal').textContent = S.offsetPct + '%'
    const em = calcEmissions()
    updateOffsets(em, +(em.total * 12 / 1000).toFixed(1))
  })

  // Chat send
  $('chatSend').addEventListener('click', () => {
    const txt = $('chatIn').value.trim()
    if (txt) { sendChat(txt); $('chatIn').value = '' }
  })
  $('chatIn').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const txt = $('chatIn').value.trim()
      if (txt) { sendChat(txt); $('chatIn').value = '' }
    }
  })
  // Auto-resize textarea
  $('chatIn').addEventListener('input', function() {
    this.style.height = 'auto'
    this.style.height = Math.min(this.scrollHeight, 120) + 'px'
  })

  // Certificate
  $('genCertBtn').addEventListener('click', generateCertificate)
  $('downloadCertBtn').addEventListener('click', downloadCertificate)
  $('shareCertBtn').addEventListener('click', () => {
    if (navigator.share) {
      navigator.share({ title:'My CarbonTrace Certificate', text:'I committed to reducing my carbon footprint with CarbonTrace!' })
    } else {
      navigator.clipboard.writeText('I committed to reducing my carbon footprint with CarbonTrace! 🌿').then(() => showToast('📋 Copied to clipboard!'))
    }
  })


  // Initial calculation
  update()

  // Hide loader and show app as soon as the first render is ready
  clearInterval(interval)
  requestAnimationFrame(() => {
    const loader = $('loader')
    const app = $('app')
    if (loader) loader.classList.add('gone')
    if (app) app.classList.add('ready')
    setTimeout(() => {
      if (loader) loader.style.display = 'none'
    }, 250)
  })
}

init()