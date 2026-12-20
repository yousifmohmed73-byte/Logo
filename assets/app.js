import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, addDoc, query, where, getDocs, orderBy, doc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAvl8KBmKWKbyUDbUNJ6QhE9EttTob9ZqM",
  authDomain: "bahthy-2b085.firebaseapp.com",
  projectId: "bahthy-2b085",
  storageBucket: "bahthy-2b085.firebasestorage.app",
  messagingSenderId: "696576653508",
  appId: "1:696576653508:web:c88b1cf7ac8cf9249d3191"
};
const OWNER_UID = "2iITWpzO5UTqNBYKGkyBdeLGtxz2";
const firebaseReady = firebaseConfig.apiKey && !firebaseConfig.apiKey.includes("PUT_");
let auth=null, db=null, currentUser=null, registering=false, activeSubject="";
if(firebaseReady){const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);onAuthStateChanged(auth,u=>{currentUser=u;refreshViews();});}

const subjects=window.BAHTHY_SUBJECTS;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3000);}
window.go=id=>document.getElementById(id)?.scrollIntoView({behavior:"smooth"});
function renderSubjects(){
 const tabs=$("subjectTabs");tabs.innerHTML=`<button class="active" data-subject="">كل المواد</button>`+Object.keys(subjects).map(s=>`<button data-subject="${esc(s)}">${esc(s)}</button>`).join("");
 tabs.querySelectorAll("button").forEach(b=>b.onclick=()=>{tabs.querySelectorAll("button").forEach(x=>x.classList.remove("active"));b.classList.add("active");activeSubject=b.dataset.subject;renderTopics();});
 $("subject").innerHTML='<option value="">اختر المادة</option>'+Object.keys(subjects).map(s=>`<option>${esc(s)}</option>`).join("");
}
function renderTopicSelect(){const s=$("subject").value;$("topic").innerHTML='<option value="">اختر الموضوع</option>'+(subjects[s]||[]).map(t=>`<option>${esc(t)}</option>`).join("");}
function renderTopics(){
 const q=$("topicSearch").value.trim().toLowerCase();let html="",n=0;
 for(const [s,arr] of Object.entries(subjects)){if(activeSubject&&s!==activeSubject)continue;arr.forEach((t,i)=>{if((t+" "+s).toLowerCase().includes(q)){n++;html+=`<article class="topic-card"><span class="num">${String(i+1).padStart(2,"0")}</span><div><b>${esc(t)}</b><small>${esc(s)}</small></div></article>`;}});}
 $("topicGrid").innerHTML=html||'<p>لا توجد نتائج مطابقة.</p>';
}
$("subject").addEventListener("change",renderTopicSelect);$("topicSearch").addEventListener("input",renderTopics);
$("teamCount").addEventListener("change",()=>{const n=+$("teamCount").value;document.querySelectorAll(".student-name").forEach((el,i)=>{el.closest("label").style.opacity=i<n?"1":".45";});});
renderSubjects();renderTopics();$("teamCount").dispatchEvent(new Event("change"));
$("menuBtn").onclick=()=>$("nav")?.classList.toggle("open");
document.querySelector(".topbar nav").id="nav";
function openModal(id){$(id).classList.remove("hidden");}function closeModals(){document.querySelectorAll(".modal").forEach(m=>m.classList.add("hidden"));}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=closeModals);
["loginOpen","ordersLogin","adminLogin"].forEach(id=>$(id)?.addEventListener("click",()=>{closeModals();registering=false;updateAuthMode();openModal("authModal");}));
$("adminOpen").onclick=()=>{openModal("adminModal");renderAdmin();};
$("authSwitch").onclick=()=>{registering=!registering;updateAuthMode();};
function updateAuthMode(){$("authTitle").textContent=registering?"إنشاء حساب طالب":"تسجيل الدخول";$("authSubmit").textContent=registering?"إنشاء الحساب":"دخول";$("authSwitch").textContent=registering?"لديك حساب بالفعل؟ تسجيل الدخول":"إنشاء حساب طالب جديد";}
$("authForm").onsubmit=async e=>{e.preventDefault();const msg=$("authMessage");msg.textContent="";if(!firebaseReady){msg.className="message error";msg.textContent="ربط Firebase غير مكتمل بعد. أضف Web API Key في assets/app.js ثم أعد رفع الموقع.";return;}
 try{if(registering)await createUserWithEmailAndPassword(auth,$("email").value,$("password").value);else await signInWithEmailAndPassword(auth,$("email").value,$("password").value);closeModals();toast("تم تسجيل الدخول بنجاح");}
 catch(err){msg.className="message error";msg.textContent=authError(err.code);}
};
function authError(code){return ({ "auth/invalid-credential":"البريد الإلكتروني أو كلمة المرور غير صحيحة.","auth/email-already-in-use":"هذا البريد مسجل بالفعل.","auth/weak-password":"كلمة المرور يجب ألا تقل عن 6 أحرف.","auth/invalid-email":"صيغة البريد الإلكتروني غير صحيحة.","auth/too-many-requests":"محاولات كثيرة. حاول مرة أخرى لاحقًا."})[code]||"تعذر إتمام العملية. راجع إعدادات Firebase وحاول مرة أخرى.";}
$("orderForm").onsubmit=async e=>{
 e.preventDefault();const msg=$("formMessage");msg.className="message";msg.textContent="";
 if(!currentUser){msg.className="message error";msg.textContent="سجّل الدخول أولًا لإرسال طلبك.";openModal("authModal");return;}
 const names=[...document.querySelectorAll(".student-name")].slice(0,+$("teamCount").value).map(x=>x.value.trim()).filter(Boolean);
 const payload={uid:currentUser.uid,grade:$("grade").value,subject:$("subject").value,topic:$("topic").value,groupName:$("groupName").value.trim(),teamCount:+$("teamCount").value,studentNames:names,teacher:$("teacher").value.trim(),school:$("school").value.trim(),district:$("district").value.trim(),startDate:$("startDate").value,status:"قيد المراجعة",createdAt:serverTimestamp()};
 try{await addDoc(collection(db,"orders"),payload);msg.textContent="تم إرسال طلبك. يمكنك متابعة حالته في صفحة طلباتي.";e.target.reset();$("teamCount").dispatchEvent(new Event("change"));await refreshViews();}
 catch(err){msg.className="message error";msg.textContent="لم نتمكن من حفظ الطلب. تأكد من نشر قواعد Firestore الموضحة في ملف المشروع.";}
};
async function refreshViews(){if(!currentUser){$("ordersView").innerHTML='<div class="empty-state"><span>⌑</span><h3>طلباتك تستناك هنا</h3><p>سجّل الدخول لعرض طلباتك ومتابعة حالتها.</p></div>';return;}
 try{const qy=query(collection(db,"orders"),where("uid","==",currentUser.uid));const snap=await getDocs(qy);const rows=snap.docs.map(d=>({id:d.id,...d.data()}));$("ordersView").innerHTML=rows.length?rows.map(o=>`<div class="order-item"><div><b>${esc(o.topic)}</b><small>${esc(o.subject)} · ${esc(o.grade)}</small></div><span class="status">${esc(o.status||"قيد المراجعة")}</span><button class="outline-btn" data-print="${esc(o.id)}">ملخص PDF</button></div>`).join(""):'<div class="empty-state"><span>⌑</span><h3>لا توجد طلبات حتى الآن</h3><p>ابدأ بإنشاء طلب بحث جديد.</p></div>';
 $("ordersView").querySelectorAll("[data-print]").forEach(b=>b.onclick=()=>printOrder(rows.find(x=>x.id===b.dataset.print)));
 }catch(e){$("ordersView").innerHTML='<div class="empty-state"><h3>تعذر تحميل الطلبات</h3><p>راجع قواعد Firestore.</p></div>';}
}
function printOrder(o){const w=window.open("","_blank");if(!w){toast("اسمح بفتح النوافذ المنبثقة لإنشاء PDF");return;}w.document.write(`<html lang="ar" dir="rtl"><meta charset="utf-8"><title>ملخص طلب بحثي</title><style>body{font-family:Tahoma,Arial;padding:45px;color:#183b32}h1{color:#98783d}p{padding:10px;border-bottom:1px solid #ddd}small{color:#777}</style><h1>بَحثي — ملخص طلب البحث</h1><p><b>المادة:</b> ${esc(o.subject)}</p><p><b>الموضوع:</b> ${esc(o.topic)}</p><p><b>الصف:</b> ${esc(o.grade)}</p><p><b>المجموعة:</b> ${esc(o.groupName||"غير محدد")}</p><p><b>أعضاء الفريق:</b> ${esc((o.studentNames||[]).join("، ")||"غير محدد")}</p><p><b>المعلم:</b> ${esc(o.teacher||"غير محدد")}</p><p><b>المدرسة:</b> ${esc(o.school||"غير محدد")}</p><p><b>حالة الطلب:</b> ${esc(o.status)}</p><small>منصة بحثي التعليمية</small><script>window.onload=()=>window.print()<\/script></html>`);w.document.close();}
async function renderAdmin(){const v=$("adminView");if(!currentUser){v.innerHTML='<p>سجّل الدخول بحساب المالك لعرض الطلبات.</p><button class="gold-btn" id="adminLoginAgain">تسجيل الدخول</button>';v.querySelector("button").onclick=()=>{closeModals();openModal("authModal");};return;}
 if(currentUser.uid!==OWNER_UID){v.innerHTML='<p class="message error">هذا الحساب ليس حساب المالك المعتمد للوحة الإدارة.</p><button class="outline-btn" id="logoutBtn">تسجيل الخروج</button>';v.querySelector("button").onclick=()=>signOut(auth);return;}
 try{const snap=await getDocs(query(collection(db,"orders"),orderBy("createdAt","desc")));const rows=snap.docs.map(d=>({id:d.id,...d.data()}));v.innerHTML=rows.length?rows.map(o=>`<div class="admin-row"><div><b>${esc(o.topic)}</b><small>${esc(o.subject)} · ${esc(o.groupName||"بدون مجموعة")} · ${esc(o.school||"")}</small></div><select data-status="${esc(o.id)}"><option ${o.status==="قيد المراجعة"?"selected":""}>قيد المراجعة</option><option ${o.status==="مقبول"?"selected":""}>مقبول</option><option ${o.status==="مرفوض"?"selected":""}>مرفوض</option><option ${o.status==="جارٍ الإعداد"?"selected":""}>جارٍ الإعداد</option><option ${o.status==="مكتمل"?"selected":""}>مكتمل</option></select><button data-save="${esc(o.id)}">حفظ الحالة</button></div>`).join(""):'<p>لا توجد طلبات حتى الآن.</p>';
 v.querySelectorAll("[data-save]").forEach(b=>b.onclick=async()=>{const id=b.dataset.save,sel=v.querySelector(`[data-status="${CSS.escape(id)}"]`);try{await updateDoc(doc(db,"orders",id),{status:sel.value,updatedAt:serverTimestamp()});toast("تم تحديث حالة الطلب");await renderAdmin();}catch(e){toast("تعذر تحديث الحالة. راجع قواعد Firestore.");}});
 }catch(e){v.innerHTML='<p class="message error">تعذر تحميل الطلبات. تأكد من نشر firestore.rules وإضافة فهرس createdAt عند طلبه.</p>';}
}
if(!firebaseReady){$("formMessage").textContent="معاينة التصميم جاهزة. تفعيل تسجيل الدخول والطلبات يحتاج إضافة Firebase Web API Key في assets/app.js.";}
window.addEventListener("keydown",e=>{if(e.key==="Escape")closeModals();});
