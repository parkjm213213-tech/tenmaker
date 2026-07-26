import { sounds } from './sound.js';
import { 
  loginWithGoogle, 
  loginAnonymously, 
  logoutUser, 
  subscribeAuthState, 
  saveUserToFirestore, 
  fetchFirestoreRankings,
  isFirebaseConfigured
} from './firebase.js';

// State Management
export const gameState = {
  player: {
    uid: null,
    name: '용사님',
    gold: 100,
    clears: 0,
    bossClears: 0,
    bestBossTime: null,
    isAnonymous: true
  },
  rankings: {
    gold: [],
    clears: [],
    bossTime: []
  },
  activeGameTimer: null,
  timeLeft: 25,
  currentGame: null,
  
  // Game 1 State
  cardState: {
    cards: [],
    flipped: [],
    matchedCount: 0
  },
  
  // Game 2 State
  bubbleState: {
    bubbles: [],
    selected: [],
    score: 0,
    spawnInterval: null
  },
  
  // Game 3 State
  shooterState: {
    currentAnswer: 0,
    score: 0,
    combo: 0
  },
  
  // Boss State
  bossState: {
    hp: 10,
    maxHp: 10,
    currentQuestion: 0,
    totalQuestions: 10,
    answer: 0,
    startTime: 0
  }
};

// Initial NPC Ranking Data
const DEFAULT_RANKINGS = [
  { name: '수학왕 알베르트', gold: 1250, clears: 45, bestBossTime: 8.4 },
  { name: '보수마스터 가우스', gold: 980, clears: 38, bestBossTime: 10.2 },
  { name: '10의 연금술사', gold: 850, clears: 32, bestBossTime: 11.5 },
  { name: '피타고라스', gold: 720, clears: 27, bestBossTime: 13.1 },
  { name: '스피드 파스칼', gold: 600, clears: 22, bestBossTime: 14.8 },
  { name: '암산의 신 오일러', gold: 510, clears: 19, bestBossTime: 16.2 },
  { name: '계산기 데카르트', gold: 430, clears: 15, bestBossTime: 18.0 },
  { name: '숫자술사 뉴턴', gold: 350, clears: 12, bestBossTime: 20.5 },
  { name: '초보 용사', gold: 200, clears: 7, bestBossTime: 24.1 },
  { name: '연습생 라이프니츠', gold: 120, clears: 4, bestBossTime: 27.6 }
];

export function initGameApp() {
  loadPlayerData();
  loadRankings();
  updateUIStats();
  setupEventListeners();
  setupAuthListener();
}

function loadPlayerData() {
  const saved = localStorage.getItem('make10_player');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      gameState.player = { ...gameState.player, ...parsed };
    } catch (e) {
      console.error(e);
    }
  }
}

function savePlayerData() {
  localStorage.setItem('make10_player', JSON.stringify(gameState.player));
  updateUIStats();
  updateHallOfFame();
  if (isFirebaseConfigured && gameState.player.uid) {
    saveUserToFirestore(gameState.player);
  }
}

function loadRankings() {
  const saved = localStorage.getItem('make10_rankings');
  if (saved) {
    try {
      gameState.rankings = JSON.parse(saved);
      if (!gameState.rankings.bossTime) gameState.rankings.bossTime = [...DEFAULT_RANKINGS];
    } catch (e) {
      gameState.rankings = { gold: [...DEFAULT_RANKINGS], clears: [...DEFAULT_RANKINGS], bossTime: [...DEFAULT_RANKINGS] };
    }
  } else {
    gameState.rankings = {
      gold: [...DEFAULT_RANKINGS],
      clears: [...DEFAULT_RANKINGS],
      bossTime: [...DEFAULT_RANKINGS]
    };
  }
}

function saveRankings() {
  localStorage.setItem('make10_rankings', JSON.stringify(gameState.rankings));
}

