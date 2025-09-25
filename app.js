/// 🔑 ضع مفتاح OpenAI هنا:
const API_KEY = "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";

const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const newChatBtn = document.getElementById("new-chat-btn");
const toggleHistoryBtn = document.getElementById("toggle-history-btn");
const historyList = document.getElementById("history-list");
const typingIndicator = document.getElementById("typing-indicator");
const sidebar = document.getElementById("sidebar");
const main = document.querySelector(".main");

// State
let sessions = JSON.parse(localStorage.getItem("shore_sessions") || "[]");
let currentSession = null;

// Helpers
function saveSessions() {
  localStorage.setItem("shore_sessions", JSON.stringify(sessions));
}

function createNewSession() {
  const id = Date.now().toString();
  const session = { id, title: "New Chat", messages: [] };
  sessions.push(session);
  currentSession = session;
  saveSessions();
  renderHistory();
  return session;
}

function renderHistory() {
  historyList.innerHTML = "";
  sessions.slice().sort((a,b)=>Number(b.id)-Number(a.id)).forEach(s => {
    const li = document.createElement("li");
    li.textContent = s.title || `Chat ${new Date(Number(s.id)).toLocaleString()}`;
    li.onclick = () => { loadSession(s.id); if(window.innerWidth<768) sidebar.classList.remove("show"); };
    if(currentSession && s.id===currentSession.id) li.classList.add("active");
    historyList.appendChild(li);
  });
}

function clearChatBox() { chatBox.innerHTML=""; }

function renderMessage(text,sender,save=true){
  const msg = document.createElement("div"); 
  msg.className=`msg ${sender}`;

  if(text.includes("```")){
    const parts = text.split(/```/);
    parts.forEach((p,i)=>{
      if(i%2===0){ if(p.trim()) msg.appendChild(document.createTextNode(p)); } 
      else { 
        const pre = document.createElement("pre");
        const code = document.createElement("code");
        code.textContent = p.trim();
        pre.appendChild(code);
        msg.appendChild(pre);
      }
    });
  } else { msg.textContent=text; }

  chatBox.appendChild(msg); 
  chatBox.scrollTop=chatBox.scrollHeight;

  if(save){
    if(!currentSession) createNewSession();
    currentSession.messages.push({sender,text});
    if(sender==="ai" && (!currentSession.title||currentSession.title==="New Chat"))
      currentSession.title = text.slice(0,60)+"...";
    saveSessions(); 
    renderHistory();
  }
}

// Typing Indicator
function showTyping(){ typingIndicator.style.display="block"; }
function hideTyping(){ typingIndicator.style.display="none"; }

// Custom Replies
function customReplyFor(text){
  const lower = text.toLowerCase();
  if(lower.includes("who created you") || lower.includes("who made you") || lower.includes("مين عملك"))
    return "أنا معمولي من Amr, قائد Wolf Studio 🐺";
  return null;
}

// OpenAI API Call
async function sendToOpenAI(userText){
 if(!API_KEY || API_KEY === "PUT-YOUR-OPENAI-KEY-HERE")
  return "⚠️ Mock reply: OpenAI key not set. ضع المفتاح في app.js";

  
  const payload = { 
    model: "gpt-4o-mini", 
    messages: [{ role: "user", content: userText }], 
    max_tokens: 800 
  };

  const res = await fetch("https://api.openai.com/v1/chat/completions",{
    method:"POST",
    headers:{"Authorization":`Bearer ${API_KEY}`,"Content-Type":"application/json"},
    body:JSON.stringify(payload)
  });
  if(!res.ok) return `⚠️ OpenAI error: ${res.status}`;
  const j = await res.json();
  return j.choices?.[0]?.message?.content?.trim() || "⚠️ No reply";
}

function formatProfessionalReply(aiText){ return aiText.trim(); }

async function handleSend(){
  const text = userInput.value.trim(); if(!text) return;
  if(!currentSession) createNewSession();

  renderMessage(text,"user",true); 
  userInput.value="";

  const custom = customReplyFor(text);
  if(custom){ showTyping(); setTimeout(()=>{ renderMessage(custom,"ai",true); hideTyping(); },600); return; }

  showTyping();
  try{ const reply = await sendToOpenAI(text); renderMessage(formatProfessionalReply(reply),"ai",true); } 
  catch(err){ renderMessage("⚠️ "+err,"ai",true); } 
  finally{ hideTyping(); }
}

// Session Loading
function loadSession(id){
  const s = sessions.find(x=>x.id===id); if(!s) return;
  currentSession=s; clearChatBox();
  (s.messages||[]).forEach(m=>renderMessage(m.text,m.sender,false));
  renderHistory();
  if(window.innerWidth<768) sidebar.classList.remove("show");
}

// Toggle Sidebar / Fullscreen
toggleHistoryBtn.addEventListener("click",()=>{ 
  if(window.innerWidth<768) sidebar.classList.toggle("show"); 
  else{ sidebar.classList.toggle("hidden"); main.classList.toggle("fullscreen"); }
});

// Event Listeners
sendBtn.addEventListener("click",handleSend);
userInput.addEventListener("keydown",e=>{ if(e.key==="Enter"&&!e.shiftKey){e.preventDefault(); handleSend();} });
newChatBtn.addEventListener("click",()=>{ createNewSession(); clearChatBox(); });

// Init
if(sessions.length>0){ currentSession=sessions.sort((a,b)=>Number(b.id)-Number(a.id))[0]; }
if(!currentSession) createNewSession();
renderHistory();
if(currentSession && currentSession.messages.length){ clearChatBox(); currentSession.messages.forEach(m=>renderMessage(m.text,m.sender,false)); }
