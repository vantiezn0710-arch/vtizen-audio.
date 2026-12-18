(() => {
  "use strict";
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const STORE = "vtizen_audio_v1";
  const state = { data: loadData(), filter: "all", adminTab: "stories", currentStory: null, audio: null, user: null };

  function loadData() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {stories:[],categories:[],users:[]}; }
    catch { return {stories:[],categories:[],users:[]}; }
  }
  function save() { localStorage.setItem(STORE, JSON.stringify(state.data)); }
  function esc(v="") { return String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function toast(msg) { const el=$("#toast"); el.textContent=msg; el.classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove("show"),2600); }
  function openModal(html, wide=false) { $("#modalContent").innerHTML=html; $("#modalBackdrop").classList.add("open"); $(".modal").classList.toggle("wide",wide); }
  function closeModal() { $("#modalBackdrop").classList.remove("open"); $("#modalContent").innerHTML=""; }
  function slugId() { return "s"+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
  function coverHTML(story) { return story.cover ? `<img src="${esc(story.cover)}" alt="Bìa ${esc(story.title)}">` : "VT"; }

  function render() {
    const query=($("#catalogSearch")?.value||"").trim().toLowerCase();
    let stories=state.data.stories.filter(s=>(state.filter==="all"||s.category===state.filter)&&(!query||s.title.toLowerCase().includes(query)));
    if($("#sortSelect")?.value==="title") stories.sort((a,b)=>a.title.localeCompare(b.title,"vi"));
    else stories.sort((a,b)=>(b.updated||0)-(a.updated||0));
    $("#emptyLibrary").style.display=stories.length?"none":"flex";
    $("#storyGrid").innerHTML=stories.map(s=>`<article class="story-card" data-story="${esc(s.id)}"><div class="story-cover">${coverHTML(s)}</div><div class="story-info"><span class="story-tag">${esc(categoryName(s.category))}</span><h3>${esc(s.title)}</h3><p>${esc(s.description||"Chưa có mô tả.")}</p></div></article>`).join("");
    $("#categoryFilters").innerHTML=`<button class="filter-chip ${state.filter==="all"?"selected":""}" data-filter="all">Tất cả</button>`+state.data.categories.map(c=>`<button class="filter-chip ${state.filter===c.id?"selected":""}" data-filter="${esc(c.id)}">${esc(c.name)}</button>`).join("");
    $("#categoryGrid").innerHTML=state.data.categories.length?state.data.categories.map((c,i)=>`<button class="category-empty" data-filter="${esc(c.id)}"><span>${String(i+1).padStart(2,"0")}</span><b>${esc(c.name)}</b><small>${esc(c.description||"Khám phá những câu chuyện thuộc danh mục này.")}</small></button>`).join(""):`<div class="category-empty"><span>01</span><b>Danh mục sẽ được cập nhật</b><small>Quản trị viên có thể tạo danh mục trong bảng điều khiển.</small></div>`;
    $("#year").textContent=new Date().getFullYear();
    $("#accountLabel").textContent=state.user?state.user.name:"Tài khoản";
  }

  function categoryName(id) { return state.data.categories.find(c=>c.id===id)?.name||"Chưa phân loại"; }

  function accountModal() {
    openModal(`<div class="eyebrow"><span class="eyebrow-line"></span> YOUR VTIZEN SPACE</div><h2 id="modalTitle">Tài khoản <em>của bạn</em></h2>
      <div class="tabs"><button class="tab active" data-auth="login">Đăng nhập</button><button class="tab" data-auth="register">Tạo tài khoản</button></div>
      <form class="form-stack" id="authForm"><label>Email<input name="email" type="email" required placeholder="you@example.com"></label><label>Mật khẩu<input name="password" type="password" minlength="6" required placeholder="Tối thiểu 6 ký tự"></label><div id="nameField" hidden><label>Tên hiển thị<input name="name" placeholder="Tên của bạn"></label></div><button class="button button-gold" type="submit" id="authSubmit">Đăng nhập ↗</button></form>
      <p class="tiny-note">Bản hiện tại lưu tài khoản trên trình duyệt đang sử dụng. Đây là bản chạy thử giao diện, chưa có xác thực máy chủ hoặc đồng bộ nhiều thiết bị.</p>`);
    let mode="login";
    $$("[data-auth]").forEach(b=>b.onclick=()=>{mode=b.dataset.auth;$$("[data-auth]").forEach(x=>x.classList.toggle("active",x===b));$("#nameField").hidden=mode!=="register";$("#authSubmit").textContent=mode==="login"?"Đăng nhập ↗":"Tạo tài khoản ↗";});
    $("#authForm").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),email=String(fd.get("email")).trim().toLowerCase(),password=String(fd.get("password"));let u=state.data.users.find(x=>x.email===email);
      if(mode==="register"){if(u)return toast("Email này đã được đăng ký.");u={email,password,name:String(fd.get("name")||"Thành viên").trim()||"Thành viên",created:Date.now()};state.data.users.push(u);save();}
      else if(!u||u.password!==password)return toast("Email hoặc mật khẩu chưa chính xác.");
      state.user={email:u.email,name:u.name};closeModal();render();toast("Xin chào "+u.name+"!");
    };
  }

  function storyModal(id) {
    const s=state.data.stories.find(x=>x.id===id);if(!s)return;
    state.currentStory=id;
    const chapters=(s.chapters||[]).slice().sort((a,b)=>a.number-b.number);
    openModal(`<div class="eyebrow"><span class="eyebrow-line"></span> STORY DETAILS</div><h2>${esc(s.title)}</h2><p>${esc(s.description||"Chưa có mô tả.")}</p><p class="story-tag">${esc(categoryName(s.category))} · ${chapters.length} chương</p>
      <h3 style="font:17px var(--serif);margin-top:25px">Danh sách chương</h3>
      ${chapters.length?chapters.map(ch=>`<div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #29251e;padding:13px 0"><span style="font-size:11px;color:#ccc">Chương ${ch.number}: ${esc(ch.title)}</span><button class="button-outline" data-play="${esc(ch.id)}">▶ Nghe</button></div>`).join(""):`<p>Truyện chưa có chương.</p>`}`,true);
    $$("[data-play]").forEach(b=>b.onclick=()=>playChapter(s.id,b.dataset.play));
  }

  function playChapter(storyId,chapterId) {
    const s=state.data.stories.find(x=>x.id===storyId),ch=s?.chapters?.find(x=>x.id===chapterId);
    if(!ch?.audio){toast("Chương này chưa có đường dẫn audio.");return;}
    let audio=$("#activeAudio");if(!audio){audio=document.createElement("audio");audio.id="activeAudio";audio.controls=true;audio.preload="none";document.body.appendChild(audio);}
    audio.src=ch.audio;audio.play().catch(()=>toast("Không thể phát audio. Hãy kiểm tra đường dẫn tệp."));
    let bar=$("#playerBar");if(!bar){bar=document.createElement("div");bar.id="playerBar";bar.className="player-bar";bar.innerHTML=`<div class="player-title" id="playerTitle"></div><audio id="playerAudio" controls></audio>`;document.body.appendChild(bar);}
    const p=$("#playerAudio");p.src=ch.audio;p.play().catch(()=>{});$("#playerTitle").innerHTML=`${esc(s.title)}<small>Chương ${ch.number}: ${esc(ch.title)}</small>`;bar.classList.add("visible");closeModal();
  }

  function adminLogin() {
    openModal(`<div class="eyebrow"><span class="eyebrow-line"></span> CONTROL ROOM</div><h2>Quản trị <em>VTIZEN</em></h2><p>Đây là khóa quản trị cục bộ cho bản demo trên trình duyệt. Hãy đổi mã trước khi sử dụng riêng tư.</p><form class="form-stack" id="adminLogin"><label>Mã quản trị<input name="pin" type="password" required placeholder="Nhập mã quản trị"></label><button class="button button-gold">Mở bảng điều khiển ↗</button></form><p class="tiny-note">Mã mặc định bản demo: <b>VTIZEN2026</b>. Không dùng cơ chế này cho dữ liệu thật hoặc website công khai.</p>`);
    $("#adminLogin").onsubmit=e=>{e.preventDefault();if(new FormData(e.currentTarget).get("pin")!=="VTIZEN2026")return toast("Mã quản trị không đúng.");adminDashboard();};
  }

  function adminDashboard() {
    openModal(`<div class="eyebrow"><span class="eyebrow-line"></span> VTIZEN AUDIO / ADMIN</div><h2>Bảng điều <em>khiển</em></h2><div class="admin-layout"><aside class="admin-side"><button class="active" data-admin-tab="stories">Quản lý truyện</button><button data-admin-tab="categories">Danh mục</button><button data-admin-tab="settings">Cài đặt</button></aside><div class="admin-main" id="adminMain"></div></div>`,true);
    $$("[data-admin-tab]").forEach(b=>b.onclick=()=>{state.adminTab=b.dataset.adminTab;$$("[data-admin-tab]").forEach(x=>x.classList.toggle("active",x===b));renderAdminTab();});
    renderAdminTab();
  }

  function renderAdminTab() {
    const main=$("#adminMain");if(!main)return;
    if(state.adminTab==="stories"){
      main.innerHTML=`<div class="admin-topline"><h3>Thư viện truyện</h3><button class="button button-gold" id="addStory">+ Thêm truyện</button></div>${state.data.stories.length?`<table class="data-table"><thead><tr><th>Tên truyện</th><th>Chương</th><th>Thao tác</th></tr></thead><tbody>${state.data.stories.map(s=>`<tr><td>${esc(s.title)}</td><td>${(s.chapters||[]).length}</td><td><button class="table-action" data-edit-story="${s.id}">Sửa</button><button class="table-action" data-delete-story="${s.id}">Xóa</button></td></tr>`).join("")}</tbody></table>`:`<p class="tiny-note">Chưa có truyện. Thêm truyện đầu tiên để hiển thị trên trang chủ.</p>`}`;
      $("#addStory").onclick=()=>storyForm();
      $$("[data-edit-story]").forEach(b=>b.onclick=()=>storyForm(b.dataset.editStory));
      $$("[data-delete-story]").forEach(b=>b.onclick=()=>{if(confirm("Xóa truyện này?")){state.data.stories=state.data.stories.filter(s=>s.id!==b.dataset.deleteStory);save();render();renderAdminTab();toast("Đã xóa truyện.");}});
    } else if(state.adminTab==="categories"){
      main.innerHTML=`<div class="admin-topline"><h3>Danh mục</h3><button class="button button-gold" id="addCategory">+ Thêm danh mục</button></div>${state.data.categories.length?`<table class="data-table"><tbody>${state.data.categories.map(c=>`<tr><td>${esc(c.name)}</td><td><button class="table-action" data-edit-cat="${c.id}">Sửa</button><button class="table-action" data-del-cat="${c.id}">Xóa</button></td></tr>`).join("")}</tbody></table>`:`<p class="tiny-note">Chưa có danh mục.</p>`}`;
      $("#addCategory").onclick=()=>categoryForm();
      $$("[data-edit-cat]").forEach(b=>b.onclick=()=>categoryForm(b.dataset.editCat));
      $$("[data-del-cat]").forEach(b=>b.onclick=()=>{if(confirm("Xóa danh mục? Truyện thuộc danh mục này sẽ chuyển về chưa phân loại.")){state.data.categories=state.data.categories.filter(c=>c.id!==b.dataset.delCat);state.data.stories.forEach(s=>{if(s.category===b.dataset.delCat)s.category="";});save();render();renderAdminTab();}});
    } else {
      main.innerHTML=`<h3 style="font:20px var(--serif);margin:0 0 15px">Cài đặt bản demo</h3><p class="tiny-note">Dữ liệu được lưu bằng localStorage trên trình duyệt hiện tại. Xóa dữ liệu trình duyệt có thể làm mất nội dung. Chưa có máy chủ, phân quyền bảo mật, thanh toán hoặc đồng bộ giữa người dùng.</p><button class="button-outline" id="exportData">Xuất bản sao dữ liệu JSON</button> <button class="button-outline" id="importData">Nhập dữ liệu JSON</button><input id="importFile" type="file" accept="application/json" hidden><p class="tiny-note" style="margin-top:18px">Để vận hành công khai: cần kết nối Supabase (Auth + Database + Storage), bật chính sách bảo mật RLS và thay đăng nhập demo bằng xác thực máy chủ.</p>`;
      $("#exportData").onclick=()=>{const blob=new Blob([JSON.stringify(state.data,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="vtizen-audio-backup.json";a.click();URL.revokeObjectURL(a.href);};
      $("#importData").onclick=()=>$("#importFile").click();
      $("#importFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!Array.isArray(d.stories)||!Array.isArray(d.categories))throw 0;state.data=d;save();render();renderAdminTab();toast("Đã nhập dữ liệu.");}catch{toast("Tệp JSON không hợp lệ.");}};
    }
  }

  function storyForm(id) {
    const old=state.data.stories.find(s=>s.id===id),s=old||{title:"",description:"",cover:"",category:"",chapters:[]};
    openModal(`<div class="eyebrow"><span class="eyebrow-line"></span> CONTENT MANAGEMENT</div><h2>${old?"Chỉnh sửa":"Thêm"} <em>truyện</em></h2><form class="form-stack" id="storyForm">
      <label>Tên truyện<input name="title" required value="${esc(s.title)}"></label><label>Mô tả<textarea name="description">${esc(s.description)}</textarea></label><label>Đường dẫn ảnh bìa<input name="cover" type="url" value="${esc(s.cover)}" placeholder="https://..."></label><label>Danh mục<select name="category"><option value="">Chưa phân loại</option>${state.data.categories.map(c=>`<option value="${esc(c.id)}" ${s.category===c.id?"selected":""}>${esc(c.name)}</option>`).join("")}</select></label>
      <div class="form-actions"><button class="button button-gold">Lưu truyện ↗</button><button type="button" class="button-outline" id="manageChapters" ${old?"":"disabled"}>Quản lý chương</button></div></form>`);
    $("#storyForm").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),obj={...s,title:String(fd.get("title")).trim(),description:String(fd.get("description")).trim(),cover:String(fd.get("cover")).trim(),category:String(fd.get("category")),id:old?s.id:slugId(),updated:Date.now()};if(old)Object.assign(old,obj);else state.data.stories.push(obj);save();render();toast("Đã lưu truyện.");adminDashboard();};
    if(old)$("#manageChapters").onclick=()=>chapterManager(old.id);
  }

  function chapterManager(id) {
    const s=state.data.stories.find(x=>x.id===id);if(!s)return;s.chapters=s.chapters||[];
    openModal(`<div class="eyebrow"><span class="eyebrow-line"></span> CHAPTER MANAGEMENT</div><h2>Chương <em>truyện</em></h2><p>${esc(s.title)}</p><div id="chapterList">${s.chapters.sort((a,b)=>a.number-b.number).map(ch=>`<div style="display:flex;justify-content:space-between;border-top:1px solid #29251e;padding:10px 0;font-size:10px"><span>Ch. ${ch.number} — ${esc(ch.title)}</span><button class="table-action" data-del-ch="${ch.id}">Xóa</button></div>`).join("")||'<p class="tiny-note">Chưa có chương.</p>'}</div><form class="form-stack" id="chapterForm" style="margin-top:18px"><label>Số chương<input name="number" type="number" min="1" required></label><label>Tên chương<input name="title" required></label><label>Đường dẫn audio (MP3/MP4 audio)<input name="audio" type="url" required placeholder="https://..."></label><button class="button button-gold">Thêm chương ↗</button></form><p class="tiny-note">Dùng đường dẫn tệp audio có quyền truy cập công khai. Bản demo chưa có chức năng tải tệp lên máy chủ.</p>`);
    $("#chapterForm").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget);s.chapters.push({id:slugId(),number:Number(fd.get("number")),title:String(fd.get("title")).trim(),audio:String(fd.get("audio")).trim()});save();chapterManager(id);};
    $$("[data-del-ch]").forEach(b=>b.onclick=()=>{s.chapters=s.chapters.filter(ch=>ch.id!==b.dataset.delCh);save();chapterManager(id);});
  }

  function categoryForm(id) {
    const old=state.data.categories.find(c=>c.id===id),c=old||{name:"",description:""};
    openModal(`<div class="eyebrow"><span class="eyebrow-line"></span> LIBRARY STRUCTURE</div><h2>Danh <em>mục</em></h2><form class="form-stack" id="categoryForm"><label>Tên danh mục<input name="name" required value="${esc(c.name)}"></label><label>Mô tả<textarea name="description">${esc(c.description)}</textarea></label><button class="button button-gold">Lưu danh mục ↗</button></form>`);
    $("#categoryForm").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),obj={id:old?old.id:slugId(),name:String(fd.get("name")).trim(),description:String(fd.get("description")).trim()};if(old)Object.assign(old,obj);else state.data.categories.push(obj);save();render();adminDashboard();toast("Đã lưu danh mục.");};
  }

  $("#modalClose").onclick=closeModal;$("#modalBackdrop").onclick=e=>{if(e.target===$("#modalBackdrop"))closeModal();};
  $("#accountOpen").onclick=accountModal;$("#membershipJoin").onclick=accountModal;$("#mobileAccount").onclick=accountModal;
  $("#adminOpen").onclick=adminLogin;$("#searchOpen").onclick=()=>{document.querySelector("#catalog").scrollIntoView({behavior:"smooth"});setTimeout(()=>$("#catalogSearch").focus(),450);};
  $("#catalogSearch").oninput=render;$("#sortSelect").onchange=render;
  $("#categoryFilters").onclick=e=>{const b=e.target.closest("[data-filter]");if(b){state.filter=b.dataset.filter;render();}};
  $("#categoryGrid").onclick=e=>{const b=e.target.closest("[data-filter]");if(b){state.filter=b.dataset.filter;render();document.querySelector("#catalog").scrollIntoView({behavior:"smooth"});}};
  $("#storyGrid").onclick=e=>{const card=e.target.closest("[data-story]");if(card)storyModal(card.dataset.story);};
  $("#menuButton").onclick=()=>$("#mobileMenu").classList.toggle("open");
  $$(".mobile-menu a").forEach(a=>a.onclick=()=>$("#mobileMenu").classList.remove("open"));
  $("#howItWorks").onclick=()=>openModal(`<div class="eyebrow"><span class="eyebrow-line"></span> LISTEN BEYOND</div><h2>Một trải nghiệm <em>đang chờ bạn.</em></h2><p>Khám phá thư viện, chọn một câu chuyện và mở từng chương để nghe. Khi thư viện được quản trị viên bổ sung nội dung, mọi truyện sẽ xuất hiện tự động tại trang này.</p><button class="button button-gold" id="goLibrary">Đến thư viện ↗</button>`);
  document.addEventListener("click",e=>{if(e.target.id==="goLibrary"){closeModal();document.querySelector("#catalog").scrollIntoView({behavior:"smooth"});}});
  render();
})();
