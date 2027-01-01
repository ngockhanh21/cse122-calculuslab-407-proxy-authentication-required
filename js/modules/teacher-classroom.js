(function () {
  const C = CLClassroom, U = CLClassUI;
  const { el, field, button, actions, block } = U;
  const PLAIN_SUP = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','−':'⁻','=':'⁼','(':'⁽',')':'⁾','n':'ⁿ','i':'ⁱ','a':'ᵃ','b':'ᵇ','c':'ᶜ','d':'ᵈ','e':'ᵉ','f':'ᶠ','g':'ᵍ','h':'ʰ','j':'ʲ','k':'ᵏ','l':'ˡ','m':'ᵐ','o':'ᵒ','p':'ᵖ','r':'ʳ','s':'ˢ','t':'ᵗ','u':'ᵘ','v':'ᵛ','w':'ʷ','x':'ˣ','y':'ʸ','z':'ᶻ'};
  const PLAIN_SUB = {'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','+':'₊','-':'₋','−':'₋','=':'₌','(':'₍',')':'₎','a':'ₐ','e':'ₑ','h':'ₕ','i':'ᵢ','j':'ⱼ','k':'ₖ','l':'ₗ','m':'ₘ','n':'ₙ','o':'ₒ','p':'ₚ','r':'ᵣ','s':'ₛ','t':'ₜ','u':'ᵤ','v':'ᵥ','x':'ₓ'};
  const PLAIN_WORDS = new Set(['sin','cos','tan','cot','sec','csc','arcsin','arccos','arctan','sinh','cosh','tanh','coth','ln','log','lg','lim','max','min','sup','inf','det','gcd','exp','deg','arg','mod','Pr']);
  const PLAIN_SYMBOLS = {
    pi:'π', infty:'∞', int:'∫', iint:'∬', iiint:'∭', oint:'∮', sum:'∑', prod:'∏',
    to:'→', rightarrow:'→', leftarrow:'←', Rightarrow:'⇒', Leftarrow:'⇐', leftrightarrow:'↔', mapsto:'↦',
    cdot:'·', times:'×', div:'÷', pm:'±', mp:'∓', ast:'*', le:'≤', leq:'≤', ge:'≥', geq:'≥', ne:'≠', neq:'≠', approx:'≈', equiv:'≡', sim:'∼', propto:'∝',
    alpha:'α', beta:'β', gamma:'γ', delta:'δ', epsilon:'ε', varepsilon:'ε', zeta:'ζ', eta:'η', theta:'θ', vartheta:'θ', iota:'ι', kappa:'κ', lambda:'λ', mu:'μ', nu:'ν', xi:'ξ', rho:'ρ', sigma:'σ', tau:'τ', upsilon:'υ', phi:'φ', varphi:'φ', chi:'χ', psi:'ψ', omega:'ω',
    Gamma:'Γ', Delta:'Δ', Theta:'Θ', Lambda:'Λ', Xi:'Ξ', Pi:'Π', Sigma:'Σ', Phi:'Φ', Psi:'Ψ', Omega:'Ω',
    ldots:'…', dots:'…', cdots:'⋯', vdots:'⋮', ddots:'⋱',
    partial:'∂', nabla:'∇', forall:'∀', exists:'∃', in:'∈', notin:'∉', subset:'⊂', subseteq:'⊆', cup:'∪', cap:'∩', emptyset:'∅', varnothing:'∅',
    angle:'∠', perp:'⊥', parallel:'∥', triangle:'△', circ:'∘',
    quad:' ', qquad:'  ', left:'', right:'', big:'', Big:'', bigg:'', Bigg:'', bigl:'', bigr:'', Bigl:'', Bigr:'', middle:'', displaystyle:'', textstyle:'', limits:'', nolimits:''
  };
  function plainScript(value, table) {
    const chars = Array.from(value);
    return chars.every(ch => Object.prototype.hasOwnProperty.call(table, ch)) ? chars.map(ch => table[ch]).join('') : null;
  }
  function plainMath(value) {
    let text = String(value == null ? '' : value);
    text = text.replace(/\$\$?/g, '').replace(/\\[()[\]]/g, '');
    for (let i = 0; i < 6; i++) {
      const next = text
        .replace(/\^\s*\{([^{}]*)\}/g, (m, a) => plainScript(a, PLAIN_SUP) ?? ('^(' + a + ')'))
        .replace(/_\s*\{([^{}]*)\}/g, (m, a) => plainScript(a, PLAIN_SUB) ?? ('_(' + a + ')'))
        .replace(/\^([A-Za-z0-9+\-=])/g, (m, a) => plainScript(a, PLAIN_SUP) ?? ('^' + a))
        .replace(/_([A-Za-z0-9+\-=])/g, (m, a) => plainScript(a, PLAIN_SUB) ?? ('_' + a));
      if (next === text) break;
      text = next;
    }
    for (let i = 0; i < 6; i++) {
      const next = text
        .replace(/\\sqrt\s*(?:\[([^\[\]]*)\])?\s*\{([^{}]*)\}/g, (m, n, a) => (n ? (plainScript(n, PLAIN_SUP) ?? ('^(' + n + ')')) : '') + '√(' + a + ')')
        .replace(/\\(?:d|t)?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (m, a, b) => (/^[A-Za-z0-9.]+$/.test(a) && /^[A-Za-z0-9.]+$/.test(b) ? a + '/' + b : '(' + a + ')/(' + b + ')'))
        .replace(/\\(?:text|textrm|textbf|textit|textnormal|mathrm|mathbf|mathit|mathbb|mathcal|operatorname|overline|underline|widehat|widetilde|vec|hat|bar|tilde|dot|ddot|mbox|hbox)\s*\{([^{}]*)\}/g, '$1');
      if (next === text) break;
      text = next;
    }
    text = text.replace(/\\([A-Za-z]+)/g, (m, name) => Object.prototype.hasOwnProperty.call(PLAIN_SYMBOLS, name) ? PLAIN_SYMBOLS[name] : name);
    text = text.replace(/\\([,;:! ])/g, ' ').replace(/\\\\/g, ' ').replace(/\\/g, '');
    return text.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
  }
  const settings = {
    classLectures: ['bài giảng', { body:'', summary:'', graphs:[], attachments:[] }],
    assignments: ['bài tập', { instructions:'', maxScore:10, maxFileSizeMb:10, solutionVisibility:'on_click', solutionSteps:[], allowedExtensions:CLFileVault.defaults, graphs:[], attachments:[] }],
    exams: ['đề kiểm tra', { description:'', durationMinutes:30, maxAttempts:1, showResultMode:'immediate_with_key', passScore:5, questions:[] }]
  };
  function graphs(host, list) {
    const section = el('div', null, { class:'cl-subsection' }); host.append(section);
    function draw() {
      section.replaceChildren(el('h3','Đồ thị minh họa'));
      for (const graph of list) {
        const box = el('div', null, { class:'cl-subsection' }); section.append(box);
        const title = field(box,'Tên đồ thị',graph.title);
        const mode = field(box,'Chiều',graph.mode,{choices:[['2d','2D'],['3d','3D']]});
        const expr = field(box,'Biểu thức',graph.expr);
        CLMathToolbar.mount(expr,{graph:true,apply:preview});
        const note = field(box,'Chú thích',graph.note,{area:true,math:true});
        const bounds = field(box,'Giới hạn xMin, xMax, yMin, yMax',Object.values(graph.bounds || {}).join(', '));
        const output = el('div');
        function sync() {
          const values = bounds.value.split(',').map(Number);
          graph.bounds = values.length === 4 && values.every(Number.isFinite) && values[0]<values[1] && values[2]<values[3] ? Object.fromEntries(['xMin','xMax','yMin','yMax'].map((key,i) => [key,values[i]])) : {};
          Object.assign(graph,{ title:title.value,mode:mode.value,expr:expr.value,note:note.value });
        }
        function preview() { sync(); output.replaceChildren(); U.graphPanel(output,graph); }
        box.addEventListener('input',sync);
        actions(box,button('Xem thử đồ thị',preview),button('Gỡ đồ thị',() => { list.splice(list.indexOf(graph),1); draw(); }));
        box.append(output);
      }
      section.append(button('+ Thêm đồ thị minh họa',() => { list.push({id:C.id('graph'),mode:'2d',expr:'sin(x)',title:'',note:''}); draw(); }));
    }
    draw();
  }
  function questions(host, list) {
    const area = el('div', null, { class:'cl-subsection' }); host.append(area);
    function draw() {
      area.replaceChildren(el('h3','Câu hỏi · Tổng điểm: ' + list.reduce((s,q) => s+Number(q.points || 0),0)));
      list.forEach((q,index) => {
        const box = el('div',null,{class:'cl-subsection'}); area.append(box);
        box.append(el('h4','Câu ' + (index+1)));
        field(box,'Nội dung',q.prompt,{area:true,math:true}).oninput = e => q.prompt=e.target.value;
        'ABCD'.split('').forEach((letter,i) => field(box,'Đáp án ' + letter,q.options[i],{math:true}).oninput = e => q.options[i]=e.target.value);
        field(box,'Đáp án đúng',q.correctIndex,{choices:'ABCD'.split('').map((s,i)=>[i,s])}).onchange = e => q.correctIndex=Number(e.target.value);
        field(box,'Điểm câu hỏi',q.points,{type:'number',min:.01,step:'any'}).oninput = e => q.points=Number(e.target.value);
        field(box,'Giải thích',q.explanation,{area:true,math:true}).oninput = e => q.explanation=e.target.value;
        const shift = offset => { if (list[index+offset]) { [list[index],list[index+offset]]=[list[index+offset],list[index]]; draw(); } };
        actions(box,button('↑',() => shift(-1)),button('↓',() => shift(1)),button('Nhân bản câu',() => { list.splice(index+1,0,{...q,options:[...q.options],id:C.id('q')}); draw(); }),button('Xóa câu',() => { list.splice(index,1); draw(); }));
      });
      const bank = C.rows('questionBank').filter(q => q.options?.length===4 && Number.isInteger(q.correctIndex) && (q.courseId ? CLAPI.canManageCourse(q.courseId) : CL_AUTH.currentUser().role === 'admin'));
      const pick = field(area,'Ngân hàng câu hỏi','',{choices:[['','Chọn câu'],...bank.map(q => { const label = plainMath(q.content); return [q.id, label.length > 90 ? label.slice(0,88).trimEnd() + '…' : label]; })]});
      actions(area,button('+ Thêm câu hỏi',() => { list.push({id:C.id('q'),prompt:'',options:['','','',''],correctIndex:0,points:1,explanation:''}); draw(); }),button('Nhập câu đã chọn',() => {
        const q=bank.find(row => row.id===pick.value); if (!q) return;
        list.push({...q,id:C.id('q'),prompt:q.content,options:[...q.options]}); draw();
      }));
    }
    draw();
  }
  function studio(root, name) {
    const [noun, defaults] = settings[name];
    const [left,right] = U.columns(root);
    const courses = CLAPI.coursesForCurrentInstructor().filter(row => CLStore.isActiveCourse(row.id) && row.status !== 'archived');
    const courseOptions = courses.map(row => [row.id,row.title]);
    const search = field(left,'Tìm tiêu đề','');
    const filter = field(left,'Khóa học','',{choices:[['','Tất cả'],...courseOptions]});
    const state = field(left,'Trạng thái','',{choices:[['','Tất cả'],['draft','Bản nháp'],['published','Đã đăng']]});
    const nav = el('div',null,{class:'cl-select'}); left.append(nav);
    let current;
    function list() {
      const rows = C.rows(name).filter(row => CLStore.isActiveCourse(row.courseId) && CLAPI.canManageCourse(row.courseId) && (!filter.value || filter.value===row.courseId) && (!state.value || state.value===row.status) && row.title.toLowerCase().includes(search.value.toLowerCase()));
      nav.replaceChildren(...rows.map(row => {
        const submissions = name==='assignments' ? C.rows('assignmentSubmissions').filter(s=>s.assignmentId===row.id) : [];
        const b=button(row.title + ' · ' + U.courseName(row.courseId) + ' · ' + (row.status==='published'?'Đã đăng':'Bản nháp') + (submissions.length ? ` · ${submissions.length} đã nộp / ${submissions.filter(s=>s.status!=='graded').length} chờ chấm` : ''),() => edit(row));
        b.setAttribute('aria-current',row.id===current?.id); return b;
      }));
      const add=button('+ Tạo ' + noun + ' mới',async () => {
        const courseId=filter.value || courses[0]?.id;
        if (!courseId) throw new Error('Bạn chưa được phân công khóa học.');
        const created=await C.saveContent(name,{...defaults,courseId,title:'Bản nháp mới'},'draft'); state.value=''; search.value=''; edit(created);
      },'primary'); nav.append(add);
    }
    function edit(record) {
      current=record; list(); right.replaceChildren();
      if (!record) { right.append(el('h2','Không gian soạn thảo'),el('p','Chọn một mục hoặc tạo ' + noun + ' mới.')); return; }
      const data=JSON.parse(JSON.stringify(record));
      right.append(el('h2','Soạn ' + noun));
      const title=field(right,'Tiêu đề',data.title);
      const course=field(right,'Khóa học',data.courseId,{choices:courseOptions});
      let chapter;
      if (name==='classLectures') {
        chapter=field(right,'Chương','',{choices:[]});
        const update=()=>{ chapter.replaceChildren(new Option('Không chọn chương','')); C.rows('chapters').filter(row=>row.courseId===course.value).sort((a,b)=>(a.orderIndex||a.order)-(b.orderIndex||b.order)).forEach(ch=>chapter.add(new Option(ch.title,ch.id))); chapter.value=data.chapterId||''; };
        course.onchange=update; update();
      }
      const bodyKey={classLectures:'body',assignments:'instructions',exams:'description'}[name];
      const summary=name==='classLectures' ? field(right,'Tóm tắt',data.summary) : null;
      const body=field(right,name==='assignments'?'Đề bài':'Nội dung',data[bodyKey],{area:true,math:true});
      const preview=el('div',null,{class:'cl-subsection',hidden:''}); right.append(preview);
      function showPreview() {
        preview.replaceChildren(el('h3',title.value),block(body.value));
        if (name==='exams') for (const q of data.questions || []) preview.append(block(q.prompt),...q.options.map((option,i)=>block('ABCD'[i]+'. '+option)));
        if (preview.querySelector('.math-fallback')) preview.append(el('p','Có công thức cần kiểm tra cú pháp.'));
      }
      body.addEventListener('input',()=>{if (!preview.hidden) showPreview();});
      actions(right,button('Soạn / Xem trước',()=>{preview.hidden=!preview.hidden;if(!preview.hidden)showPreview();}),button('Xem trước như sinh viên',()=>{preview.hidden=false;showPreview();preview.scrollIntoView({block:'nearest'});}));
      let syncExtra=()=>{}, clean=()=>Promise.resolve();
      if (name!=='exams') {
        data.graphs ||= []; data.attachments ||= [];
        graphs(right,data.graphs); clean=U.upload(right,data.attachments);
      }
      if (name==='assignments') {
        const due=field(right,'Hạn nộp',U.localDate(data.dueAt),{type:'datetime-local'});
        const max=field(right,'Điểm tối đa',data.maxScore,{type:'number',min:.1,step:'any'});
        const size=field(right,'Dung lượng tối đa (MB)',data.maxFileSizeMb,{type:'number',min:1,step:'any'});
        const ext=field(right,'Đuôi tệp (phân cách bằng dấu phẩy)',(data.allowedExtensions || CLFileVault.defaults).join(', '));
        const late=field(right,'Cho phép nộp muộn',data.allowLate,{type:'checkbox'});
        const visibility=field(right,'Quyền xem lời giải',data.solutionVisibility,{choices:[['on_click','Khi bấm xem'],['after_submit','Sau khi nộp'],['hidden','Ẩn']]});
        const steps=field(right,'Lời giải (ngăn các bước bằng một dòng trống)',(data.solutionSteps || []).map(s=>typeof s==='string'?s:[s.title,s.formula,s.body||s.text].filter(Boolean).join('\n')).join('\n\n'),{area:true,math:true});
        syncExtra=()=>Object.assign(data,{dueAt:U.iso(due),maxScore:Number(max.value),maxFileSizeMb:Number(size.value),allowedExtensions:ext.value.toLowerCase().split(',').map(s=>s.trim()).filter(Boolean),allowLate:late.checked,solutionVisibility:visibility.value,solutionSteps:steps.value.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean)});
        if (record.status==='published') right.append(U.link('Chấm bài tập','grading.html?assignmentId='+encodeURIComponent(record.id)));
      }
      if (name==='exams') {
        const duration=field(right,'Thời lượng (phút)',data.durationMinutes,{type:'number',min:1});
        actions(right,...[15,30,45,60,90].map(value=>button(value+' phút',()=>duration.value=value)));
        const attempts=field(right,'Số lượt làm tối đa',data.maxAttempts,{type:'number',min:1});
        const pass=field(right,'Điểm đạt',data.passScore,{type:'number',min:0,step:'any'});
        const opens=field(right,'Mở lúc',U.localDate(data.openAt),{type:'datetime-local'});
        const closes=field(right,'Đóng lúc',U.localDate(data.closeAt),{type:'datetime-local'});
        const shuffle=field(right,'Trộn câu hỏi',data.shuffleQuestions,{type:'checkbox'});
        const mode=field(right,'Công bố kết quả',data.showResultMode,{choices:[['immediate_with_key','Điểm và đáp án'],['score_only','Chỉ điểm'],['after_close','Sau khi đóng đề']]});
        data.questions ||= []; questions(right,data.questions);
        syncExtra=()=>Object.assign(data,{durationMinutes:Number(duration.value),maxAttempts:Number(attempts.value),passScore:Number(pass.value),openAt:U.iso(opens),closeAt:U.iso(closes),shuffleQuestions:shuffle.checked,showResultMode:mode.value});
        const results=el('details'); results.append(el('summary','Kết quả & phân tích đề'));
        const completed=C.rows('examAttempts').filter(row=>row.examId===record.id && row.autoGraded);
        for (const row of completed) results.append(el('p',(C.find('accounts',row.studentId)?.name || row.studentId)+' · '+row.score+'/'+row.maxScore));
        data.questions.forEach((q,i)=>results.append(el('p','Câu '+(i+1)+': '+completed.filter(a=>a.answers[q.id]===q.correctIndex).length+'/'+completed.length+' đúng')));
        right.append(results);
      }
      async function save(status) {
        syncExtra(); Object.assign(data,{title:title.value,courseId:course.value,[bodyKey]:body.value});
        if (chapter) data.chapterId=chapter.value;
        if (summary) data.summary=summary.value;
        const next=await C.saveContent(name,data,status); await clean(); edit(next); U.status(status==='published'?'Đã đăng học liệu.':'Đã lưu bản nháp.');
      }
      actions(right,button(record.status==='published'?'Cập nhật':'Lưu nháp',()=>save(record.status==='published'?'published':'draft'),'primary'),button(record.status==='published'?'Gỡ đăng':'Đăng cho sinh viên',()=>save(record.status==='published'?'draft':'published')),button('Nhân bản',async()=>edit(await C.saveContent(name,{...data,id:null,title:data.title+' (bản sao)'},'draft'))),button('Xóa '+noun,async()=>{if(confirm('Xóa học liệu này?')){await C.removeContent(name,record);edit(null);}}));
    }
    search.oninput=filter.onchange=state.onchange=list; edit(null);
    // Làm mới danh sách học liệu khi bấm dải nhắc "Có nội dung mới" (không đụng form đang soạn).
    return () => list();
  }
  function grading(root) {
    const [tasks,people,editor]=U.columns(root,true);
    const tasksList=el('div',null,{class:'cl-select'});
    tasks.append(el('h2','Bài tập'),tasksList);
    let selected=new URLSearchParams(location.search).get('assignmentId'), selectedWork;
    function render() {
      tasks.replaceChildren(el('h2','Bài tập'),tasksList);
      tasksList.replaceChildren();
      const available=C.rows('assignments').filter(row=>CLAPI.canManageCourse(row.courseId)&&row.authorId);
      for (const row of available) {
        const entries=C.rows('assignmentSubmissions').filter(item=>item.assignmentId===row.id);
        const item=button(row.title+' · '+entries.length+' đã nộp · '+entries.filter(a=>a.status!=='graded').length+' chưa chấm',()=>{selected=row.id;selectedWork=null;render();});
        item.setAttribute('aria-current',row.id===selected?'true':'false');
        tasksList.append(item);
      }
      people.replaceChildren(el('h2','Bài nộp')); editor.replaceChildren(el('p','Chọn bài nộp để xem và chấm.'));
      const task=available.find(row=>row.id===selected);
      if (!task) return;
      const entries=C.rows('assignmentSubmissions').filter(row=>row.assignmentId===task.id);
      people.append(el('p','Đã chấm '+entries.filter(row=>row.status==='graded').length+'/'+entries.length));
      const search=field(people,'Tên hoặc mã sinh viên','');
      const filter=field(people,'Trạng thái','',{choices:[['','Tất cả'],['pending','Chưa chấm'],['graded','Đã chấm'],['late','Nộp muộn']]});
      const sort=field(people,'Sắp xếp','date',{choices:[['date','Thời gian nộp'],['name','Tên sinh viên']]});
      const nav=el('div',null,{class:'cl-select'}); people.append(nav);
      function draw() {
        const list=entries.filter(row=>(row.studentName+' '+(C.find('accounts',row.studentId)?.studentCode||'')).toLowerCase().includes(search.value.toLowerCase()) && (!filter.value || (filter.value==='pending'?row.status!=='graded':filter.value==='late'?(row.late||row.status==='late'):row.status==='graded'))).sort((a,b)=>sort.value==='name'?a.studentName.localeCompare(b.studentName,'vi'):b.submittedAt.localeCompare(a.submittedAt));
        nav.replaceChildren(...list.map(row=>button(row.studentName+' · '+(row.status==='graded'?'Đã chấm':row.late?'Muộn':'Chờ chấm'),()=>show(row))));
        if (!list.length) nav.append(el('p','Không có bài nộp phù hợp.'));
      }
      function show(row) {
        selectedWork=row.id;
        editor.replaceChildren(el('h2',row.studentName),el('p',U.date(row.submittedAt)+(row.late?' · Nộp muộn':'')),block(row.note));
        U.filesPanel(editor,()=>row.files || []);
        const score=field(editor,'Điểm / '+task.maxScore,row.score,{type:'number',min:0,max:task.maxScore,step:'any'});
        const feedback=field(editor,'Nhận xét',row.feedback,{area:true,math:true});
        actions(editor,...['Tốt','Thiếu điều kiện xác định','Nhầm dấu cận','Cần trình bày rõ bước'].map(text=>button(text,()=>feedback.value+=(feedback.value?'\n':'')+text)));
        editor.append(button('Lưu điểm & Chuyển bài kế tiếp',async()=>{
          await C.grade(row.id,score.valueAsNumber,feedback.value);
          selectedWork=entries.find(a=>a.id!==row.id&&a.status!=='graded')?.id; render(); U.status('Đã lưu điểm và gửi thông báo.');
        },'primary'));
      }
      search.oninput=filter.onchange=sort.onchange=draw; draw();
      const active=entries.find(row=>row.id===selectedWork); if(active)show(active);
    }
    render();
    return render;
  }
  function teacher(root) {
    const [links,inbox] = U.columns(root);
    const scope=row=>CLStore.isActiveCourse(row.courseId)&&CLAPI.canManageCourse(row.courseId);
    const questions=C.rows('lectureQuestions').filter(scope);
    const assignmentIds=new Set(C.rows('assignments').filter(scope).map(row=>row.id));
    links.append(el('h2','Việc cần làm'),el('p',C.rows('assignmentSubmissions').filter(row=>assignmentIds.has(row.assignmentId)&&row.status!=='graded').length+' bài chờ chấm'),el('p',questions.filter(row=>!row.answer).length+' câu hỏi chưa trả lời'),el('p',['classLectures','assignments','exams'].flatMap(C.rows).filter(row=>scope(row)&&row.status==='draft').length+' bản nháp'));
    actions(links,U.link('Chấm bài','grading.html'),U.link('Thống kê & cảnh báo','class-stats.html'),U.link('Soạn bài giảng','lesson-editor.html'));
    links.append(U.link('Biên tập 16 bài giáo trình','curriculum-editor.html'));
    inbox.append(el('h2','Hộp thư hỏi đáp'));
    if (!questions.length) inbox.append(el('p','Chưa có câu hỏi.'));
    for (const row of questions) {
      const group=el('div',null,{class:'cl-subsection'}); inbox.append(group);
      group.append(el('h3',row.studentName+' · '+(C.find('classLectures',row.lectureId)?.title||U.courseName(row.courseId))),block(row.question));
      const reply=field(group,'Trả lời',row.answer,{area:true,math:true});
      group.append(button('Gửi trả lời',async()=>{await C.reply(row.id,reply.value);U.status('Đã gửi câu trả lời.');},'primary'));
    }
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const page=document.body.dataset.classPage;
    U.boot(['teacher','admin'],page==='grading'?grading:page==='teacher'?teacher:root=>studio(root,page));
  });
})();
