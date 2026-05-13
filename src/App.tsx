import React, { useEffect, useState, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'

// --- КОНФІГУРАЦІЯ SUPABASE ---
const SUPABASE_URL = 'https://oqyhzaeanddhiwaaidmm.supabase.co'
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9xeWh6YWVhbmRkaGl3YWFpZG1tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg0ODc0OTQsImV4cCI6MjA5NDA2MzQ5NH0.a_aY-mn5fihy98QzikRVrF_K7dawNdVYqShm94W4koA'
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

const ALL_RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A', 'JK'];

// --- СТИЛІ ---
const styleTag = `
  body { 
    touch-action: manipulation; user-select: none; -webkit-tap-highlight-color: transparent; 
    margin: 0; background: #121212; color: #f0f0f0; font-family: system-ui, sans-serif; 
  }
  .card-container { display: flex; justify-content: center; flex-wrap: wrap; gap: 6px; padding: 10px; margin-top: 15px; }
  .trick-winner { 
    box-shadow: 0 0 20px #00ff00, inset 0 0 10px #00ff00 !important; 
    border: 2px solid #00ff00 !important; 
    transform: scale(1.1); 
    z-index: 20;
  }
  .reaction-bubble {
    position: absolute;
    top: -35px;
    left: 50%;
    transform: translateX(-50%);
    background: #fff;
    color: #000;
    padding: 4px 10px;
    border-radius: 12px;
    font-weight: bold;
    font-size: 20px;
    white-space: nowrap;
    box-shadow: 0 4px 6px rgba(0,0,0,0.3);
    z-index: 100;
    animation: popIn 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    pointer-events: none;
  }
  .reaction-bubble::after {
    content: '';
    position: absolute;
    bottom: -5px;
    left: 50%;
    transform: translateX(-50%);
    border-width: 5px 5px 0;
    border-style: solid;
    border-color: #fff transparent transparent transparent;
  }
  @keyframes popIn {
    0% { transform: translateX(-50%) scale(0.5); opacity: 0; }
    100% { transform: translateX(-50%) scale(1); opacity: 1; }
  }
  @keyframes pulsePink {
    0% { box-shadow: 0 0 0 0 rgba(214, 51, 132, 0.8); border-color: #d63384; }
    70% { box-shadow: 0 0 40px 20px rgba(214, 51, 132, 0); border-color: #d63384; }
    100% { box-shadow: 0 0 0 0 rgba(214, 51, 132, 0); border-color: #333; }
  }
  .table-active {
    animation: pulsePink 1.5s infinite;
    border-color: #d63384 !important;
  }
  .bid-global-status {
    padding: 8px 16px; border-radius: 8px; font-weight: bold; margin-bottom: 15px; display: inline-block; font-size: 14px;
  }
  .explosion-container {
    position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
    pointer-events: none; z-index: 9999;
  }
  .particle {
    position: absolute;
    font-size: 50px;
    animation: explodeOut 1.2s cubic-bezier(0.1, 0.8, 0.3, 1) forwards;
  }
  @keyframes explodeOut {
    0% { transform: scale(0.5) translate(0, 0); opacity: 1; }
    80% { opacity: 1; }
    100% { transform: scale(1.5) translate(var(--tx), var(--ty)); opacity: 0; }
  }
`;

// --- ЛОГІКА ТА ПРАВИЛА ---
const sortHand = (hand: any[]) => {
  const suitOrder: Record<string, number> = { '♥': 1, '♦': 2, '♣': 3, '♠': 4, '🃏': 5 };
  return [...hand].sort((a, b) => {
    if (suitOrder[a.suit] !== suitOrder[b.suit]) return suitOrder[a.suit] - suitOrder[b.suit];
    return ALL_RANKS.indexOf(a.rank) - ALL_RANKS.indexOf(b.rank);
  });
};

const getRoundData = (roundNum: number, numPlayers: number) => {
  const deckSize = numPlayers > 4 ? 53 : 37;
  const MAX_NORMAL = Math.floor(deckSize / numPlayers);
  
  if (roundNum <= MAX_NORMAL) return { label: roundNum.toString(), cards: roundNum, isNoBid: false, isNoTrump: false, isDark: false };
  
  const specialIdx = roundNum - MAX_NORMAL - 1; 
  const typeIdx = Math.floor(specialIdx / numPlayers);
  const subIdx = (specialIdx % numPlayers) + 1; 
  
  if (typeIdx === 0) return { label: `Т${subIdx}`, cards: MAX_NORMAL, isNoBid: false, isNoTrump: false, isDark: true };
  if (typeIdx === 1) return { label: `Б${subIdx}`, cards: MAX_NORMAL, isNoBid: false, isNoTrump: true, isDark: false };
  if (typeIdx === 2) return { label: `М${subIdx}`, cards: MAX_NORMAL, isNoBid: true, isNoTrump: false, isDark: false };
  if (typeIdx === 3) return { label: `З${subIdx}`, cards: MAX_NORMAL, isNoBid: true, isNoTrump: false, isDark: false };
  
  return { label: 'END', cards: 0, isNoBid: true, isNoTrump: true, isDark: false };
};

const createDeck = (playerCount: number) => {
  const suits = ['♥', '♦', '♣', '♠'];
  const ranks = playerCount > 4 ? ['2','3','4','5','6','7','8','9','10','J','Q','K','A'] : ['6','7','8','9','10','J','Q','K','A'];
  let deck: any[] = [];
  suits.forEach(s => ranks.forEach(r => deck.push({ suit: s, rank: r, isJoker: false })));
  deck.push({ suit: '🃏', rank: 'JK', isJoker: true });
  return deck.sort(() => Math.random() - 0.5);
}

const findTrickWinner = (table: any[], trumpSuit: string | null, leadSuit: string) => {
  let winnerId = table[0].playerId; let bestCard = table[0];
  table.forEach((pc: any) => {
    if (pc.playerId === bestCard.playerId) return;

    if (pc.action === 'HIGHEST' || pc.action === 'DEMAND_HIGHEST') { winnerId = pc.playerId; bestCard = pc; return; }
    if (bestCard.action === 'HIGHEST' || bestCard.action === 'DEMAND_HIGHEST') return;
    
    const pcSuit = pc.isJoker ? pc.declaredSuit : pc.suit;
    const bcSuit = bestCard.isJoker ? bestCard.declaredSuit : bestCard.suit;
    
    const isTrump = pcSuit === trumpSuit; const bestIsTrump = bcSuit === trumpSuit;
    
    const val = pc.action === 'LOWEST' ? -1 : ALL_RANKS.indexOf(pc.rank); 
    const bestVal = bestCard.action === 'LOWEST' ? -1 : ALL_RANKS.indexOf(bestCard.rank);
    
    if (isTrump && !bestIsTrump) { winnerId = pc.playerId; bestCard = pc; }
    else if (isTrump === bestIsTrump && pcSuit === bcSuit && val > bestVal) { winnerId = pc.playerId; bestCard = pc; }
    else if (!isTrump && !bestIsTrump && pcSuit === leadSuit && val > bestVal) { winnerId = pc.playerId; bestCard = pc; }
  });
  return { winnerId, bestCard };
}

// --- ГОЛОВНИЙ КОМПОНЕНТ ---
export default function App() {
  const [gameId, setGameId] = useState<string | null>(null)
  const [gameState, setGameState] = useState<any>(null)
  const [playerName, setPlayerName] = useState('')
  const [roomInput, setRoomInput] = useState('')
  const [myId, setMyId] = useState<string>('')
  
  const [jokerAction, setJokerAction] = useState<any>(null)
  const [selectedCardIdx, setSelectedCardIdx] = useState<number | null>(null)
  const [viewLastTrick, setViewLastTrick] = useState(false)
  const [showTurnExplosion, setShowTurnExplosion] = useState(false)
  
  const [reactions, setReactions] = useState<Record<string, string>>({})
  
  const prevTurnRef = useRef<number | null>(null)
  const prevTableLenRef = useRef<number>(0)
  const channelRef = useRef<any>(null)
  const reactionTimeouts = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  // --- ЗВУКИ ТА АНІМАЦІЇ ---
  const playSound = (type: 'move' | 'yourTurn') => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);

      if (type === 'move') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(440, ctx.currentTime);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        osc.start(); osc.stop(ctx.currentTime + 0.1);
      } else {
        osc.type = 'triangle'; osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start(); osc.stop(ctx.currentTime + 0.3);
      }
    } catch (e) { console.error("Audio API error", e); }
  }

  // --- ІНІЦІАЛІЗАЦІЯ ТА РЕАКЦІЇ ---
  useEffect(() => {
    const saved = localStorage.getItem('mapy_session');
    if (saved) {
      const { gId, uId, pName } = JSON.parse(saved);
      setGameId(gId); setMyId(uId); setPlayerName(pName);
    } else {
      setMyId(Math.random().toString(36).substring(7));
    }
    const sheet = document.createElement("style");
    sheet.innerText = styleTag;
    document.head.appendChild(sheet);
  }, []);

  const saveSession = (gId: string, uId: string, pName: string) => {
    localStorage.setItem('mapy_session', JSON.stringify({ gId, uId, pName }));
  };

  const clearSession = () => {
    localStorage.removeItem('mapy_session');
    window.location.reload();
  };

  const showReaction = (playerId: string, text: string) => {
    setReactions(prev => ({ ...prev, [playerId]: text }));
    if (reactionTimeouts.current[playerId]) {
      clearTimeout(reactionTimeouts.current[playerId]);
    }
    reactionTimeouts.current[playerId] = setTimeout(() => {
      setReactions(prev => {
        const next = { ...prev };
        delete next[playerId];
        return next;
      });
    }, 2500);
  };

  const sendReaction = async (text: string) => {
    if (!channelRef.current || !myId) return;
    showReaction(myId, text); 
    await channelRef.current.send({
      type: 'broadcast',
      event: 'reaction',
      payload: { playerId: myId, text },
    });
  };

  useEffect(() => {
    if (!gameId) return;
    const channel = supabase.channel(`game-${gameId}`);
    channelRef.current = channel;

    channel
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${gameId}` }, 
        (payload) => setGameState(payload.new.game_state)
      )
      .on('broadcast', { event: 'reaction' }, ({ payload }) => {
        showReaction(payload.playerId, payload.text);
      })
      .subscribe();

    const load = async () => {
      const { data } = await supabase.from('games').select('game_state').eq('id', gameId).single();
      if (data) setGameState(data.game_state);
    }
    load();
    
    return () => { 
      supabase.removeChannel(channel); 
      channelRef.current = null; 
    }
  }, [gameId]);

  useEffect(() => {
    if (!gameState || !['PLAYING', 'RESOLVING_TRICK'].includes(gameState.status)) return;
    const currentTurnIdx = gameState.playTurnIndex;
    const currentTableLen = gameState.table.length;

    if (currentTableLen > prevTableLenRef.current) playSound('move');
    if (currentTurnIdx !== prevTurnRef.current && gameState.players[currentTurnIdx]?.id === myId && gameState.status === 'PLAYING') {
      playSound('yourTurn');
      setShowTurnExplosion(true);
      setTimeout(() => setShowTurnExplosion(false), 1500);
    }

    prevTurnRef.current = currentTurnIdx;
    prevTableLenRef.current = currentTableLen;
  }, [gameState, myId]);

  // --- ГРАВЕЦЬ ТА ВАЛІДАЦІЯ ---
  const myData = gameState?.players?.find((p: any) => p.id === myId)
  
  const isMyTurn = gameState?.status === 'BIDDING' 
    ? gameState.players[gameState.bidTurnIndex]?.id === myId 
    : (gameState?.status === 'PLAYING' && gameState?.players[gameState.playTurnIndex]?.id === myId);

  const validatePlay = (card: any) => {
    if (card.isJoker) return true;
    if (gameState.table.length === 0) return true;
    const leadCard = gameState.table[0];
    const leadSuit = gameState.leadSuit;
    const trumpSuit = gameState.round.type === 'NoTrump' ? null : gameState.round.trumpCard?.suit;
    const hasLeadSuit = myData.hand.some((c: any) => c.suit === leadSuit && !c.isJoker);

    if (leadCard.isJoker && leadCard.action === 'DEMAND_HIGHEST') {
      if (hasLeadSuit) {
        const mySuitCards = myData.hand.filter((c: any) => c.suit === leadSuit && !c.isJoker);
        const maxRankVal = Math.max(...mySuitCards.map((c: any) => ALL_RANKS.indexOf(c.rank)));
        if (card.suit !== leadSuit) { alert(`Джокер вимагає масть: ${leadSuit}`); return false; }
        if (ALL_RANKS.indexOf(card.rank) !== maxRankVal) { alert(`Ви повинні покласти НАЙВИЩУ карту масті ${leadSuit}!`); return false; }
      }
      return true;
    }
    if (hasLeadSuit) {
      if (card.suit !== leadSuit) { alert(`Потрібно ходити в масть! (${leadSuit})`); return false; }
      return true;
    }
    if (trumpSuit) {
      const hasTrump = myData.hand.some((c: any) => c.suit === trumpSuit && !c.isJoker);
      if (hasTrump && card.suit !== trumpSuit) { alert(`Потрібно бити козирем! (${trumpSuit})`); return false; }
    }
    return true;
  }

  // --- ЕКШЕНИ ГРИ ---
  const createNewGame = async () => {
    if (!playerName) return alert("Введіть ім'я");
    const uId = myId || Math.random().toString(36).substring(7);
    const initialState = {
      status: 'LOBBY',
      players: [{ id: uId, name: playerName, score: 0, hand: [], bid: null, tricks: 0 }],
      round: { current: 1, trumpCard: null, type: 'Standard', label: '1' },
      history: [], drawHistory: [], table: [], lastTrick: null, lastTrickInfo: null, trickWinnerId: null,
      bidTurnIndex: 0, playTurnIndex: 0, dealerIndex: 0
    };
    const { data } = await supabase.from('games').insert([{ game_state: initialState }]).select();
    if (data) {
      setGameId(data[0].id); setGameState(initialState); setMyId(uId);
      saveSession(data[0].id, uId, playerName);
    }
  };

  const joinExistingGame = async () => {
    const idToJoin = roomInput || gameId;
    if (!idToJoin || !playerName) return alert("Заповніть поля");
    const { data } = await supabase.from('games').select('game_state').eq('id', idToJoin).single();
    if (data) {
      const newState = { ...data.game_state };
      if (!newState.players.find((p: any) => p.id === myId)) {
        newState.players.push({ id: myId, name: playerName, score: 0, hand: [], bid: null, tricks: 0 });
        await supabase.from('games').update({ game_state: newState }).eq('id', idToJoin);
      }
      setGameId(idToJoin); setGameState(newState);
      saveSession(idToJoin, myId, playerName);
    }
  };

  const startDealerSearch = async () => {
    const deck = createDeck(gameState.players.length);
    let idx = -1; let localDrawHistory: any[] = [];
    const searchProcess = setInterval(async () => {
      idx = (idx + 1) % gameState.players.length;
      const card = deck.pop();
      localDrawHistory.push({ pName: gameState.players[idx].name, card });
      if (card.isJoker) {
        clearInterval(searchProcess);
        const winner = gameState.players[idx];
        const others = gameState.players.filter((_: any, i: number) => i !== idx).sort(() => Math.random() - 0.5);
        const newState = { ...gameState, status: 'DEALER_FOUND', players: [winner, ...others], dealerIndex: 0, drawHistory: localDrawHistory };
        await supabase.from('games').update({ game_state: newState }).eq('id', gameId);
      } else {
        await supabase.from('games').update({ game_state: { ...gameState, status: 'DEALER_SEARCH', drawHistory: [...localDrawHistory] } }).eq('id', gameId);
      }
    }, 700);
  }

  const startNewRound = async (isNextRound = false) => {
    const numPlayers = gameState.players.length;
    const nextNum = isNextRound ? gameState.round.current + 1 : gameState.round.current;
    const roundData = getRoundData(nextNum, numPlayers);
    
    if (roundData.label === 'END') {
      await supabase.from('games').update({ game_state: { ...gameState, status: 'END' } }).eq('id', gameId);
      return;
    }

    const deck = createDeck(numPlayers);
    const newState = { 
      ...gameState, status: roundData.isNoBid ? 'PLAYING' : 'BIDDING', 
      bidTurnIndex: (gameState.dealerIndex + 1) % numPlayers, playTurnIndex: (gameState.dealerIndex + 1) % numPlayers,
      table: [], lastTrick: null, lastTrickInfo: null, trickWinnerId: null,
      round: { ...gameState.round, current: nextNum, label: roundData.label, isDark: roundData.isDark, cards: roundData.cards } 
    }
    
    newState.players.forEach((p: any) => {
      p.hand = sortHand(deck.splice(0, roundData.cards)); p.bid = roundData.isNoBid ? 0 : null; p.tricks = 0;
    });
    
    const trump = deck.pop(); newState.round.trumpCard = trump;
    newState.round.type = (trump.isJoker || roundData.isNoTrump) ? 'NoTrump' : 'Standard';
    
    await supabase.from('games').update({ game_state: newState }).eq('id', gameId);
  };

  const placeBid = async (amount: number) => {
    const newState = { ...gameState };
    newState.players[newState.bidTurnIndex].bid = amount;
    if (newState.players.every((p: any) => p.bid !== null)) {
      newState.status = 'PLAYING'; newState.playTurnIndex = (newState.dealerIndex + 1) % newState.players.length;
    } else {
      newState.bidTurnIndex = (newState.bidTurnIndex + 1) % newState.players.length;
    }
    await supabase.from('games').update({ game_state: newState }).eq('id', gameId);
  }

  const handleCardClick = (idx: number) => {
    if (!isMyTurn || gameState.status !== 'PLAYING') return;
    const card = myData.hand[idx];
    
    if (myData.hand.length === 1) {
      if (validatePlay(card)) {
        if (card.isJoker) setJokerAction({ index: idx, isStarter: gameState.table.length === 0 });
        else executePlay(idx);
      }
      return;
    }

    if (selectedCardIdx === idx) {
      if (validatePlay(card)) {
        if (card.isJoker) setJokerAction({ index: idx, isStarter: gameState.table.length === 0 });
        else executePlay(idx);
      }
    } else {
      setSelectedCardIdx(idx);
    }
  };

  const executePlay = async (cardIdx: number, actionData?: any) => {
    const newState = { ...gameState };
    const player = newState.players.find((p: any) => p.id === myId);
    const card = player.hand.splice(cardIdx, 1)[0];
    
    if (newState.table.length === 0) newState.leadSuit = card.isJoker ? actionData?.declaredSuit : card.suit;
    newState.table.push({ ...card, playerName: player.name, playerId: myId, action: actionData?.type, declaredSuit: actionData?.declaredSuit });
    newState.playTurnIndex = (newState.playTurnIndex + 1) % newState.players.length;
    setSelectedCardIdx(null); setJokerAction(null);

    if (newState.table.length === newState.players.length) {
      newState.status = 'RESOLVING_TRICK';
      
      const winnerData = findTrickWinner(newState.table, newState.round.type === 'NoTrump' ? null : newState.round.trumpCard?.suit, newState.leadSuit);
      const winner = newState.players.find((p: any) => p.id === winnerData.winnerId);
      
      newState.trickWinnerId = winnerData.winnerId;
      newState.lastTrickInfo = { winnerName: winner.name, winningCard: winnerData.bestCard };
      
      await supabase.from('games').update({ game_state: newState }).eq('id', gameId);
      setTimeout(() => resolveTrick(winnerData), 2000); 
    } else {
      await supabase.from('games').update({ game_state: newState }).eq('id', gameId);
    }
  };

  const resolveTrick = async (winnerData: any) => {
    const { data } = await supabase.from('games').select('game_state').eq('id', gameId).single();
    if (!data) return;
    const state = data.game_state;
    if (state.table.length === 0) return; 

    const winner = state.players.find((p: any) => p.id === winnerData.winnerId);
    winner.tricks += 1; 
    state.lastTrick = [...state.table]; 
    state.table = []; state.leadSuit = null; state.trickWinnerId = null;
    state.playTurnIndex = state.players.indexOf(winner);
    state.status = 'PLAYING';

    if (state.players[0].hand.length === 0) {
      const results: any = { label: state.round.label, trumpSuit: state.round.type === 'NoTrump' ? '🚫' : state.round.trumpCard?.suit, stats: {} };
      state.players.forEach((p: any) => {
        let rScore = 0;
        if (state.round.label.startsWith('М')) rScore = (p.tricks === 0) ? 50 : p.tricks * -10;
        else if (state.round.label.startsWith('З')) rScore = (p.tricks === 0) ? -50 : p.tricks * 10;
        else {
          if (p.bid === p.tricks) rScore = (p.bid === 0) ? 5 : p.bid * 10;
          else if (p.tricks > p.bid) rScore = p.tricks;
          else rScore = -(p.bid - p.tricks) * 10;
          
          if (state.round.label.startsWith('Т')) rScore *= 2;
        }
        results.stats[p.id] = { bid: p.bid, score: rScore }; p.score += rScore;
      });
      state.history.push(results); state.status = 'SCORING'; state.dealerIndex = (state.dealerIndex + 1) % state.players.length;
    }
    await supabase.from('games').update({ game_state: state }).eq('id', gameId);
  }

  // --- UI КОМПОНЕНТИ ---
  const getRoleEmojis = (idx: number) => {
    let emojis = '';
    if (gameState.dealerIndex === idx) emojis += '🎴 ';
    if ((gameState.dealerIndex + 1) % gameState.players.length === idx) emojis += '▶️ ';
    if (gameState.status === 'BIDDING' && gameState.bidTurnIndex === idx) emojis += '👓 ';
    if (['PLAYING', 'RESOLVING_TRICK'].includes(gameState.status) && gameState.playTurnIndex === idx) emojis += '🟢 ';
    return emojis;
  };

  const renderGlobalBidStatus = () => {
    if (!['PLAYING', 'RESOLVING_TRICK'].includes(gameState.status)) return null;
    if (gameState.round.label.startsWith('М') || gameState.round.label.startsWith('З')) return null;

    const totalBids = gameState.players.reduce((acc: number, p: any) => acc + (p.bid !== null ? p.bid : 0), 0);
    const totalTricksInRound = gameState.round.cards;
    const diff = totalBids - totalTricksInRound;

    if (diff < 0) return <div className="bid-global-status" style={{background: 'rgba(220, 53, 69, 0.2)', color: '#ff4444', border: '1px solid #dc3545'}}>Перебір на {Math.abs(diff)}</div>;
    if (diff > 0) return <div className="bid-global-status" style={{background: 'rgba(255, 193, 7, 0.2)', color: '#ffc107', border: '1px solid #ffc107'}}>Недобір на {diff}</div>;
    return <div className="bid-global-status" style={{background: 'rgba(40, 167, 69, 0.2)', color: '#28a745', border: '1px solid #28a745'}}>Замовлено в рівну (0)</div>;
  };

  const getCardLabel = (c: any) => {
    if (c.isJoker && c.declaredSuit) {
      if (c.action === 'HIGHEST') return `${c.playerName} (Найвища ${c.declaredSuit})`;
      if (c.action === 'LOWEST') return `${c.playerName} (Найменша ${c.declaredSuit})`;
      if (c.action === 'DEMAND_HIGHEST') return `${c.playerName} (Вимога ${c.declaredSuit})`;
    }
    return c.playerName;
  };

  const CardUI = ({ card, label, onClick, isSelected, disabled, small, hidden, isWinner }: any) => {
    let suitColor = 'black';
    if (card?.suit === '♥' || card?.suit === '♦') suitColor = '#e53935';
    else if (card?.suit === '♣') suitColor = '#28a745';

    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '3px' }}>
        {label && !hidden && (
          <span style={{ fontSize: '11px', color: '#ccc', fontWeight: 'bold', marginBottom: '4px', whiteSpace: 'nowrap' }}>
            {label}
          </span>
        )}
        <div 
          onClick={!disabled ? onClick : undefined} 
          className={isWinner ? 'trick-winner' : ''}
          style={{ 
            width: small ? '55px' : '75px', height: small ? '85px' : '110px', 
            background: hidden ? 'repeating-linear-gradient(45deg, #111, #111 5px, #222 5px, #222 10px)' : 'white', 
            color: hidden ? 'transparent' : 'black', borderRadius: '8px', 
            display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', 
            fontSize: small ? '20px' : '32px', fontWeight: 'bold', 
            cursor: disabled ? 'default' : 'pointer', border: isSelected ? '3px solid #28a745' : '1px solid #ccc', 
            boxShadow: '0 2px 5px rgba(0,0,0,0.5)', transform: isSelected ? 'translateY(-15px)' : 'none', 
            transition: 'all 0.2s ease', zIndex: isSelected ? 10 : 1 
          }}>
          {!hidden ? (<><div>{card?.rank}</div><div style={{ color: suitColor }}>{card?.suit}</div></>) : <div style={{color:'#555'}}>?</div>}
        </div>
      </div>
    );
  }

  const ScoreTable = () => {
    if (!gameState || !['BIDDING', 'PLAYING', 'RESOLVING_TRICK', 'SCORING', 'END'].includes(gameState.status)) return null;
    return (
      <div style={{ marginTop: '30px', overflowX: 'auto' }}>
        <table border={1} style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', background: '#1e1e1e', textAlign: 'center' }}>
          <thead>
            <tr style={{ background: '#222' }}>
              <th rowSpan={2} style={{ padding: '8px' }}>№</th>
              {gameState.players.map((p: any, idx: number) => (
                <th key={p.id} colSpan={2} style={{ padding: '8px', color: p.id === myId ? '#4CAF50' : 'white', border: gameState.dealerIndex === idx && gameState.status !== 'END' ? '2px solid gold' : 'none' }}>
                   {gameState.dealerIndex === idx && gameState.status !== 'END' ? '🎴 ' : ''}{p.name}
                </th>
              ))}
            </tr>
            <tr style={{ background: '#222' }}>
              {gameState.players.map((p: any) => (<React.Fragment key={p.id}><th style={{ padding: '4px', fontSize: '10px', color: '#888' }}>З</th><th style={{ padding: '4px', fontSize: '10px', color: '#888' }}>Р</th></React.Fragment>))}
            </tr>
          </thead>
          <tbody>
            {gameState.history.map((row: any, i: number) => (
              <tr key={i} style={{borderBottom: '1px solid #333'}}>
                <td style={{ fontWeight: 'bold' }}>{row.label} <span style={{color: (row.trumpSuit === '♥' || row.trumpSuit === '♦') ? '#e53935' : (row.trumpSuit === '♣' ? '#28a745' : 'white')}}>{row.trumpSuit}</span></td>
                {gameState.players.map((p: any) => (<React.Fragment key={p.id}><td>{row.stats[p.id]?.bid}</td><td style={{ color: row.stats[p.id]?.score < 0 ? '#ff4444' : '#4CAF50' }}>{row.stats[p.id]?.score}</td></React.Fragment>))}
              </tr>
            ))}
            {gameState.status !== 'SCORING' && gameState.status !== 'END' && (
              <tr style={{ background: 'rgba(255, 215, 0, 0.1)' }}>
                <td style={{ fontWeight: 'bold' }}>{gameState.round.label} <span style={{color: (gameState.round.trumpCard?.suit === '♥' || gameState.round.trumpCard?.suit === '♦') ? '#e53935' : (gameState.round.trumpCard?.suit === '♣' ? '#28a745' : 'white')}}>{gameState.round.type === 'NoTrump' ? '🚫' : gameState.round.trumpCard?.suit}</span></td>
                {gameState.players.map((p: any) => (<React.Fragment key={p.id}><td style={{ fontWeight: 'bold', color: 'gold' }}>{p.bid !== null ? p.bid : '-'}</td><td>0</td></React.Fragment>))}
              </tr>
            )}
          </tbody>
          {gameState.history.length > 0 && (
            <tfoot><tr style={{ background: '#252525', fontWeight: 'bold' }}><td style={{padding: '8px'}}>Сума</td>{gameState.players.map((p: any) => (<td key={p.id} colSpan={2} style={{padding: '8px', fontSize: '14px'}}>{p.score}</td>))}</tr></tfoot>
          )}
        </table>
      </div>
    )
  }

  // --- RENDER ---
  if (!gameId) return (
    <div style={{ textAlign: 'center', padding: '20px' }}>
      <h1 style={{marginTop: '20px'}}>MaPy 🃏</h1>
      <div style={{ maxWidth: '300px', margin: '40px auto', background: '#1e1e1e', padding: '20px', borderRadius: '15px' }}>
        <input placeholder="Ваше Ім'я" value={playerName} onChange={e => setPlayerName(e.target.value)} style={{ padding: '12px', width: '90%', marginBottom: '10px', borderRadius: '5px', border: '1px solid #444', background: '#222', color: 'white' }} />
        <button onClick={createNewGame} style={{ width: '100%', padding: '12px', background: '#28a745', border: 'none', color:'white', marginBottom: '15px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>СТВОРИТИ ГРУ</button>
        <input placeholder="ID Кімнати" value={roomInput} onChange={e => setRoomInput(e.target.value)} style={{ padding: '12px', width: '90%', marginBottom: '10px', borderRadius: '5px', border: '1px solid #444', background: '#222', color: 'white' }} />
        <button onClick={joinExistingGame} style={{ width: '100%', padding: '12px', background: '#007bff', border: 'none', color:'white', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>ПРИЄДНАТИСЯ</button>
      </div>
    </div>
  );

  return (
    <div style={{ padding: '10px', textAlign: 'center' }}>
      <div style={{ fontSize: '10px', color: '#555', display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
        <span style={{background: '#222', padding: '4px 8px', borderRadius: '10px'}}>ID: {gameId}</span>
        <button onClick={clearSession} style={{ background: 'none', border: 'none', color: '#ff4444', cursor: 'pointer', fontWeight: 'bold' }}>Вийти</button>
      </div>

      {/* ВИБУХ 🏁 ПРИ ПЕРЕХОДІ ХОДУ */}
      {showTurnExplosion && (
        <div className="explosion-container">
           {[...Array(6)].map((_, i) => {
              const angle = (i * 60) * (Math.PI / 180);
              const radius = 150;
              const tx = `${Math.cos(angle) * radius}px`;
              const ty = `${Math.sin(angle) * radius}px`;
              return <div key={i} className="particle" style={{'--tx': tx, '--ty': ty} as React.CSSProperties}>🏁</div>
           })}
        </div>
      )}

      {gameState?.status === 'LOBBY' && (
        <div style={{ background: '#1e1e1e', padding: '20px', borderRadius: '15px', maxWidth: '350px', margin: '0 auto' }}>
          <h3 style={{marginTop: 0}}>Гравці в лобі:</h3>
          <div style={{display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px'}}>
             {gameState.players.map((p: any) => <div key={p.id} style={{background: '#222', padding: '10px', borderRadius: '8px'}}>👤 {p.name}</div>)}
          </div>
          {gameState.players[0].id === myId ? (
             <button onClick={startDealerSearch} style={{ padding: '12px 20px', width: '100%', background: '#ffc107', color: 'black', border: 'none', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>ХТО РОЗДАЄ?</button>
          ) : (
             <p style={{color: '#888', margin: 0}}>Очікуємо запуску...</p>
          )}
        </div>
      )}

      {(gameState?.status === 'DEALER_SEARCH' || gameState?.status === 'DEALER_FOUND') && (
        <div style={{ margin: '20px auto', maxWidth: '600px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '5px' }}>
            {gameState.drawHistory.map((item: any, i: number) => <CardUI key={i} card={item.card} label={item.pName} small disabled />)}
          </div>
          {gameState.status === 'DEALER_FOUND' && (
            <div style={{ marginTop: '20px', background: '#1e1e1e', padding: '20px', borderRadius: '15px' }}>
               <h2 style={{color: '#ffc107', margin: '0 0 15px 0'}}>Роздає {gameState.players[0].name}!</h2>
               {gameState.players[0].id === myId && <button onClick={() => startNewRound(false)} style={{ padding: '12px 30px', background: '#28a745', color:'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>ПОЧАТИ ГРУ</button>}
            </div>
          )}
        </div>
      )}

      {gameState?.status === 'END' && (
        <div style={{ background: '#1e1e1e', padding: '40px 20px', borderRadius: '15px', maxWidth: '400px', margin: '20px auto' }}>
          <h1 style={{color: 'gold', margin: 0}}>ГРУ ЗАВЕРШЕНО!</h1>
          <p style={{color: '#aaa'}}>Всі раунди зіграно.</p>
        </div>
      )}

      {gameState?.status === 'BIDDING' && (
        <div>
          <h2 style={{fontSize: '24px', margin: '10px 0'}}>Раунд {gameState.round.label}</h2>
          <div style={{fontSize: '40px', marginBottom: '15px'}}>{gameState.round.type === 'NoTrump' ? '🚫' : gameState.round.trumpCard?.rank + gameState.round.trumpCard?.suit}</div>
          
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '15px', flexWrap: 'wrap' }}>
            {gameState.players.map((p: any, idx: number) => (
              <div key={p.id} style={{ position: 'relative', border: p.id === gameState.players[gameState.bidTurnIndex]?.id ? '2px solid #007bff' : '1px solid #333', padding: '8px', borderRadius: '8px', background: '#1e1e1e', minWidth: '70px', fontSize: '12px' }}>
                {reactions[p.id] && <div className="reaction-bubble">{reactions[p.id]}</div>}
                {getRoleEmojis(idx)}{p.name}<br/>
                <small style={{color: p.bid !== null ? '#4CAF50' : '#ffc107'}}>{p.bid !== null ? `Замов: ${p.bid}` : 'Думає'}</small>
              </div>
            ))}
          </div>

          {isMyTurn ? (
            <div style={{background: '#1e1e1e', padding: '15px', borderRadius: '12px', display:'inline-block'}}>
              <p style={{margin: '0 0 10px 0'}}>Ваше замовлення:</p>
              <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center'}}>
                {[...Array((myData?.hand?.length || 0) + 1).keys()].map(n => {
                   const isLastBidder = gameState.bidTurnIndex === gameState.dealerIndex;
                   const currentBidSum = gameState.players.reduce((acc: number, p: any) => acc + (p.bid !== null ? p.bid : 0), 0);
                   const isRuleActive = myData?.hand.length >= gameState.players.length;
                   const isForbidden = isLastBidder && isRuleActive && (currentBidSum + n === myData?.hand.length);
                   return (
                     <button key={n} onClick={() => placeBid(n)} disabled={isForbidden}
                       style={{ padding: '10px 15px', margin: '3px', cursor: isForbidden ? 'not-allowed' : 'pointer', fontSize: '16px', background: isForbidden ? '#444' : '#eee', color: isForbidden ? '#888' : 'black', border: 'none', borderRadius: '4px' }}>
                         {n}
                     </button>
                   )
                })}
              </div>
            </div>
          ) : <p style={{color: '#aaa', fontSize: '16px'}}>Черга: {gameState.players[gameState.bidTurnIndex].name}</p>}
          
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '15px', flexWrap: 'wrap' }}>
            {['Можна жити', `${gameState.players[gameState.dealerIndex]?.name || 'Ділер'} цікаві мапи роздав`, '🫠'].map(r => (
              <button key={r} onClick={() => sendReaction(r)} style={{ background: '#333', border: '1px solid #555', color: 'white', borderRadius: '15px', padding: '6px 12px', cursor: 'pointer', fontSize: r.length > 2 ? '12px' : '18px', fontWeight: 'bold' }}>{r}</button>
            ))}
          </div>

          <div className="card-container">
            {myData?.hand.map((c: any, i: number) => <CardUI key={i} card={c} disabled={true} hidden={gameState.round.isDark} />)}
          </div>
        </div>
      )}

      {['PLAYING', 'RESOLVING_TRICK'].includes(gameState?.status) && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
            {gameState.players.map((p: any, idx: number) => (
               <div key={p.id} style={{ position: 'relative', border: p.id === gameState.players[gameState.playTurnIndex]?.id && gameState.status === 'PLAYING' ? '2px solid #ffc107' : '1px solid #333', padding: '8px', borderRadius: '6px', background: '#1e1e1e', minWidth: '75px', fontSize: '12px' }}>
                 {reactions[p.id] && <div className="reaction-bubble">{reactions[p.id]}</div>}
                 {getRoleEmojis(idx)}{p.name}<br/>
                 <small style={{color:'#ffc107'}}>{p.tricks}/{p.bid !== null ? p.bid : '-'}</small>
                 
                 {/* Персональні беджі статусу (Не показуємо в Мізері/Золотій де немає замовлень) */}
                 {p.bid !== null && !gameState.round.label.startsWith('М') && !gameState.round.label.startsWith('З') && (
                    <div style={{ marginTop: '5px' }}>
                      {p.bid === 0 ? (
                        p.tricks === 0 
                          ? <div style={{color:'#aaa', fontSize:'10px', fontWeight:'bold', background:'rgba(255,255,255,0.1)', padding:'3px', borderRadius:'4px'}}>Пас</div>
                          : <div style={{color:'#ff4444', fontSize:'10px', fontWeight:'bold', background:'rgba(255,68,68,0.15)', padding:'3px', borderRadius:'4px'}}>Аргх, перебрано {p.tricks}</div>
                      ) : (
                        <>
                          {p.tricks === p.bid && <div style={{color:'#4CAF50', fontSize:'10px', fontWeight:'bold', background:'rgba(76,175,80,0.15)', padding:'3px', borderRadius:'4px'}}>Замовлене взято!</div>}
                          {p.tricks > p.bid && <div style={{color:'#ff4444', fontSize:'10px', fontWeight:'bold', background:'rgba(255,68,68,0.15)', padding:'3px', borderRadius:'4px'}}>Аргх, перебрано {p.tricks - p.bid}</div>}
                        </>
                      )}
                    </div>
                 )}
               </div>
            ))}
          </div>
          
          <div style={{fontSize: '18px', marginBottom: '10px'}}>
            Козир: <span style={{color: (gameState.round.trumpCard?.suit === '♥' || gameState.round.trumpCard?.suit === '♦') ? '#e53935' : (gameState.round.trumpCard?.suit === '♣' ? '#28a745' : 'white')}}>{gameState.round.type === 'NoTrump' ? '🚫' : gameState.round.trumpCard?.rank + gameState.round.trumpCard?.suit}</span>
          </div>

          {renderGlobalBidStatus()}

          <div style={{fontSize: isMyTurn && gameState.status === 'PLAYING' ? '30px' : '18px', margin: '10px 0', fontWeight: 'bold', textTransform: isMyTurn && gameState.status === 'PLAYING' ? 'uppercase' : 'none', transition: 'all 0.2s ease'}}>
            {gameState.status === 'RESOLVING_TRICK' ? <span style={{color: '#ffc107'}}>Підрахунок взятки...</span> : 
             isMyTurn ? <span style={{color: '#d63384'}}>Ваш хід!</span> : <span style={{color: '#888'}}>Хід: {gameState.players[gameState.playTurnIndex]?.name}</span>}
          </div>
          
          {gameState.lastTrickInfo && (
            <div style={{ color: '#4CAF50', marginBottom: '10px', fontSize: '15px', fontWeight: 'bold' }}>
               {gameState.lastTrickInfo.winnerName} забрав на {gameState.lastTrickInfo.winningCard.rank}{gameState.lastTrickInfo.winningCard.suit}
            </div>
          )}

          {gameState.table.length > 0 && gameState.table[0].action === 'DEMAND_HIGHEST' && (
            <div style={{ background: '#dc3545', color: 'white', padding: '6px 12px', borderRadius: '6px', marginBottom: '10px', fontSize: '12px', fontWeight: 'bold', display: 'inline-block' }}>
              Вимога: Найбільша {gameState.table[0].declaredSuit}!
            </div>
          )}

          <div className={isMyTurn && gameState.status === 'PLAYING' ? 'table-active' : ''} style={{ height: '150px', background: '#1a472a', margin: '10px auto', width: '100%', maxWidth: '360px', borderRadius: '12px', display: 'flex', justifyContent: 'center', alignItems: 'flex-end', border: '2px solid #333', paddingBottom: '10px', transition: 'all 0.3s ease' }}>
            {gameState.table.map((c: any, i: number) => <CardUI key={i} card={c} label={getCardLabel(c)} disabled small isWinner={gameState.trickWinnerId === c.playerId} />)}
          </div>

          {gameState.lastTrick && (
            <div style={{marginBottom: '10px'}}>
               <button onClick={() => setViewLastTrick(!viewLastTrick)} style={{padding: '5px 15px', background: '#333', color: 'white', border: 'none', borderRadius: '15px', fontSize: '11px', cursor: 'pointer'}}>
                 {viewLastTrick ? '❌ Закрити' : '👁 Остання взятка'}
               </button>
               {viewLastTrick && (
                 <div style={{display: 'flex', justifyContent: 'center', marginTop: '15px', background: '#1e1e1e', padding: '15px 10px 5px', borderRadius: '10px', flexWrap: 'wrap'}}>
                    {gameState.lastTrick.map((c: any, i: number) => <CardUI key={i} card={c} label={getCardLabel(c)} small disabled />)}
                 </div>
               )}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', margin: '15px 0' }}>
            {['😮', '🤬', '😂', '😎'].map(r => (
              <button key={r} onClick={() => sendReaction(r)} style={{ background: '#333', border: '1px solid #555', color: 'white', borderRadius: '15px', padding: '6px 12px', cursor: 'pointer', fontSize: '18px', fontWeight: 'bold' }}>{r}</button>
            ))}
          </div>

          <div className="card-container">
            {myData?.hand.map((c: any, i: number) => (
              <CardUI key={i} card={c} isSelected={selectedCardIdx === i} onClick={() => handleCardClick(i)} disabled={!isMyTurn} hidden={false} />
            ))}
          </div>
        </div>
      )}

      {jokerAction && (
         <div style={{position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: '#222', padding: '20px', borderRadius: '12px', border: '2px solid #ffc107', zIndex: 1000, width: '80%', maxWidth: '300px'}}>
           <h3 style={{marginTop: 0}}>Дія Джокера:</h3>
           {!jokerAction.type ? (
             <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
               <button onClick={() => {
                 if (gameState.round.type === 'NoTrump') {
                   if (jokerAction.isStarter) setJokerAction({...jokerAction, type: 'HIGHEST'});
                   else executePlay(jokerAction.index, { type: 'HIGHEST' });
                 } else {
                   executePlay(jokerAction.index, { type: 'HIGHEST', declaredSuit: gameState.round.trumpCard?.suit });
                 }
               }} style={{padding: '12px', cursor: 'pointer', borderRadius: '5px', fontWeight: 'bold'}}>Найвища (Забрати)</button>
               
               <button onClick={() => setJokerAction({...jokerAction, type: 'LOWEST'})} style={{padding: '12px', cursor: 'pointer', borderRadius: '5px', fontWeight: 'bold'}}>Найменша (Віддати)</button>
               
               {jokerAction.isStarter && myData?.hand?.length > 1 && (
                 <button onClick={() => setJokerAction({...jokerAction, type: 'DEMAND_HIGHEST'})} style={{padding: '12px', background: '#dc3545', color: 'white', border: 'none', cursor: 'pointer', borderRadius: '5px', fontWeight: 'bold'}}>По найбільшій масті</button>
               )}
             </div>
           ) : (
             <div>
               <p style={{marginBottom: '10px'}}>Оберіть масть:</p>
               <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center'}}>
                 {['♥', '♦', '♣', '♠'].map(s => (
                   <button key={s} onClick={() => executePlay(jokerAction.index, { type: jokerAction.type, declaredSuit: s })} style={{fontSize: '24px', padding: '10px 15px', margin: '4px', cursor: 'pointer', background: '#444', color: (s==='♥'||s==='♦')?'#e53935':(s==='♣'?'#28a745':'white'), border: 'none', borderRadius: '5px'}}>{s}</button>
                 ))}
               </div>
             </div>
           )}
           <button onClick={() => {setJokerAction(null); setSelectedCardIdx(null)}} style={{display: 'block', margin: '15px auto 0', background: 'none', border: 'none', color: '#888', cursor: 'pointer', padding: '10px'}}>Скасувати</button>
         </div>
      )}

      {gameState?.status === 'SCORING' && (
        <div style={{ background: '#1e1e1e', padding: '25px 15px', borderRadius: '15px', maxWidth: '400px', margin: '0 auto' }}>
          <h2 style={{color:'#28a745', marginTop: 0}}>Раунд {gameState.round.label} завершено</h2>
          {(() => {
            const label = gameState.round.label;
            const tMult = label.startsWith('Т') ? 2 : 1;
            if (label.startsWith('М')) return myData?.tricks === 0 ? <p style={{fontSize: '18px', color: '#4CAF50'}}>МІЗЕР! (+50)</p> : <p style={{fontSize: '16px', color: '#ff4444'}}>Штраф: {myData?.tricks * -10}</p>;
            if (label.startsWith('З')) return myData?.tricks === 0 ? <p style={{fontSize: '18px', color: '#ff4444'}}>Жодної взятки! (-50)</p> : <p style={{fontSize: '16px', color: '#4CAF50'}}>Золотий збір: +{myData?.tricks * 10}</p>;
            
            if (myData?.bid === myData?.tricks) return myData?.bid === 0 ? <p style={{fontSize: '18px', color: '#4CAF50', fontWeight: 'bold'}}>Пас! (+{5 * tMult})</p> : <p style={{fontSize: '16px'}}>Ідеально! (+{myData?.bid * 10 * tMult})</p>;
            else if (myData?.tricks > myData?.bid) return <p style={{fontSize: '16px', color: '#ffc107'}}>Перебір. (+{myData?.tricks * tMult})</p>;
            else return <p style={{fontSize: '16px', color: '#dc3545'}}>Недобір. ({-10 * (myData?.bid - myData?.tricks) * tMult})</p>;
          })()}
          <p style={{fontSize: '14px', color: '#888', marginTop: '15px'}}>Наступний роздає {gameState.players[gameState.dealerIndex].name}</p>
          {gameState.players[gameState.dealerIndex].id === myId && (
            <button onClick={() => startNewRound(true)} style={{ marginTop: '15px', padding: '12px 25px', background: '#28a745', color: 'white', border: 'none', borderRadius: '5px', fontWeight: 'bold', width: '100%', cursor: 'pointer' }}>НАСТУПНИЙ РАУНД</button>
          )}
        </div>
      )}
      <ScoreTable />
    </div>
  );
}