async function updateHallOfFame() {
  if (isFirebaseConfigured) {
    const remoteGold = await fetchFirestoreRankings('gold');
    const remoteClears = await fetchFirestoreRankings('clears');
    const remoteBoss = await fetchFirestoreRankings('bossTime');
    
    if (remoteGold) gameState.rankings.gold = remoteGold;
    if (remoteClears) gameState.rankings.clears = remoteClears;
    if (remoteBoss) gameState.rankings.bossTime = remoteBoss;
  } else {
    const updateList = (list) => {
      let item = list.find(r => r.name === gameState.player.name);
      if (item) {
        item.gold = Math.max(item.gold, gameState.player.gold);
        item.clears = Math.max(item.clears, gameState.player.clears);
        if (gameState.player.bestBossTime !== null) {
          item.bestBossTime = item.bestBossTime ? Math.min(item.bestBossTime, gameState.player.bestBossTime) : gameState.player.bestBossTime;
        }
      } else {
        list.push({ ...gameState.player });
      }
    };

    updateList(gameState.rankings.gold);
    updateList(gameState.rankings.clears);
    updateList(gameState.rankings.bossTime);

    gameState.rankings.gold.sort((a, b) => b.gold - a.gold);
    gameState.rankings.gold = gameState.rankings.gold.slice(0, 10);

    gameState.rankings.clears.sort((a, b) => b.clears - a.clears);
    gameState.rankings.clears = gameState.rankings.clears.slice(0, 10);

    gameState.rankings.bossTime.sort((a, b) => (a.bestBossTime || 9999) - (b.bestBossTime || 9999));
    gameState.rankings.bossTime = gameState.rankings.bossTime.slice(0, 10);

    saveRankings();
  }
}

function updateUIStats() {
  document.getElementById('player-name').innerText = gameState.player.name;
  document.getElementById('player-gold').innerText = gameState.player.gold;
  document.getElementById('player-clears').innerText = gameState.player.clears;

  const bossBtn = document.getElementById('btn-start-boss');
  if (bossBtn) {
    if (gameState.player.gold < 100) {
      bossBtn.disabled = true;
      bossBtn.innerHTML = `🔒 100 골드 필요`;
    } else {
      bossBtn.disabled = false;
      bossBtn.innerHTML = `⚔️ 보스전 도전 (100 Gold)`;
    }
  }

  // Update Auth Badges
  const authStatus = document.getElementById('auth-status');
  if (authStatus) {
    if (gameState.player.uid) {
      const typeText = gameState.player.isAnonymous ? '익명' : 'Google';
      authStatus.innerHTML = `<span class="user-badge">${typeText} 로그인됨</span> <button id="btn-logout" class="btn-sm">로그아웃</button>`;
      document.getElementById('btn-logout')?.addEventListener('click', async () => {
        await logoutUser();
        gameState.player.uid = null;
        gameState.player.name = '용사님';
        savePlayerData();
      });
    } else {
      authStatus.innerHTML = `
        <button id="btn-login-google" class="btn-sm google">Google 로그인</button>
        <button id="btn-login-anon" class="btn-sm anon">익명 로그인</button>
      `;
      document.getElementById('btn-login-google')?.addEventListener('click', handleGoogleLogin);
      document.getElementById('btn-login-anon')?.addEventListener('click', handleAnonLogin);
    }
  }
}

function setupAuthListener() {
  subscribeAuthState((user) => {
    if (user) {
      gameState.player.uid = user.uid;
      gameState.player.name = user.displayName || gameState.player.name || '구글 용사';
      gameState.player.isAnonymous = user.isAnonymous;
      savePlayerData();
    }
  });
}

async function handleGoogleLogin() {
  try {
    const user = await loginWithGoogle();
    gameState.player.uid = user.uid;
    gameState.player.name = user.displayName || '구글 용사';
    gameState.player.isAnonymous = false;
    savePlayerData();
    alert(`환영합니다, ${gameState.player.name}님!`);
  } catch (e) {
    alert(e.message || 'Google 로그인에 실패했습니다.');
  }
}

