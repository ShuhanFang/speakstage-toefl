insert into public.questions (id, question_type, source_type, source_id, is_active)
select item.id, 'listen_repeat'::public.question_type, 'simulated'::public.question_source, source.id, true
from public.content_sources source
cross join (values
  ('sim-lr-campus-services-s01'),
  ('sim-lr-campus-services-s02'),
  ('sim-lr-campus-services-s03'),
  ('sim-lr-campus-services-s04'),
  ('sim-lr-campus-services-s05'),
  ('sim-lr-campus-services-s06'),
  ('sim-lr-campus-services-s07')
) as item(id)
where source.name = 'SpeakStage 原创仿真题库'
on conflict (id) do update set is_active = true, updated_at = now();

insert into public.question_versions
  (question_id, version, title, prompt, focus, difficulty, duration_seconds)
values
  ('sim-lr-campus-services-s01', 1, '校园学生服务中心 · 第 1 句',
    'Welcome to the student services center.', '地点信息', 2, 8),
  ('sim-lr-campus-services-s02', 1, '校园学生服务中心 · 第 2 句',
    'The advising office is on the second floor.', '设施与楼层', 2, 8),
  ('sim-lr-campus-services-s03', 1, '校园学生服务中心 · 第 3 句',
    'You can collect your campus card at the front desk.', '物品与地点', 2, 9),
  ('sim-lr-campus-services-s04', 1, '校园学生服务中心 · 第 4 句',
    'Please bring a photo ID when you register for activities.', '物品与场景', 2, 9),
  ('sim-lr-campus-services-s05', 1, '校园学生服务中心 · 第 5 句',
    'Academic workshops are offered every Tuesday and Thursday afternoon.', '活动与时间', 2, 10),
  ('sim-lr-campus-services-s06', 1, '校园学生服务中心 · 第 6 句',
    'If you need help choosing courses, make an appointment with an adviser online.', '条件、动作与方式', 3, 11),
  ('sim-lr-campus-services-s07', 1, '校园学生服务中心 · 第 7 句',
    'Before leaving, check the information board for upcoming events and important deadline changes.', '动作与并列信息', 3, 12)
on conflict (question_id, version) do update set
  title = excluded.title,
  prompt = excluded.prompt,
  focus = excluded.focus,
  difficulty = excluded.difficulty,
  duration_seconds = excluded.duration_seconds;
