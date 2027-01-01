(function () {
  const C = CLClassroom, U = CLClassUI, R = CLReports;
  const { el, field, button, actions } = U;
  const roles = [['student','Sinh viên'],['teacher','Giảng viên'],['admin','Quản trị viên']];
  const states = [['pending','Chờ duyệt'],['active','Hoạt động'],['suspended','Tạm khóa'],['cancelled','Đã hủy']];
  const active = row => ['active','approved'].includes(row.status);
  function supabaseSource() {
    const state=CLModules.dataSource.status();
    return Boolean(state&&state.mode==='supabase'&&window.CLSupabaseAdapter&&typeof CLSupabaseAdapter.enabled==='function'&&CLSupabaseAdapter.enabled());
  }
  function admin() {
    const actor = CL_AUTH.currentUser();
    if (actor?.role !== 'admin') throw new Error('Chỉ quản trị viên được thực hiện.');
    return actor;
  }
  function audit(action, targetType, targetId, detail) {
    const actor = admin();
    return CLAPI.writeRecord('auditLogs', { id:C.id('audit'), actorId:actor.id, actorRole:actor.role, action, targetType, targetId, detail, createdAt:C.time() });
  }
  function dialog(title, content) {
    const node = el('dialog', null, { class:'card cl-panel cl-admin-dialog', 'aria-label':title });
    node.append(el('h2',title)); document.body.append(node);
    content(node); node.append(button('Đóng',()=>node.close()));
    node.addEventListener('close',()=>node.remove(),{once:true}); node.showModal(); return node;
  }
  function users(root) {
    const [filters,list]=U.columns(root);
    const query=new URLSearchParams(location.search);
    const search=field(filters,'Tên, username hoặc email',query.get('q')||'');
    const role=field(filters,'Vai trò','',{choices:[['','Tất cả'],...roles]});
    const state=field(filters,'Trạng thái',query.get('status')||'',{choices:[['','Tất cả'],...states]});
    const selected=new Set();
    function protect(record,nextRole,nextState) {
      const actor=admin();
      if (record.id===actor.id && (nextRole!=='admin'||nextState!=='active')) throw new Error('Không thể tự khóa, hủy hoặc hạ quyền.');
      if (record.role==='admin' && active(record) && (nextRole!=='admin'||nextState!=='active') && C.rows('accounts').filter(row=>row.role==='admin'&&active(row)).length<=1) throw new Error('Phải giữ ít nhất một quản trị viên hoạt động.');
    }
    async function change(id,nextState,reason='',nextRole,courseIds) {
      const record=C.find('accounts',id); if(!record)throw new Error('Không tìm thấy tài khoản.');
      nextRole ||= record.role;
      protect(record,nextRole,nextState);
      if (['cancelled','suspended'].includes(nextState)&&reason.trim().length<4) throw new Error('Nhập lý do ít nhất 4 ký tự.');
      const updated={...record,status:nextState,role:nextRole,updatedAt:C.time()};
      if(nextState==='active'){updated.approvedAt ||= C.time();updated.cancelledAt=null;updated.cancelledReason='';}
      if(['cancelled','suspended'].includes(nextState)){updated.cancelledAt=C.time();updated.cancelledReason=reason.trim();}
      await CLAPI.writeRecord('accounts',updated);
      if (courseIds || nextRole!=='teacher') {
        for(const course of C.rows('courses').filter(row=>CLStore.isActiveCourse(row.id)&&row.status!=='archived')) {
          const ids=new Set(course.instructorIds||[]), had=ids.has(record.id);
          if(nextRole==='teacher'&&courseIds?.has(course.id))ids.add(record.id);else ids.delete(record.id);
          if(had!==ids.has(record.id))await CLAPI.writeRecord('courses',{...course,instructorIds:[...ids]});
        }
      }
      await audit('account.'+nextState,'account',record.id,nextRole+' · '+(reason.trim()||record.name));
      selected.delete(record.id); draw(); U.status('Đã lưu tài khoản.');
    }
    function approve(record, role = record.role) {
      if(role!=='teacher')return change(record.id,'active','',role);
      dialog('Duyệt và phân công giảng viên',node=>{
        const chosen=new Set(C.rows('courses').filter(row=>CLStore.isActiveCourse(row.id)&&row.instructorIds?.includes(record.id)).map(row=>row.id));
        for(const course of C.rows('courses').filter(row=>CLStore.isActiveCourse(row.id)&&row.status!=='archived')) {
          const toggle=field(node,course.title,chosen.has(course.id),{type:'checkbox'});
          toggle.onchange=()=>toggle.checked?chosen.add(course.id):chosen.delete(course.id);
        }
        node.append(button('Xác nhận duyệt',async()=>{await change(record.id,'active','',role,chosen);node.close();},'primary'));
      });
    }
    function restrict(record,state) {
      protect(record,record.role,state);
      dialog(state==='suspended'?'Tạm khóa tài khoản':'Hủy tài khoản',node=>{
        const reason=field(node,'Lý do (ít nhất 4 ký tự)','',{area:true});
        const save=button('Xác nhận',async()=>{await change(record.id,state,reason.value);node.close();},'primary');
        const validate=()=>save.disabled=reason.value.trim().length<4; reason.oninput=validate; validate(); node.append(save);
      });
    }
    function details(record) {
      dialog(record.name,node=>{
        node.append(el('p',record.code+' · '+record.email),el('p',C.rows('classLectures').filter(row=>row.authorId===record.id).length+' bài giảng · '+C.rows('assignmentSubmissions').filter(row=>row.studentId===record.id).length+' bài nộp'));
        for(const log of C.rows('auditLogs').filter(row=>row.targetId===record.id).slice().reverse())node.append(el('p',U.date(log.createdAt)+' · '+log.action+' · '+log.detail));
        const pick=field(node,'Vai trò mới',record.role,{choices:roles});
        node.append(button('Đổi vai trò',async()=>{
          if(pick.value===record.role)return;
          protect(record,pick.value,active(record)?'active':record.status);
          if(pick.value==='teacher'&&active(record)){node.close();return approve(record,'teacher');}
          await change(record.id,active(record)?'active':record.status,record.cancelledReason,pick.value);node.close();
        }));
        if (supabaseSource()) {
          // Supabase Auth quản lý mật khẩu: trình duyệt không thể và không được đặt mật khẩu thay người dùng.
          node.append(el('p','Chế độ Supabase: mật khẩu do Supabase Auth quản lý. Người dùng tự đổi mật khẩu trong trang Hồ sơ; quản trị viên không đặt mật khẩu trực tiếp tại đây.'));
        } else {
          const temporary=field(node,'Mật khẩu tạm','',{type:'password'});
          node.append(button('Cấp lại mật khẩu tạm',async()=>{
            admin(); if(temporary.value.length<8)throw new Error('Mật khẩu tạm ít nhất 8 ký tự.');
            await CLAPI.writeRecord('accounts',{...C.find('accounts',record.id),password:temporary.value,updatedAt:C.time()});
            temporary.value=''; await audit('account.temporary_password','account',record.id,'Đã cấp lại'); U.status('Đã cập nhật mật khẩu tạm.');
          }));
        }
      });
    }
    function removeAccount(record) {
      const actor = admin();
      if (record.id === actor.id) throw new Error('Không thể tự xóa tài khoản đang đăng nhập.');
      if (record.role === 'admin' && active(record) && C.rows('accounts').filter(row => row.role === 'admin' && active(row)).length <= 1) {
        throw new Error('Phải giữ ít nhất một quản trị viên hoạt động.');
      }
      dialog('Xóa tài khoản', node => {
        node.append(el('p', 'Bạn sắp xóa tài khoản ' + record.name + '. Hành động này không thể hoàn tác.'));
        const confirmation = field(node, 'Nhập DELETE để xác nhận', '');
        node.append(button('Xóa vĩnh viễn', async () => {
          if (confirmation.value.trim() !== 'DELETE') throw new Error('Nhập chính xác DELETE để xác nhận.');
          await CLAPI.writeRecord('accounts', record, true);
          await audit('account.delete', 'account', record.id, record.name);
          node.close(); draw(); U.status('Đã xóa tài khoản.');
        }, 'danger'));
      });
    }
    function shown() {
      const needle=search.value.trim().toLowerCase();
      return C.rows('accounts').filter(row=>(!role.value||row.role===role.value)&&(!state.value||(active(row)?'active':row.status)===state.value)&&[row.name,row.code,row.email].some(value=>String(value??'').toLowerCase().includes(needle)));
    }
    function draw() {
      const records=shown(); list.replaceChildren(el('h2',records.length+' tài khoản'));
      for(const row of records) {
        const card=el('section',null,{class:'cl-subsection'});list.append(card);
        card.append(el('h3',row.name),el('p',[row.code,row.email,CL_AUTH.roleLabel(row.role),CL_AUTH.statusLabel(row.status)].join(' · ')));
        if(row.cancelledReason)card.append(el('p','Lý do: '+row.cancelledReason));
        if(row.status==='pending')field(card,'Chọn để duyệt',selected.has(row.id),{type:'checkbox'}).onchange=e=>e.target.checked?selected.add(row.id):selected.delete(row.id);
        const buttons=[button('Xem chi tiết / Nhật ký',()=>details(row))];
        if(!active(row))buttons.push(button(row.status==='suspended'?'Mở khóa':'Duyệt',()=>approve(row)));
        if(active(row))buttons.push(button('Tạm khóa',()=>restrict(row,'suspended')));
        if(row.status!=='cancelled')buttons.push(button('Hủy tài khoản',()=>restrict(row,'cancelled')));
        if(row.id !== CL_AUTH.currentUser()?.id) buttons.push(button('Xóa vĩnh viễn',()=>removeAccount(row),'danger'));
        actions(card,...buttons);
      }
    }
    actions(filters,button('Duyệt hàng loạt',async()=>{
      const pending=shown().filter(row=>selected.has(row.id)&&row.status==='pending');
      for(const row of pending.filter(record=>record.role!=='teacher'))await approve(row);
      const teachers=pending.filter(row=>row.role==='teacher');
      if(teachers.length===1)await approve(teachers[0]);
      else if(teachers.length>1)U.status('Hãy duyệt từng giảng viên để phân công đúng khóa.');
    }),button('Xuất CSV',()=>R.csv('calculuslab-users.csv',[['Tên','Username','Email','Vai trò','Trạng thái'],...shown().map(row=>[row.name,row.code,row.email,row.role,row.status])])));
    search.oninput=role.onchange=state.onchange=draw;draw();
  }
  function courses(root) {
    const [list,panel]=U.columns(root);
    const meta=new URLSearchParams(location.search);
    let selection=meta.get('id');
    if(selection&&!CLStore.isActiveCourse(selection))selection=null;
    function draw() {
      list.replaceChildren(el('h2','Danh sách khóa học'),el('p','Danh mục đang mở gồm 3 nhóm môn: Giải tích 1, Giải tích 2 và Ôn tập Giải tích THPT.'));
      for(const course of C.rows('courses').filter(row=>CLStore.isActiveCourse(row.id)))list.append(button(course.title+(course.status==='archived'?' · Đã lưu trữ':''),()=>{selection=course.id;draw();}));
      panel.replaceChildren();
      if(!selection){panel.append(el('p','Chọn khóa học để quản lý chương trình.'));return;}
      const current=C.find('courses',selection);
      if(!current){selection=null;panel.append(el('p','Không tìm thấy khóa học trong danh mục đang mở.'));return;}
      const title=field(panel,'Tên khóa học',current?.title), code=field(panel,'Mã khóa',current?.code), short=field(panel,'Tên ngắn',current?.shortTitle), description=field(panel,'Mô tả',current?.description,{area:true});
      const instructors=new Set(current?.instructorIds||[]);
      for(const teacher of C.rows('accounts').filter(row=>row.role==='teacher'&&active(row)))field(panel,'Phụ trách: '+teacher.name,instructors.has(teacher.id),{type:'checkbox'}).onchange=e=>e.target.checked?instructors.add(teacher.id):instructors.delete(teacher.id);
      async function save(status) {
        admin(); if(!title.value.trim()||!code.value.trim())throw new Error('Cần tên và mã khóa học.');
        if(C.rows('courses').some(row=>row.id!==current.id&&row.code.toLowerCase()===code.value.trim().toLowerCase()))throw new Error('Mã khóa đã tồn tại.');
        const record={...current,id:current.id,title:title.value.trim(),code:code.value.trim(),shortTitle:short.value.trim()||title.value.trim(),description:description.value,category:current.category||title.value.trim(),status,instructorIds:[...instructors],updatedAt:C.time(),lessons:current.lessons||0,students:current.students||0,teacher:C.rows('accounts').filter(row=>instructors.has(row.id)).map(row=>row.name).join(', ')};
        await CLAPI.writeRecord('courses',record);await audit('course.'+status,'course',record.id,record.title);selection=record.id;draw();U.status('Đã lưu khóa học.');
      }
      panel.append(button('Lưu khóa học',()=>save(current.status||'open'),'primary'));
      panel.append(button(current.status==='archived'?'Mở lại khóa':'Lưu trữ khóa',()=>save(current.status==='archived'?'open':'archived'),current.status==='archived'?'primary':'outline'));
      const chapters=C.rows('chapters').filter(row=>row.courseId===current.id).sort((a,b)=>(a.orderIndex||a.order)-(b.orderIndex||b.order));
      const resources=['classLectures','assignments','exams','lessons'].flatMap(C.rows).filter(row=>row.courseId===current.id);
      panel.append(button('Xóa khóa học',async()=>{
        admin();if(resources.length||chapters.length||C.rows('accounts').some(row=>row.targetCourseIds?.includes(current.id)))throw new Error('Khóa có dữ liệu liên quan. Hãy lưu trữ thay vì xóa.');
        if(!confirm('Xóa khóa học này?'))return;await CLAPI.writeRecord('courses',current,true);await audit('course.delete','course',current.id,current.title);selection=null;draw();
      }));
      const lectures=C.published('classLectures').filter(row=>row.courseId===current.id);
      R.metrics(panel,[['Chương',chapters.length],['Bài giảng đã đăng',lectures.length],['Bài tập',C.published('assignments').filter(row=>row.courseId===current.id).length],['Đề kiểm tra',C.published('exams').filter(row=>row.courseId===current.id).length],['Sinh viên',C.rows('accounts').filter(row=>row.targetCourseIds?.includes(current.id)).length]]);
      panel.append(el('h3','Chương trình học'));
      async function reorder(index, offset) {
        if(!chapters[index+offset])return;
        [chapters[index],chapters[index+offset]]=[chapters[index+offset],chapters[index]];
        for(const [position,row] of chapters.entries())if(row.orderIndex!==position+1||row.order!==position+1)await CLAPI.writeRecord('chapters',{...row,order:position+1,orderIndex:position+1});
        await audit('chapter.reorder','course',current.id,current.title);draw();
      }
      for(const [index,chapter] of chapters.entries()) {
        const item=el('div',null,{class:'cl-subsection'});panel.append(item);
        const name=field(item,'Chương '+(index+1),chapter.title);
        const desc=field(item,'Mô tả chương',chapter.description,{area:true});
        item.append(el('p',lectures.some(row=>row.chapterId===chapter.id)?'Có bài giảng':'Chưa có bài giảng'));
        actions(item,button('↑',()=>reorder(index,-1)),button('↓',()=>reorder(index,1)),button('Lưu chương',async()=>{
          if(!name.value.trim())throw new Error('Cần tên chương.');
          await CLAPI.writeRecord('chapters',{...chapter,title:name.value.trim(),description:desc.value});await audit('chapter.update','course',current.id,name.value);draw();
        }),button('Xóa chương',async()=>{
          if(resources.some(row=>row.chapterId===chapter.id))throw new Error('Chương đang có học liệu liên kết.');
          if(!confirm('Xóa chương này?'))return;await CLAPI.writeRecord('chapters',chapter,true);await audit('chapter.delete','course',current.id,chapter.title);draw();
        }));
      }
      const newTitle=field(panel,'Tên chương mới','');
      panel.append(button('+ Thêm chương',async()=>{
        if(!newTitle.value.trim())throw new Error('Cần tên chương.');
        const order=Math.max(0,...chapters.map(row=>row.orderIndex||row.order||0))+1;
        await CLAPI.writeRecord('chapters',{id:C.id('chapter'),courseId:current.id,title:newTitle.value.trim(),description:'',order,orderIndex:order});await audit('chapter.create','course',current.id,newTitle.value);draw();
      }));
    }
    draw();
  }
  function dashboard(root) {
    const accounts=C.rows('accounts'), courses=C.rows('courses').filter(row=>CLStore.isActiveCourse(row.id));
    const openCourses=courses.filter(row=>!['archived','cancelled'].includes(row.status));
    const lectures=C.published('classLectures'), tasks=C.published('assignments'), exams=C.published('exams');
    const submissions=C.rows('assignmentSubmissions'), attempts=C.rows('examAttempts');
    const gradedAttempts=attempts.filter(row=>row.autoGraded&&exams.some(exam=>exam.id===row.examId));
    const taskById=new Map(tasks.map(task=>[task.id,task]));
    const examById=new Map(exams.map(exam=>[exam.id,exam]));
    const activeStudents=accounts.filter(row=>row.role==='student'&&active(row));

    // Submission rate: only active students and published assignments count.
    const expectedPairs=new Set();
    for(const student of activeStudents) for(const task of tasks) {
      if((student.targetCourseIds||[]).includes(task.courseId)||submissions.some(row=>row.assignmentId===task.id&&row.studentId===student.id)) expectedPairs.add(task.id+'|'+student.id);
    }
    const submittedPairs=new Set(submissions.map(row=>row.assignmentId+'|'+row.studentId).filter(key=>expectedPairs.has(key)));
    const submissionRate=R.percent(submittedPairs.size,expectedPairs.size);
    const scores=[
      ...submissions.filter(row=>row.status==='graded'&&taskById.has(row.assignmentId)).map(row=>{const task=taskById.get(row.assignmentId);return task.maxScore>0&&Number.isFinite(Number(row.score))?Number(row.score)*10/task.maxScore:null;}),
      ...gradedAttempts.filter(row=>row.maxScore>0).map(row=>Number(row.score)*10/Number(row.maxScore))
    ].filter(value=>Number.isFinite(value));
    const pendingAccounts=accounts.filter(row=>row.status==='pending');

    const roleCounts=roles.map(([role,label],index)=>({label,value:accounts.filter(row=>row.role===role).length,tone:['primary','teal','amber'][index]}));
    R.metrics(root,[
      {label:'Tài khoản',value:accounts.length,hint:roleCounts.map(item=>item.value+' '+item.label).join(' · '),tone:'primary'},
      {label:'Chờ duyệt',value:pendingAccounts.length,hint:pendingAccounts.length?'Cần xem xét hồ sơ':'Không có hồ sơ chờ',tone:pendingAccounts.length?'amber':'teal'},
      {label:'Khóa học đang mở',value:openCourses.length,hint:'Trong ' + CLStore.activeCourseIds().length + ' nhóm môn của danh mục',tone:'teal'},
      {label:'Học liệu đã đăng',value:lectures.length+tasks.length+exams.length,hint:lectures.length+' bài giảng · '+tasks.length+' bài tập · '+exams.length+' đề',tone:'violet'},
      {label:'Tỉ lệ nộp bài',value:submissionRate,formatted:R.formatPercent(submissionRate),hint:submittedPairs.size+'/'+expectedPairs.size+' lượt dự kiến',tone:'teal'},
      {label:'Điểm TB / 10',value:R.average(scores),hint:scores.length+' điểm đã chấm',tone:'amber'}
    ]);
    actions(root,
      U.link('Duyệt tài khoản chờ','admin-users.html?status=pending'),
      U.link('Quản lý khóa học','admin-courses.html'),
      U.link('Xem thống kê lớp','class-stats.html')
    );

    const figures=el('div',null,{class:'cl-dashboard-grid'});root.append(figures);
    R.donut(figures,'Cơ cấu tài khoản theo vai trò',roleCounts,{
      centerValue:String(accounts.length),centerLabel:'tài khoản',
      emptyTitle:'Chưa có tài khoản',emptyDescription:'Tài khoản đăng ký hoặc được tạo sẽ xuất hiện tại đây.'
    });
    R.donut(figures,'Trạng thái tài khoản',states.map(([status,label],index)=>({
      label,value:accounts.filter(row=>(active(row)?'active':row.status)===status).length,
      tone:['amber','teal','muted','rose'][index]
    })),{
      centerValue:String(accounts.length),centerLabel:'tài khoản',
      emptyTitle:'Chưa có tài khoản',emptyDescription:'Tài khoản đăng ký hoặc được tạo sẽ xuất hiện tại đây.'
    });
    R.columnChart(figures,'Phổ điểm tổng hợp (thang 10)',R.distribution(scores),{
      emptyWhenZero:true,emptyTitle:'Chưa có điểm',
      emptyDescription:'Chưa có bài nộp nào được chấm hoặc lượt kiểm tra tự động nào hoàn tất.'
    });
    R.stackedBars(figures,'Học liệu đã đăng theo khóa học',courses.map(course=>({
      label:course.shortTitle||course.title,
      parts:[
        {label:'Bài giảng',value:lectures.filter(row=>row.courseId===course.id).length,tone:'primary'},
        {label:'Bài tập',value:tasks.filter(row=>row.courseId===course.id).length,tone:'teal'},
        {label:'Đề kiểm tra',value:exams.filter(row=>row.courseId===course.id).length,tone:'amber'}
      ]
    })),{
      emptyTitle:'Chưa có học liệu',emptyDescription:'Bài giảng, bài tập và đề kiểm tra đã đăng sẽ xuất hiện theo từng khóa học.'
    });

    // Per-course health table built from live records, never hard-coded values.
    const courseRows=courses.map(course=>{
      const cLectures=lectures.filter(row=>row.courseId===course.id);
      const cTasks=tasks.filter(row=>row.courseId===course.id);
      const cExams=exams.filter(row=>row.courseId===course.id);
      const cTaskIds=new Set(cTasks.map(row=>row.id)), cExamIds=new Set(cExams.map(row=>row.id));
      const cSubs=submissions.filter(row=>cTaskIds.has(row.assignmentId));
      const cAttempts=gradedAttempts.filter(row=>cExamIds.has(row.examId));
      const cStudents=activeStudents.filter(student=>(student.targetCourseIds||[]).includes(course.id)||cSubs.some(row=>row.studentId===student.id)||cAttempts.some(row=>row.studentId===student.id));
      const studentIds=new Set(cStudents.map(row=>row.id));
      const cPairs=new Set(cSubs.map(row=>row.assignmentId+'|'+row.studentId).filter(key=>studentIds.has(key.split('|')[1])));
      const expected=cStudents.length*cTasks.length;
      const cScores=[
        ...cSubs.filter(row=>row.status==='graded').map(row=>{const task=taskById.get(row.assignmentId);return task&&task.maxScore>0&&Number.isFinite(Number(row.score))?Number(row.score)*10/task.maxScore:null;}),
        ...cAttempts.filter(row=>row.maxScore>0).map(row=>Number(row.score)*10/Number(row.maxScore))
      ].filter(value=>Number.isFinite(value));
      return {course,students:cStudents,lectures:cLectures,tasks:cTasks,exams:cExams,expected,submitted:cPairs.size,rate:R.percent(cPairs.size,expected),avg:R.average(cScores)};
    });
    const health=el('section',null,{class:'card cl-panel'});
    root.append(health);
    health.append(el('h2','Sức khỏe khóa học'),el('p','Chỉ số tính từ học liệu đã đăng, bài nộp và lượt kiểm tra tự động của từng nhóm môn.',{class:'cl-muted'}));
    R.table(health,{
      caption:'Sức khỏe khóa học theo nhóm môn',
      columns:[
        {label:'Khóa học',value:row=>{const box=el('div',null,{class:'cl-person'});box.append(el('a',row.course.shortTitle||row.course.title,{href:CLStore.syncUrl('admin-courses.html?id='+encodeURIComponent(row.course.id)),class:'cl-inline-link'}),el('span',row.course.code||row.course.id,{class:'cl-muted'}));return box;}},
        {label:'Trạng thái',value:row=>row.course.status==='archived'?R.badge('Đã lưu trữ','muted'):R.badge(row.course.status==='open'?'Đang mở':String(row.course.status||'—'),row.course.status==='open'?'teal':'amber')},
        {label:'Sinh viên',value:row=>row.students.length},
        {label:'Học liệu đã đăng',value:row=>row.lectures.length+' giảng · '+row.tasks.length+' bài tập · '+row.exams.length+' đề'},
        {label:'Tỉ lệ nộp',value:row=>row.expected?R.formatPercent(row.rate)+' ('+row.submitted+'/'+row.expected+')':'—'},
        {label:'Điểm TB / 10',value:row=>R.number(row.avg)}
      ],
      rows:courseRows,
      emptyTitle:'Chưa có khóa học trong danh mục đang mở',emptyDescription:'Kiểm tra lại dữ liệu courses hoặc khôi phục seed.'
    });

    const pendingPanel=el('section',null,{class:'card cl-panel'});
    root.append(pendingPanel);
    pendingPanel.append(el('h2','Tài khoản chờ duyệt'));
    R.table(pendingPanel,{
      caption:'Danh sách tài khoản đang chờ duyệt',
      columns:[
        {label:'Người dùng',value:row=>R.person(row.name,[row.code,row.email].filter(Boolean).join(' · '))},
        {label:'Vai trò',value:row=>R.badge(CL_AUTH.roleLabel(row.role),row.role==='teacher'?'teal':row.role==='admin'?'amber':'primary')},
        {label:'Trạng thái',value:row=>R.badge(CL_AUTH.statusLabel(row.status),'amber')},
        {label:'Ngày tạo',value:row=>U.date(row.createdAt||row.joinedAt)},
        {label:'Thao tác',value:row=>el('a','Xem hồ sơ',{href:CLStore.syncUrl('admin-users.html?q='+encodeURIComponent(row.code)),class:'cl-inline-link'})}
      ],
      rows:pendingAccounts.slice().sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||''))),
      emptyTitle:'Không có tài khoản chờ duyệt',emptyDescription:'Mọi hồ sơ đăng ký hiện đã được xử lý.'
    });
    const [settings,operations]=U.columns(root);
    settings.id='system-settings'; settings.append(el('h2','Cấu hình hệ thống'));
    const config=CLStore.getObject('systemConfig',CL_DATA.systemConfig);
    const defs=[['systemName','Tên hệ thống'],['supportEmail','Email hỗ trợ','email'],['timezone','Múi giờ'],['adminInviteCode','Mã mời Admin'],['allowRegistration','Cho phép đăng ký','checkbox'],['requireApproval','Duyệt thủ công','checkbox'],['maintenanceMode','Chế độ bảo trì','checkbox'],['weakStudentScoreThreshold','Ngưỡng điểm yếu','number',0,10],['weakStudentMissingLimit','Ngưỡng thiếu bài','number',1,100],['inactiveDaysAlert','Số ngày ít hoạt động','number',1,365],['maxUploadSizeMb','Dung lượng tải tệp (MB)','number',1,100],['allowFileUpload','Cho phép tải tệp','checkbox']];
    const visibleDefs=supabaseSource()?defs.filter(([key])=>key!=='adminInviteCode'):defs;
    if (supabaseSource()) settings.append(el('p','Mã mời Admin được quản lý riêng trong bảng private_config trên Supabase (RPC set_admin_invite_code), không hiển thị công khai.'));
    const inputs=visibleDefs.map(([key,label,type,min,max])=>[key,field(settings,label,config[key],{type,min,max,step:'any'}),type,min,max]);
    settings.append(button('Lưu cấu hình',async()=>{
      const patch={};
      for(const [key,input,type,min,max] of inputs) {
        const value=type==='checkbox'?input.checked:type==='number'?input.valueAsNumber:input.value.trim();
        if(type==='number'&&(!Number.isFinite(value)||value<min||value>max))throw new Error('Giá trị số ngoài giới hạn.');
        if(type!=='checkbox'&&type!=='number'&&(!value||!input.checkValidity()))throw new Error('Điền đầy đủ thông tin cấu hình hợp lệ.');
        if (value !== config[key]) patch[key]=value;
      }
      if (Object.keys(patch).length) {
        await CLAPI.updateSystemConfig(patch);
        Object.assign(config, patch);
        await audit('config.update','config','systemConfig',Object.keys(patch).join(', '));
      }
      U.status('Đã lưu cấu hình.');
    },'primary'));
    const snapshot=()=>({schemaVersion:CLStore.schemaVersion,data:Object.fromEntries(Object.entries(CL_DATA).map(([key,value])=>[key,Array.isArray(value)?C.rows(key):CLStore.getObject(key,value)]))});
    const exportBackup=()=>R.download('calculuslab-backup.json',JSON.stringify(snapshot(),null,2),'application/json');
    operations.append(el('h2','Sao lưu & sức khỏe hệ thống'),el('p','Nguồn: '+CLModules.dataSource.status().label),el('p','Bản sao JSON chứa dữ liệu tài khoản demo và siêu dữ liệu tệp; không chứa tệp nhị phân.'));
    const file=field(operations,'Tệp sao lưu JSON','',{type:'file'});file.accept='application/json,.json';
    const reset=field(operations,'Nhập RESET để khôi phục seed','');
    async function replaceData(data, action) {
      const actor=admin();
      if(!data.accounts.some(row=>row.id===actor.id&&row.role==='admin'&&active(row)))throw new Error('Bản sao phải giữ quản trị viên hiện tại hoạt động.');
      if((CLModules.dataSource.status().base&&CLModules.dataSource.status().connected)||supabaseSource())throw new Error('Khôi phục toàn bộ chỉ hỗ trợ chế độ cục bộ.');
      const previous=snapshot().data;
      const completed=[];
      try { for(const key of Object.keys(CL_DATA)){if(!CLStore.write(key,data[key]))throw new Error('Không đủ dung lượng để khôi phục.');completed.push(key);} }
      catch(error){ for(const key of completed)CLStore.write(key,previous[key]);throw error; }
      await audit(action,'system','backup','Đã khôi phục dữ liệu');root.replaceChildren();dashboard(root);U.status('Đã khôi phục.');
    }
    actions(operations,button('Xuất backup',exportBackup),button('Nhập backup',async()=>{
      if(!file.files[0])throw new Error('Chọn bản sao JSON.');const input=JSON.parse(await file.files[0].text());
      const valid = input?.schemaVersion === CLStore.schemaVersion && input.data &&
        Object.entries(CL_DATA).every(([key, seed]) => {
          const value = input.data[key];
          if (!Array.isArray(seed)) return value && typeof value === 'object' && !Array.isArray(value);
          if (!Array.isArray(value)) return false;
          const idKey = key === 'demoAccounts' ? 'code' : 'id';
          return value.every(row => row && typeof row[idKey] === 'string' && row[idKey].trim()) &&
            new Set(value.map(row => row[idKey])).size === value.length;
        });
      if (!valid) throw new Error('Bản sao schema 5 không hợp lệ.');
      if(confirm('Thay dữ liệu cục bộ bằng bản sao?'))await replaceData(input.data,'backup.import');
    }),button('Khôi phục seed',async()=>{if(reset.value!=='RESET')throw new Error('Hãy nhập chính xác RESET.');if(confirm('Khôi phục dữ liệu mẫu?'))await replaceData(CL_DATA,'backup.reset');}));
    operations.append(button('Kiểm tra dung lượng',async()=>{
      const usage=await navigator.storage?.estimate?.();const local=Object.entries(localStorage).filter(([key])=>key.startsWith(CLStore.prefix)).reduce((n,[key,value])=>n+2*(key.length+value.length),0);
      let message='LocalStorage: '+Math.ceil(local/1024)+' KB';if(usage?.quota)message+=' · Tổng kho trình duyệt: '+((usage.usage||0)*100/usage.quota).toFixed(2)+'% quota';U.status(message);
    }),button('Quét dữ liệu mồ côi',()=>{
      const issues=[];for(const name of ['classLectures','assignments','exams'])for(const row of C.rows(name).filter(row=>row.authorId||row.status==='published'))if(!C.find('courses',row.courseId)||!C.find('accounts',row.authorId))issues.push(name+' / '+row.id);
      for(const row of submissions)if(!C.find('accounts',row.studentId)||!C.find('assignments',row.assignmentId))issues.push('assignmentSubmissions / '+row.id);
      for(const row of attempts)if(!C.find('accounts',row.studentId)||!C.find('exams',row.examId))issues.push('examAttempts / '+row.id);
      dialog('Kết quả quét',node=>node.append(el('p',issues.length?issues.join(' · '):'Không phát hiện bản ghi mồ côi.')));
    }));
    operations.append(el('h2','Phát thông báo'));
    const title=field(operations,'Tiêu đề thông báo',''), message=field(operations,'Nội dung thông báo','',{area:true});
    const audience=field(operations,'Đối tượng','all',{choices:[['all','Tất cả'],...roles.slice(0,2)]});
    const severity=field(operations,'Mức độ','info',{choices:[['info','Thông tin'],['warning','Cảnh báo']]});
    operations.append(button('Phát thông báo',async()=>{
      const actor=admin();if(!title.value.trim()||!message.value.trim())throw new Error('Cần tiêu đề và nội dung.');
      const row=await CLAPI.writeRecord('broadcasts',{id:C.id('broadcast'),title:title.value.trim(),message:message.value.trim(),audience:audience.value,severity:severity.value,active:true,createdBy:actor.id,createdAt:C.time()});
      await audit('broadcast.publish','broadcast',row.id,row.title);root.replaceChildren();dashboard(root);U.status('Đã phát thông báo.');
    },'primary'));
    for(const row of C.rows('broadcasts').filter(row=>row.active))operations.append(button('Gỡ thông báo: '+row.title,async()=>{await CLAPI.writeRecord('broadcasts',{...row,active:false});await audit('broadcast.remove','broadcast',row.id,row.title);root.replaceChildren();dashboard(root);}));
    const logs=el('section',null,{class:'card cl-panel'});root.append(logs);logs.append(el('h2','Nhật ký hệ thống'));
    const logFilters=el('div',null,{class:'cl-filter-grid'});logs.append(logFilters);
    const kind=field(logFilters,'Lọc hành động',''), actorRole=field(logFilters,'Vai trò','',{choices:[['','Tất cả'],...roles]});
    const timeline=el('div');logs.append(timeline);
    function showLogs(){
      const items=C.rows('auditLogs').filter(row=>row.action.includes(kind.value)&&(!actorRole.value||actorRole.value===row.actorRole)).slice().reverse();
      timeline.replaceChildren();
      R.table(timeline,{
        caption:'Nhật ký thao tác hệ thống',
        columns:[
          {label:'Thời gian',value:row=>U.date(row.createdAt)},
          {label:'Người thực hiện',value:row=>C.find('accounts',row.actorId)?.name||row.actorId},
          {label:'Hành động',value:row=>row.action},
          {label:'Chi tiết',value:row=>row.detail}
        ],
        rows:items,
        emptyTitle:'Chưa có nhật ký phù hợp',emptyDescription:'Thử đổi từ khóa hành động hoặc vai trò để xem thêm.'
      });
    }
    kind.oninput=actorRole.onchange=showLogs;showLogs();
    root.prepend(button('Bảng lệnh nhanh · Ctrl+K',()=>palette(exportBackup)));
    document.onkeydown=event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();if(!document.querySelector('dialog[open]'))palette(exportBackup);}};
  }
  function palette(exportBackup) {
    dialog('Bảng lệnh nhanh',node=>{
      const query=field(node,'Tìm người dùng, khóa học hoặc tác vụ','');const list=el('div',null,{class:'cl-select'});node.append(list);
      const commands=[['Duyệt tài khoản chờ',()=>location.assign(CLStore.syncUrl('admin-users.html?status=pending'))],['Cấu hình bảo trì',()=>{node.close();document.querySelector('#system-settings').scrollIntoView();}],['Xuất backup',exportBackup],...C.rows('accounts').map(row=>[row.name+' · '+row.code,()=>location.assign(CLStore.syncUrl('admin-users.html?q='+encodeURIComponent(row.code)))]),...C.rows('courses').filter(row=>CLStore.isActiveCourse(row.id)&&!['archived','cancelled'].includes(row.status)).map(row=>[row.title,()=>location.assign(CLStore.syncUrl('admin-courses.html?id='+encodeURIComponent(row.id)))])];
      function draw(){list.replaceChildren(...commands.filter(([name])=>name.toLowerCase().includes(query.value.toLowerCase())).slice(0,10).map(([name,run])=>button(name,run)));}
      query.oninput=draw;draw();query.focus();
    });
  }
  document.addEventListener('DOMContentLoaded',()=>U.boot('admin',{users,courses,dashboard}[document.body.dataset.classPage]));
})();
