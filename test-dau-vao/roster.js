/* The entrance class has its own one-use credentials. Never link or replace a regular class account. */
(() => {
  'use strict';
  const sessions = new WeakMap();
  const THCS = 'nmThcsCoBan40V1', PRIMARY = 'nmTieuHoc20V1', PREFIX = 'nmPri_';
  const tests = new Map([
    [PRIMARY, {title:'Tiểu học', total:20}],
    [THCS, {title:'THCS', total:40}]
  ]);
  // Keep all existing IDs and scores intact. Only a new primary record uses the reserved prefix.
  const testId = s => s.id.startsWith(PREFIX) ? PRIMARY : THCS;
  window.nmTestRoster = async function (root, cid, aid = THCS, primaryReady = false, thcsReady = true) {
    sessions.get(root)?.();
    const ready = id => id === PRIMARY ? primaryReady : id === THCS && thcsReady;
    const initial = ready(aid) ? aid : primaryReady ? PRIMARY : THCS;
    const uid = auth?.currentUser?.uid;
    const allowed = () => {
      const c = getClass(cid);
      return !!uid && uid === auth?.currentUser?.uid && uid === cloud.user?.uid &&
        isAdmin() && nmIntakeName(c?.name) && tests.has(aid) && canManage(cid) &&
        !!catForProgram(c.program) && c.active && !c.archived;
    };
    if (!allowed()) { root.textContent = 'Chỉ quản trị viên được quản lý lớp Test đầu vào.'; return; }
    root.innerHTML = `
      <section class="panel nm-tr">
        <style>
          .nm-tr .nm-tr-row{display:flex;align-items:center;flex-wrap:wrap;gap:10px 18px;padding:14px 0;border-top:1px solid var(--line,#ddd)}
          .nm-tr .nm-tr-name{flex:1 1 160px;overflow-wrap:anywhere}
          .nm-tr .nm-tr-state{flex:1 1 140px}
          .nm-tr .nm-tr-actions{display:flex;flex-wrap:wrap;gap:8px}
          .nm-tr .nm-tr-invite{margin:16px 0;background:#faf6ec;padding:16px;border-radius:12px}
          .nm-tr .nm-tr-invite textarea{width:100%;resize:vertical;margin:8px 0;font:inherit;font-size:15px;padding:10px}
          .nm-tr [hidden]{display:none!important}
          @media print{.nm-tr{display:none!important}}
        </style>
        <h2>Học sinh lớp Test đầu vào</h2>
        <form autocomplete="off">
          <div class="form-grid">
            <label class="field">Bài test cần giao
              <select name="level" required>
                ${[...tests].map(([id,t]) => '<option value="'+id+'"'+(id===initial?' selected':'')+(ready(id)?'':' disabled')+'>'+t.title+' ('+t.total+' câu)'+(ready(id)?'':' – Chưa mở')+'</option>').join('')}
              </select>
            </label>
            <label class="field">Họ và tên học sinh<input name="studentName" maxlength="80" required></label>
            <label class="field">Số Zalo đăng ký<input name="zalo" type="tel" inputmode="tel" maxlength="24" required></label>
          </div>
          <p class="muted mini">${primaryReady || thcsReady ? 'Mỗi học sinh có một mã riêng. Khi đăng nhập, em sẽ thấy thông báo làm bài đúng cấp học đã chọn.' : 'Chưa có bài test nào đang mở. Hãy mở đề trước khi thêm học sinh.'}</p>
          <button type="submit" class="btn yellow">Thêm học sinh và cấp mã</button>
        </form>
        <p role="status" aria-live="polite"></p>
        <div class="nm-tr-invite" hidden></div>
        <div class="section-head"><h3>Danh sách lớp</h3><button type="button" class="btn light small" data-refresh>Làm mới</button></div>
        <div class="nm-tr-list">Đang tải danh sách…</div>
      </section>`;
    const host = root.querySelector('.nm-tr'), form = host.querySelector('form');
    const list = host.querySelector('.nm-tr-list'), invite = host.querySelector('.nm-tr-invite');
    const note = host.querySelector('[role=status]'), refreshButton = host.querySelector('[data-refresh]');
    let rows = [], busy = false, retired = false;
    const visible = () => !retired && host.isConnected && root.contains(host) && allowed();
    const stop = () => { retired = true; host.remove(); };
    sessions.set(root, stop);
    const resetInvite = () => { invite.hidden = true; invite.replaceChildren(); };
    const showCode = (s, code) => {
      if (!visible()) return;
      const url = new URL(location.pathname, location.origin);
      url.searchParams.set('class', cid);
      const t = tests.get(testId(s));
      const msg = ['Học tiếng Anh cùng cô Ngọc Minh', 'Lớp Test đầu vào • Bài test '+t.title+' ('+t.total+' câu)',
        'Học sinh: ' + s.name, 'Số Zalo: ' + s.zalo, 'Mã kích hoạt một lần: ' + code, url.href,
        'Em đăng nhập bằng số Zalo và mã trên, rồi mở thông báo Bài Test đầu vào. Khi đã bắt đầu, em không chuyển tab hoặc rời ứng dụng vì bài sẽ bị khóa.'].join('\n');
      invite.innerHTML = '<strong>Gửi riêng mã này cho '+esc(s.name)+'</strong><textarea readonly rows="8" aria-label="Tin nhắn kích hoạt"></textarea><div class="nm-tr-actions"><button type="button" class="btn yellow small">Sao chép tin nhắn</button><button type="button" class="btn light small">Ẩn mã</button></div>';
      invite.querySelector('textarea').value = msg;
      const buttons = invite.querySelectorAll('button');
      buttons[0].onclick = () => { if (visible()) void copyPrivate(msg, 'tin nhắn kích hoạt'); };
      buttons[1].onclick = resetInvite;
      invite.hidden = false;
    };
    const fetchRoster = async () => (await api.getDocsFromServer(rosterRef(cid))).docs
      .map(d => ({...d.data(), id:d.id})).filter(s => !s.archived).sort(compareStudents);
    async function refresh() {
      const byId = snap => new Map(snap.docs.map(d => [d.id, d.data()]));
      const roster = await fetchRoster();
      if (!visible()) return;
      const states = new Map(await Promise.all([...new Set(roster.map(testId))].map(async id => {
        const [aa,rr] = await Promise.all(['attempts','results'].map(k =>
          api.getDocsFromServer(api.collection(db,'classes',cid,'assignments',id,k)).then(byId)));
        return [id,{aa,rr}];
      })));
      if (!visible()) return;
      rows = roster;
      host.querySelector('h3').textContent = 'Danh sách lớp ('+rows.length+')';
      list.innerHTML = rows.map((s, i) => {
        const id = testId(s), t = tests.get(id), {aa,rr} = states.get(id);
        const r = rr.get(s.id), a = aa.get(s.id);
        const state = r ? 'Đã nộp · Máy chấm '+r.score+'/'+t.total :
          ({locked:'Đã khóa',inProgress:'Đang làm bài',submitted:'Đã nộp',ready:'Đã mở lại'})[a?.status]
          || (!s.active ? 'Tạm dừng' : !ready(id) ? 'Đề chưa mở' : (s.accessId||s.accountId) ? 'Đã giao · Chưa làm' : 'Chưa cấp mã');
        const canIssue = ready(id) && s.active && !s.accountId && !['inProgress','submitted'].includes(a?.status) && !r;
        return '<div class="nm-tr-row"><div class="nm-tr-name"><strong>'+esc(s.name)+'</strong><br><span class="muted mini">'+esc(s.zalo)+'</span></div><span class="nm-tr-state"><strong>'+t.title+'</strong><br>'+esc(state)+'</span><div class="nm-tr-actions">'+
          (canIssue ? '<button type="button" class="btn light small" data-code="'+i+'">'+(s.accessId?'Cấp lại mã':'Cấp mã')+'</button>' : '')+
          '<button type="button" class="btn danger small" data-remove="'+i+'">Gỡ khỏi lớp</button></div></div>';
      }).join('') || '<p class="muted">Chưa có học sinh trong lớp.</p>';
    }
    function unchanged(doc, s) {
      const d = doc.data();
      return visible() && doc.exists() && !d.accountId && !d.archived && d.name === s.name &&
        d.zalo === s.zalo && (d.accessId || '') === (s.accessId || '');
    }
    // Invite validation checks the pre-existing roster via get(), not getAfter().
    // If stage two fails, the saved pupil remains visible with a retry action.
    async function issue(s) {
      const id = testId(s);
      if (!visible() || !ready(id)) return;
      const code = randomCode(), hash = await accessHash(s.zalo, code);
      const ref = studentRef(cid, s.id), target = inviteRef(hash);
      await api.runTransaction(db, async tx => {
        const [pupil, collision, attempt, result] = await Promise.all([
          tx.get(ref), tx.get(target), tx.get(attRef(cid, id, s.id)), tx.get(resultRef(cid, id, s.id))]);
        if (!unchanged(pupil,s) || !pupil.data().active || collision.exists() ||
          ['inProgress','submitted'].includes(attempt.data()?.status) || result.exists()) throw Error('changed');
        tx.set(target, {classId:cid, studentId:s.id, name:s.name, className:getClass(cid).name, cat:catForProgram(getClass(cid).program), active:true});
        tx.update(ref, {accessId:hash});
      });
      if (visible()) { note.textContent = 'Đã cấp mã riêng gồm 9 chữ số.'; showCode(s,code); }
    }
    async function run(fn) {
      if (busy || !visible()) return;
      busy = true;
      host.querySelectorAll('form button,form select,[data-refresh],.nm-tr-list button').forEach(b => b.disabled = true);
      note.textContent = '';
      try {
        if (fn) await fn();
      } catch (err) {
        if (visible()) note.textContent = err.message === 'changed' ?
          'Hồ sơ đã thay đổi hoặc bài đã bắt đầu. Hãy kiểm tra lại danh sách.' :
          'Chưa hoàn tất. Hãy kiểm tra danh sách và bấm Cấp mã nếu đã có tên học sinh.';
      }
      if (visible()) try { await refresh(); }
      catch (_) { list.textContent = 'Không tải được danh sách. Hãy bấm Làm mới.'; }
      busy = false;
      if (visible()) {
        host.querySelectorAll('form button,form select,[data-refresh],.nm-tr-list button').forEach(b => b.disabled = false);
        if (!thcsReady && !primaryReady) form.querySelector('button').disabled = true;
      }
      else stop();
    }
    form.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(form), name = studentDisplayName(f.get('studentName')), zalo = phoneKey(f.get('zalo'));
      const level = f.get('level') ?? initial;
      if (!ready(level)) { note.textContent = 'Vui lòng chọn một bài test đang mở.'; return; }
      if (!name || !/^\d{8,15}$/.test(zalo)) { note.textContent = 'Kiểm tra họ tên và số Zalo.'; return; }
      void run(async () => {
        const roster = await fetchRoster();
        if (!visible()) return;
        if (roster.some(s => studentNameKey(s.name) === studentNameKey(name) && phoneKey(s.zalo) === zalo)) {
          note.textContent = 'Học sinh này đã có trong lớp.'; return;
        }
        resetInvite();
        const ref = level === PRIMARY ? api.doc(rosterRef(cid), PREFIX + api.doc(rosterRef(cid)).id) : api.doc(rosterRef(cid));
        const s = {name,zalo,parentName:'',parentEmail:'',consent:false,active:true,archived:false,accessId:'',accountId:''};
        await api.setDoc(ref, s);
        if (!visible()) return;
        form.reset();
        form.querySelector('select').value = level;
        await issue({...s,id:ref.id});
      });
    };
    list.onclick = e => {
      const b = e.target.closest('button');
      if (!b || busy || !visible()) return;
      const remove = b.hasAttribute('data-remove'), s = rows[Number(remove ? b.dataset.remove : b.dataset.code)];
      if (!s || !validId(s.id)) return;
      if (s.accountId && !remove) { note.textContent = 'Hồ sơ đã liên kết với tài khoản khác. Hãy kiểm tra quyền trước khi gỡ.'; return; }
      if (remove && !confirm('Gỡ '+s.name+' khỏi lớp Test đầu vào? Em sẽ mất quyền làm bài. Kết quả đã nộp và các lớp khác vẫn được giữ.')) return;
      if (!remove && s.accessId && !confirm('Cấp lại mã Test đầu vào cho '+s.name+'? Mã và phiên đăng nhập cũ của lớp này sẽ hết hiệu lực.')) return;
      void run(async () => {
        resetInvite();
        if (!remove) return issue(s);
        if(s.accountId){
          await deleteClassStudent(cid,s.id);
          if(visible())note.textContent='Đã gỡ học sinh khỏi lớp Test đầu vào. Các lớp khác và kết quả vẫn được giữ.';
          return;
        }
        const ref = studentRef(cid,s.id);
        await api.runTransaction(db, async tx => {
          if (!unchanged(await tx.get(ref),s)) throw Error('changed');
          tx.delete(ref);
        });
        if (visible()) note.textContent = 'Đã gỡ học sinh khỏi lớp. Kết quả đã nộp vẫn được giữ.';
      });
    };
    refreshButton.onclick = () => run();
    await run();
  };
})();