async function handleAnonLogin() {
  try {
    const user = await loginAnonymously();
    gameState.player.uid = user.uid;
    gameState.player.name = '익명 용사';
    gameState.player.isAnonymous = true;
    savePlayerData();
    alert('익명 용사로 로그인되었습니다!');
  } catch (e) {
    alert(e.message || '익명 로그인에 실패했습니다.');
  }
}

function setupEventListeners() {
  document.getElementById('player-name').addEventListener('click', () => {
    const newName = prompt('사용할 닉네임을 입력하세요 (최대 8자):', gameState.player.name);
    if (newName && newName.trim().length > 0) {
      gameState.player.name = newName.trim().substring(0, 8);
      savePlayerData();
    }
  });

  document.getElementById('card-game1').addEventListener('click', () => startMiniGame(1));
  document.getElementById('card-game2').addEventListener('click', () => startMiniGame(2));
  document.getElementById('card-game3').addEventListener('click', () => startMiniGame(3));
  document.getElementById('btn-start-boss').addEventListener('click', startBossGame);

  document.querySelectorAll('.btn-back').forEach(btn => {
    btn.addEventListener('click', exitCurrentGame);
  });

  document.getElementById('btn-open-hof').addEventListener('click', openHOF);
  document.getElementById('btn-close-hof').addEventListener('click', closeHOF);
  
  document.getElementById('tab-gold').addEventListener('click', () => renderHOF('gold'));
  document.getElementById('tab-clears').addEventListener('click', () => renderHOF('clears'));
  document.getElementById('tab-boss-time').addEventListener('click', () => renderHOF('bossTime'));

  document.getElementById('btn-close-result').addEventListener('click', () => {
    document.getElementById('result-modal').classList.remove('active');
    switchScreen('screen-dashboard');
  });
}

function switchScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');
}

function startTimer(duration, onTick, onComplete) {
  clearInterval(gameState.activeGameTimer);
  gameState.timeLeft = duration;
  onTick(gameState.timeLeft);

  gameState.activeGameTimer = setInterval(() => {
    gameState.timeLeft--;
    onTick(gameState.timeLeft);
    if (gameState.timeLeft <= 0) {
      clearInterval(gameState.activeGameTimer);
      onComplete();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(gameState.activeGameTimer);
}

function exitCurrentGame() {
  stopTimer();
  if (gameState.bubbleState.spawnInterval) {
    clearInterval(gameState.bubbleState.spawnInterval);
  }
  switchScreen('screen-dashboard');
}

function showResult(title, rewardText, isSuccess = true) {
  stopTimer();
  if (gameState.bubbleState.spawnInterval) {
    clearInterval(gameState.bubbleState.spawnInterval);
  }

  const modal = document.getElementById('result-modal');
  document.getElementById('result-icon').innerText = isSuccess ? '🎉' : '⏱️';
  document.getElementById('result-title').innerText = title;
  document.getElementById('result-reward').innerText = rewardText;
  modal.classList.add('active');

  if (isSuccess) {
    sounds.playVictory();
  } else {
    sounds.playWrong();
  }
}

// MiniGames
function startMiniGame1() {
  switchScreen('screen-game1');
  gameState.cardState = { flipped: [], matchedCount: 0 };
  const container = document.getElementById('card-grid');
  container.innerHTML = '';

  const pairs = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.floor(Math.random() * 9) + 1;
    const b = 10 - a;
    pairs.push(a, b);
  }
  pairs.sort(() => Math.random() - 0.5);

  pairs.forEach((num, idx) => {
    const card = document.createElement('div');
    card.className = 'flip-card';
    card.dataset.index = idx;
    card.dataset.val = num;

    card.innerHTML = `
      <div class="flip-card-inner">
        <div class="flip-card-front"></div>
        <div class="flip-card-back">${num}</div>
      </div>
    `;

    card.addEventListener('click', () => onCardClick(card));
    container.appendChild(card);
  });

  startTimer(25, 
    (t) => { document.getElementById('timer-game1').innerText = `${t}초`; },
    () => {
      const earned = gameState.cardState.matchedCount * 10;
      gameState.player.gold += earned;
      if (gameState.cardState.matchedCount >= 3) gameState.player.clears += 1;
      savePlayerData();
      showResult('타임 오버!', `${gameState.cardState.matchedCount}쌍 맞춤! +${earned} Gold 획득!`);
    }
  );
}

function onCardClick(card) {
  if (card.classList.contains('flipped') || card.classList.contains('matched')) return;
  if (gameState.cardState.flipped.length >= 2) return;

  sounds.playFlip();
  card.classList.add('flipped');
  gameState.cardState.flipped.push(card);

  if (gameState.cardState.flipped.length === 2) {
    const [c1, c2] = gameState.cardState.flipped;
    const v1 = parseInt(c1.dataset.val, 10);
    const v2 = parseInt(c2.dataset.val, 10);

    if (v1 + v2 === 10) {
      sounds.playCorrect();
      setTimeout(() => {
        c1.classList.add('matched');
        c2.classList.add('matched');
        gameState.cardState.flipped = [];
        gameState.cardState.matchedCount++;
        if (gameState.cardState.matchedCount % 6 === 0) startMiniGame1();
      }, 400);
    } else {
      sounds.playWrong();
      setTimeout(() => {
        c1.classList.remove('flipped');
        c2.classList.remove('flipped');
        gameState.cardState.flipped = [];
      }, 700);
    }
  }
}

function startMiniGame2() {
  switchScreen('screen-game2');
  gameState.bubbleState = { selected: [], score: 0 };
  const container = document.getElementById('bubble-container');
  container.innerHTML = '';

  const spawnBubble = () => {
    if (container.children.length >= 10) return;
    const b = document.createElement('div');
    b.className = 'bubble';
    const val = Math.floor(Math.random() * 9) + 1;
    b.dataset.val = val;
    b.innerText = val;

    const posX = Math.random() * (container.clientWidth - 70);
    const duration = 4 + Math.random() * 3;
    b.style.left = `${posX}px`;
    b.style.animation = `floatUp ${duration}s linear forwards`;

    b.addEventListener('click', (e) => {
      e.stopPropagation();
      onBubbleClick(b);
    });

    b.addEventListener('animationend', () => {
      if (container.contains(b)) container.removeChild(b);
    });

    container.appendChild(b);
  };

  for (let i = 0; i < 5; i++) spawnBubble();
  gameState.bubbleState.spawnInterval = setInterval(spawnBubble, 1000);

  startTimer(25,
    (t) => { document.getElementById('timer-game2').innerText = `${t}초`; },
    () => {
      clearInterval(gameState.bubbleState.spawnInterval);
      const earned = gameState.bubbleState.score * 15;
      gameState.player.gold += earned;
      if (gameState.bubbleState.score >= 3) gameState.player.clears += 1;
      savePlayerData();
      showResult('시간 종료!', `버블 ${gameState.bubbleState.score}쌍 팝! +${earned} Gold 획득!`);
    }
  );
}

function onBubbleClick(bubble) {
  sounds.playPop();
  if (bubble.classList.contains('selected')) {
    bubble.classList.remove('selected');
    gameState.bubbleState.selected = [];
    return;
  }

  bubble.classList.add('selected');
  gameState.bubbleState.selected.push(bubble);

  if (gameState.bubbleState.selected.length === 2) {
    const [b1, b2] = gameState.bubbleState.selected;
    const v1 = parseInt(b1.dataset.val, 10);
    const v2 = parseInt(b2.dataset.val, 10);

    if (v1 + v2 === 10) {
      sounds.playCorrect();
      b1.remove();
      b2.remove();
      gameState.bubbleState.selected = [];
      gameState.bubbleState.score++;
    } else {
      sounds.playWrong();
      setTimeout(() => {
        b1.classList.remove('selected');
        b2.classList.remove('selected');
        gameState.bubbleState.selected = [];
      }, 300);
    }
  }
}

function startMiniGame3() {
  switchScreen('screen-game3');
  gameState.shooterState = { score: 0, combo: 0 };
  nextShooterQuestion();

  startTimer(25,
    (t) => { document.getElementById('timer-game3').innerText = `${t}초`; },
    () => {
      const earned = gameState.shooterState.score * 12;
      gameState.player.gold += earned;
      if (gameState.shooterState.score >= 5) gameState.player.clears += 1;
      savePlayerData();
      showResult('게임 완료!', `${gameState.shooterState.score}문제 정답! +${earned} Gold 획득!`);
    }
  );
}

function nextShooterQuestion() {
  const num = Math.floor(Math.random() * 9) + 1;
  const targetAns = 10 - num;
  gameState.shooterState.currentAnswer = targetAns;

  const isLeft = Math.random() > 0.5;
  const eqEl = document.getElementById('shooter-equation');
  eqEl.innerHTML = isLeft ? `${num} + <span class="blank-slot">?</span> = 10` : `<span class="blank-slot">?</span> + ${num} = 10`;

  const choices = new Set([targetAns]);
  while (choices.size < 4) choices.add(Math.floor(Math.random() * 10) + 1);
  const arr = Array.from(choices).sort(() => Math.random() - 0.5);

  const optContainer = document.getElementById('shooter-options');
  optContainer.innerHTML = '';

  arr.forEach(val => {
    const btn = document.createElement('button');
    btn.className = 'btn-option';
    btn.innerText = val;
    btn.addEventListener('click', () => {
      if (val === gameState.shooterState.currentAnswer) {
        sounds.playCorrect();
        gameState.shooterState.score++;
        gameState.shooterState.combo++;
        nextShooterQuestion();
      } else {
        sounds.playWrong();
        gameState.shooterState.combo = 0;
        btn.style.borderColor = '#ff7675';
      }
    });
    optContainer.appendChild(btn);
  });
}

function startMiniGame(type) {
  gameState.currentGame = type;
  if (type === 1) startMiniGame1();
  else if (type === 2) startMiniGame2();
  else if (type === 3) startMiniGame3();
}

function startBossGame() {
  if (gameState.player.gold < 100) return;

  gameState.player.gold -= 100;
  savePlayerData();

  switchScreen('screen-boss');
  gameState.bossState = {
    hp: 10,
    maxHp: 10,
    currentQuestion: 0,
    totalQuestions: 10,
    startTime: Date.now()
  };

  updateBossHpUI();
  nextBossQuestion();

  startTimer(30,
    (t) => { document.getElementById('timer-boss').innerText = `${t}초`; },
    () => {
      showResult('보스전 실패!', '제한시간 동안 보스를 퇴치하지 못했습니다!', false);
    }
  );
}

function updateBossHpUI() {
  const hpFill = document.getElementById('boss-hp-fill');
  const hpText = document.getElementById('boss-hp-text');
  const pct = (gameState.bossState.hp / gameState.bossState.maxHp) * 100;
  hpFill.style.width = `${pct}%`;
  hpText.innerText = `HP: ${gameState.bossState.hp} / ${gameState.bossState.maxHp}`;
}

function nextBossQuestion() {
  if (gameState.bossState.hp <= 0) {
    stopTimer();
    const elapsedTime = parseFloat(((Date.now() - gameState.bossState.startTime) / 1000).toFixed(1));
    let isNewRecord = false;
    if (gameState.player.bestBossTime === null || elapsedTime < gameState.player.bestBossTime) {
      gameState.player.bestBossTime = elapsedTime;
      isNewRecord = true;
    }

    gameState.player.gold += 300;
    gameState.player.clears += 1;
    gameState.player.bossClears += 1;
    savePlayerData();

    const recordMsg = isNewRecord ? ` [👑 최고 기록 달성: ${elapsedTime}초!]` : ` (클리어 타임: ${elapsedTime}초)`;
    showResult('보스 퇴치 성공! 🏆', `보스를 물리쳤습니다! +300 Gold 획득!${recordMsg}`);
    return;
  }

  const num = Math.floor(Math.random() * 9) + 1;
  const targetAns = 10 - num;
  gameState.bossState.answer = targetAns;

  const isLeft = Math.random() > 0.5;
  const eqEl = document.getElementById('boss-equation');
  eqEl.innerHTML = isLeft ? `${num} + <span class="blank-slot">?</span> = 10` : `<span class="blank-slot">?</span> + ${num} = 10`;

  const choices = new Set([targetAns]);
  while (choices.size < 4) choices.add(Math.floor(Math.random() * 10) + 1);
  const arr = Array.from(choices).sort(() => Math.random() - 0.5);

  const optContainer = document.getElementById('boss-options');
  optContainer.innerHTML = '';

  arr.forEach(val => {
    const btn = document.createElement('button');
    btn.className = 'btn-option';
    btn.innerText = val;
    btn.addEventListener('click', () => {
      if (val === gameState.bossState.answer) {
        sounds.playBossHit();
        gameState.bossState.hp--;
        
        const bossMonster = document.getElementById('boss-monster');
        bossMonster.classList.add('hit');
        setTimeout(() => bossMonster.classList.remove('hit'), 300);

        updateBossHpUI();
        nextBossQuestion();
      } else {
        sounds.playWrong();
        btn.style.borderColor = '#ff7675';
      }
    });
    optContainer.appendChild(btn);
  });
}

async function openHOF() {
  await updateHallOfFame();
  renderHOF('gold');
  document.getElementById('hof-modal').classList.add('active');
}

function closeHOF() {
  document.getElementById('hof-modal').classList.remove('active');
}

function renderHOF(type) {
  const tabGold = document.getElementById('tab-gold');
  const tabClears = document.getElementById('tab-clears');
  const tabBossTime = document.getElementById('tab-boss-time');
  const listEl = document.getElementById('hof-list');
  listEl.innerHTML = '';

  tabGold.classList.remove('active');
  tabClears.classList.remove('active');
  tabBossTime.classList.remove('active');

  if (type === 'gold') tabGold.classList.add('active');
  else if (type === 'clears') tabClears.classList.add('active');
  else if (type === 'bossTime') tabBossTime.classList.add('active');

  const items = gameState.rankings[type] || [];
  items.forEach((item, index) => {
    const rankItem = document.createElement('div');
    let topClass = '';
    if (index === 0) topClass = 'top1';
    else if (index === 1) topClass = 'top2';
    else if (index === 2) topClass = 'top3';

    rankItem.className = `ranking-item ${topClass}`;
    
    let medal = `${index + 1}위`;
    if (index === 0) medal = '🥇 1위';
    if (index === 1) medal = '🥈 2위';
    if (index === 2) medal = '🥉 3위';

    let valDisplay = '';
    if (type === 'gold') valDisplay = `${item.gold} Gold`;
    else if (type === 'clears') valDisplay = `${item.clears}회 클리어`;
    else if (type === 'bossTime') valDisplay = item.bestBossTime ? `⚡ ${item.bestBossTime}초` : '기록 없음';

    rankItem.innerHTML = `
      <div class="rank-num">${medal}</div>
      <div class="rank-name">${item.name}</div>
      <div class="rank-val">${valDisplay}</div>
    `;

    listEl.appendChild(rankItem);
  });
}
